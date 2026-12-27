#!/usr/bin/env python3
"""Build one Samay Yatri episode end-to-end.
Usage: python3 pipeline/scripts/make_episode.py pipeline/episodes/ep04 [--stage tts|timing|stills|render|all]
Episode folder needs: lines.json, config.json, scenes.js, cover.js  (see AGENT.md)."""
import json, sys, os, shutil, subprocess, base64, time
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
ENGINE = ROOT / "engine"
VOICE_REF = ROOT / "voice" / "vox_deep.wav"
FPS = 30

def sh(*a): subprocess.run(a, check=True)

def tts(ep):
    from gradio_client import Client, handle_file
    L = json.load(open(ep / "lines.json"))
    c = None
    for i, (hi, _) in enumerate(L):
        out = ep / f"l{i}.wav"
        if out.exists(): continue
        for a in range(6):
            try:
                c = c or Client("openbmb/VoxCPM-Demo")
                r = c.predict(text_input=hi, control_instruction="", reference_wav_path_input=handle_file(str(VOICE_REF)),
                              use_prompt_text=False, prompt_text_input="", cfg_value_input=2.0, do_normalize=True, denoise=False, api_name="/generate")
                shutil.copy(r if isinstance(r, str) else r[0], out); print("tts", i, "ok", flush=True); break
            except Exception as e:
                print("tts", i, "retry", str(e)[:120], flush=True); time.sleep(8 + 6 * a)
        else:
            raise SystemExit(f"TTS failed for line {i}")

def clean(ep):
    """Trim silence and cut stray trailing blips (a sound after a >=0.25 s gap that lasts < 0.3 s; real words are longer)."""
    L = json.load(open(ep / "lines.json"))
    report = []
    for i in range(len(L)):
        tmp = ep / f"t{i}.wav"
        sh("ffmpeg", "-v", "error", "-y", "-i", str(ep / f"l{i}.wav"), "-af",
           "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
           "-ar", "44100", "-ac", "1", str(tmp))
        a, sr = sf.read(tmp); w = int(sr * .02)
        e = np.array([np.sqrt(np.mean(a[j:j + w] ** 2)) for j in range(0, len(a) - w, w)])
        quiet = e < 0.01; cut = None; run = 0
        for j, q in enumerate(quiet):
            run = run + 1 if q else 0
            if run * 0.02 >= 0.25:
                rest = len(quiet) - j - 1
                if 0 < rest * 0.02 < 0.3 and j > len(quiet) * .4:
                    cut = (j - run + 1) * w; break
        if cut:
            a = a[:cut + int(sr * .06)]; fade = min(len(a), int(sr * .06)); a[-fade:] *= np.linspace(1, 0, fade)
            sf.write(tmp, a, sr); report.append(f"line {i}: cut trailing blip")
        report.append(f"line {i}: {len(a)/sr:.2f}s")
    print("\n".join(report))

def timing(ep):
    cfg = json.load(open(ep / "config.json")); L = json.load(open(ep / "lines.json"))
    gaps = {int(k): v for k, v in cfg.get("gaps", {}).items()}
    t = 0.3; T = []; SR = 44100; vo = np.zeros(SR * 200)
    for i, (hi, ro) in enumerate(L):
        a, sr = sf.read(ep / f"t{i}.wav"); d = len(a) / sr
        vo[int(t * SR):int(t * SR) + len(a)] += a
        ws = ro.split(); wt = []
        for w in ws:
            k = len(w.strip(".,!?")) + 1.5
            if w.endswith("..."): k += 6
            elif w[-1] in ".!?": k += 4
            elif w[-1] == ",": k += 3
            wt.append(k)
        wt = np.array(wt) / sum(wt) * d; c = t; words = []
        for w, dd in zip(ws, wt): words.append({"w": w, "s": round(c, 3), "d": round(dd, 3)}); c += dd
        T.append({"s": round(t, 3), "d": round(d, 3), "words": words})
        t += d + gaps.get(i, .45)
    dur = round(t + 0.9, 2)
    sf.write(ep / "vo.wav", vo[:int(dur * SR)], SR)
    json.dump({"dur": dur, "lines": T}, open(ep / "timing.json", "w"))
    (ep / "timing.js").write_text("window.TM=" + json.dumps({"dur": dur, "lines": T}) + ";")
    js = {"badge": cfg["badge"], "year": cfg["year"], "tap": cfg.get("tap", 1.4), "portal": cfg.get("portal", 3.4),
          "portalLine": cfg.get("portalLine", 2), "question": cfg["question"], "next": cfg["next"], "ctaAt": cfg.get("ctaAt", 4.5), "role": cfg.get("role",""), "roleAt": cfg.get("roleAt",1.1), "roleX": cfg.get("roleX",400)}
    (ep / "config.js").write_text("window.CFG=" + json.dumps(js, ensure_ascii=False) + ";")
    html = (ENGINE / "pre.html").read_text() + (ENGINE / "lib_extra.js").read_text() + "\n" + \
           (ep / "scenes.js").read_text() + "\nfunction COVER(){\n" + (ep / "cover.js").read_text() + "\n}\n" + (ENGINE / "post.html").read_text()
    (ep / "index.html").write_text(html)
    print("duration", dur, "line starts", [l["s"] for l in T])

def page(pw, ep):
    b = pw.chromium.launch(); pg = b.new_page(viewport={"width": 1080, "height": 1920})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto((ep / "index.html").resolve().as_uri()); pg.evaluate("document.fonts.load('800 60px \"Baloo 2\"')"); pg.wait_for_timeout(500)
    if errs: raise SystemExit("JS error: " + "; ".join(errs))
    return b, pg

def stills(ep):
    from playwright.sync_api import sync_playwright
    from PIL import Image
    tm = json.load(open(ep / "timing.json")); st = [l["s"] for l in tm["lines"]]
    ts = [s + 1.2 for s in st] + [tm["dur"] - .5]
    ims = []
    with sync_playwright() as pw:
        b, pg = page(pw, ep)
        for t in ts:
            d = pg.evaluate(f"render({t});document.getElementById('c').toDataURL('image/jpeg',.8)")
            p = ep / "tmp_still.jpg"; p.write_bytes(base64.b64decode(d.split(",")[1])); ims.append(Image.open(p).resize((270, 480)).copy())
        d = pg.evaluate("drawCover()"); (ep / "cover.jpg").write_bytes(base64.b64decode(d.split(",")[1])); b.close()
    ims.append(Image.open(ep / "cover.jpg").resize((270, 480)))
    cols = 7; rows = (len(ims) + cols - 1) // cols; sheet = Image.new("RGB", (270 * cols, 480 * rows))
    for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * 270, (i // cols) * 480))
    sheet.save(ep / "sheet.jpg"); print("wrote sheet.jpg and cover.jpg — LOOK AT sheet.jpg before rendering")

def render(ep):
    from playwright.sync_api import sync_playwright
    out = ep / "scenes"; out.mkdir(exist_ok=True); lst = []
    with sync_playwright() as pw:
        b, pg = page(pw, ep)
        ST = pg.evaluate("SCENE_STARTS"); fr = [round(t * FPS) for t in ST]
        for i in range(len(fr) - 1):
            f = out / f"s{i:02d}.mp4"; lst.append(f)
            p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast",
                                  "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS), str(out / "tmp.mp4")], stdin=subprocess.PIPE)
            for n in range(fr[i], fr[i + 1]):
                d = pg.evaluate(f"render({n/FPS});document.getElementById('c').toDataURL('image/jpeg',.92)")
                p.stdin.write(base64.b64decode(d.split(",")[1]))
            p.stdin.close()
            if p.wait() != 0: raise SystemExit("encode failed")
            os.replace(out / "tmp.mp4", f); print("scene", i, flush=True)
        b.close()
    (ep / "list.txt").write_text("".join(f"file '{f.resolve()}'\n" for f in lst))
    sh("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(ep / "list.txt"), "-c", "copy", str(ep / "silent.mp4"))

def mix(ep):
    sys.path.insert(0, str(ROOT / "scripts")); from audio_kit import Mix
    cfg = json.load(open(ep / "config.json")); TM = json.load(open(ep / "timing.json")); D = TM["dur"]; L = TM["lines"]
    ST = [0] + [l["s"] - .25 for l in L[1:]] + [D]
    cwd = os.getcwd(); os.chdir(ep)
    m = Mix(D, seed=4); m.air_bed([(0, .2), (D, .2)])
    pl = cfg.get("portalLine", 2)
    if pl >= 0:
        m.sfx("impactglass-light-001", ST[pl] + cfg.get("tap", 1.4), 1.2, 7000, .2, .2, .5); m.whoosh(ST[pl] + cfg.get("portal", 3.4) - .2, g=.45)
    if cfg.get("role"):
        m.sfx("impactglass-light-001", cfg.get("roleAt", 1.1) * .6 + .3, 1.2, 7000, .2, .2, .5); m.whoosh(cfg.get("roleAt", 1.1) + .15, g=.4)
    m.sfx("impactglass-light-001", D - 1.6, 1.2, 7000, .2, .2, .5)
    for i in range(1, len(L)): m.whoosh(ST[i] - .15, g=.12)
    for e in cfg.get("sfx", []):  # {"line":k,"at":sec,"kind":"clang|splash|bell|ding|whoosh"}
        t = ST[e["line"]] + e["at"]; k = e["kind"]
        if k == "clang": m.sfx("impactplate-medium-001", t, .8, 5000, .2, 0, .3)
        elif k == "splash": m.splash(t, g=.35)
        elif k == "bell": m.sfx("impactbell-heavy-000", t, 1.3, 6000, .25, 0, .5)
        elif k == "ding": m.sfx("impactglass-medium-000", t, 1.1, 7000, .18, .3, .3)
        elif k == "whoosh": m.whoosh(t, g=.35)
    m.music(mood="hopeful", gain=.75); m.voice("vo.wav", at=0, gain_db=-2); m.write("audio.wav"); os.chdir(cwd)
    sh("ffmpeg", "-v", "error", "-y", "-i", str(ep / "silent.mp4"), "-i", str(ep / "audio.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
       "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1.5", "-shortest", str(ep / "main.mp4"))
    # append 0.7 s cover end-frame (Instagram cover = this frame)
    sh("ffmpeg", "-v", "error", "-y", "-i", str(ep / "main.mp4"), "-loop", "1", "-t", "0.7", "-i", str(ep / "cover.jpg"), "-f", "lavfi", "-t", "0.7",
       "-i", "anullsrc=r=48000:cl=stereo", "-filter_complex", "[1:v]scale=1080:1920,format=yuv420p,fps=30[c];[0:v][0:a][c][2:a]concat=n=2:v=1:a=1[v][a]",
       "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", str(ep / "final.mp4"))
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ep / "final.mp4")], capture_output=True, text=True).stdout)
    json.dump({"duration": dur, "cover_offset_ms": int((dur - .4) * 1000)}, open(ep / "final.json", "w")); print("final.mp4", dur)

if __name__ == "__main__":
    ep = Path(sys.argv[1]).resolve(); stage = sys.argv[3] if len(sys.argv) > 3 and sys.argv[2] == "--stage" else "all"
    steps = {"tts": [tts, clean], "timing": [timing], "stills": [stills], "render": [render, mix], "all": [tts, clean, timing, stills, render, mix]}
    for f in steps[stage]: f(ep)

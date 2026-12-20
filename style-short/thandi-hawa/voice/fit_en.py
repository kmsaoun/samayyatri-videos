# place each English line at its Hindi line's start; speed up with atempo (max 1.15) only if it overruns the slot
import json, subprocess, numpy as np, soundfile as sf
H = json.load(open('words_hi.json')); E = json.load(open('words_en.json'))
a, sr = sf.read('en_tight.wav', dtype='float32'); a = a if a.ndim == 1 else a.mean(1)
hs = {}; he = {}
for w in H: hs.setdefault(w['line'], w['s']); he[w['line']] = w['e']
es = {}; ee = {}
for w in E: es.setdefault(w['line'], w['s']); ee[w['line']] = w['e']
n = len(hs); end = H[-1]['e'] + 1.0
out = np.zeros(int((end + 1) * sr), dtype=np.float32)
rep = []; words = []
for i in range(n):
    s0 = max(0, es[i] - 0.06); s1 = min(len(a) / sr, ee[i] + 0.1)
    if i + 1 < n: s1 = min(s1, es[i + 1] - 0.02)
    seg = a[int(s0 * sr):int(s1 * sr)]
    slot = (hs[i + 1] if i + 1 < n else end - 0.3) - hs[i]
    L = len(seg) / sr; f = 1.0
    if L > slot - 0.06:
        f = L / (slot - 0.06)
        sf.write('_s.wav', seg, sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '_s.wav', '-af', f'atempo={min(f,1.15):.4f}', '_t.wav'], check=True)
        seg, _ = sf.read('_t.wav', dtype='float32')
    at = hs[i]
    j = int(at * sr); out[j:j + len(seg)] += seg[:len(out) - j]
    ff = min(f, 1.15)
    for w in E:
        if w['line'] == i: words.append({**w, 's': round(at + (w['s'] - s0) / ff, 3), 'e': round(at + (w['e'] - s0) / ff, 3)})
    rep.append((i, round(L, 2), round(slot, 2), round(f, 3)))
out = out[:int(end * sr)]
sf.write('en_voice.wav', out, sr)
json.dump(words, open('words_en_fit.json', 'w'), ensure_ascii=False, indent=0)
for r in rep: print(r, 'OVER' if r[3] > 1.15 else '')
print('fastest', max(r[3] for r in rep))

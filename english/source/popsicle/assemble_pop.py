"""Join the 13 voice lines like the skill does (trim edges, inner silences > 0.32 s cut to 0.24 s, 0.16 s between
lines), then time every caption word with Whisper per line, and write voice.wav, words.json, lines.json."""
import json, re, subprocess, sys
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel

SR = 44100
lines = [l.split('|', 1)[1] for l in open('/home/claude/pop/script.txt').read().strip().split('\n')]
caps = [l.replace('nineteen oh five', '1905').replace('eleven year old', '11-year-old') for l in lines]

def load(i):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'/home/claude/pop/v/x{i}.wav', '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def tighten(a):
    env = np.convolve(np.abs(a), np.ones(441) / 441, 'same')
    on = env > 0.035 * env.max()
    idx = np.where(on)[0]
    a = a[max(0, idx[0] - 600): idx[-1] + 2200]
    on = on[max(0, idx[0] - 600): idx[-1] + 2200]
    out = []; i = 0; n = len(a)
    while i < n:
        if not on[i]:
            j = i
            while j < n and not on[j]: j += 1
            gap = j - i
            keep = gap if gap <= int(0.32 * SR) else int(0.24 * SR)
            out.append(a[i:i + keep // 2]); out.append(a[j - (keep - keep // 2):j]) if keep > 1 else None
            i = j
        else:
            j = i
            while j < n and on[j]: j += 1
            out.append(a[i:j]); i = j
    return np.concatenate(out)

M = WhisperModel('/home/claude/whisper', device='cpu', compute_type='int8')
voice = []; words = []; L = []; t = 0.0
for i in range(len(lines)):
    a = tighten(load(i))
    a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
    seg, _ = M.transcribe(a16, language='en', word_timestamps=True, condition_on_previous_text=False)
    hw = [(w.word.strip(), w.start, w.end) for s in seg for w in s.words]
    # the TTS sometimes babbles after the line: cut right after the script's last word
    norm = lambda x: re.sub(r'[^a-z0-9]', '', x.lower())
    last = norm(lines[i].split()[-1]); nexp = len(caps[i].split())
    for k, (w, s0, e0) in enumerate(hw):
        if norm(w) == last and k >= int(nexp * 0.6):
            if k < len(hw) - 1:
                a = a[:int((e0 + 0.15) * SR)]; hw = hw[:k + 1]
            break
    heard = ' '.join(w for w, _, _ in hw)
    print(i, '|', heard)
    # caption words get times by character position along the heard words (robust to "1806" vs "eighteen oh six")
    marks = []; c = 0
    for w, s0, e0 in hw:
        k = max(1, len(re.sub(r'\W', '', w))); marks.append((c, s0)); c += k; marks.append((c, e0))
    tot = c
    def at(frac):
        x = frac * tot
        for (c0, t0), (c1, t1) in zip(marks, marks[1:]):
            if c0 <= x <= c1: return t0 + (t1 - t0) * ((x - c0) / (c1 - c0) if c1 > c0 else 0)
        return marks[-1][1]
    cw = caps[i].split(); ln = [max(1, len(re.sub(r'\W', '', w))) if not w[0].isdigit() else 12 for w in cw]; tl = sum(ln); cc = 0
    for w, k in zip(cw, ln):
        s0, e0 = at(cc / tl), at((cc + k) / tl); cc += k
        words.append({'w': w.strip('.,!?'), 's': round(t + s0, 3), 'e': round(t + e0, 3), 'p': w[len(w.rstrip('.,!?')):]})
    L.append({'s': round(t + hw[0][1], 3), 'e': round(t + hw[-1][2], 3)})
    voice.append(a); t += len(a) / SR
    if i < len(lines) - 1:
        voice.append(np.zeros(int(0.16 * SR), np.float32)); t += 0.16
v = np.concatenate(voice); v = v / np.max(np.abs(v)) * 0.9
sf.write('/home/claude/pop/voice.wav', v, SR)
json.dump(words, open('/home/claude/pop/words.json', 'w')); json.dump(L, open('/home/claude/pop/lines.json', 'w'))
end = words[-1]['e'] + 1.1
open('/home/claude/bs/pop/times.js', 'w').write(f"export const LINES = {json.dumps(L)};\nexport const WORDS = {json.dumps(words)};\nexport const END = {end:.3f};\n")
print(f'total {t:.1f}s, {len(words)} words, {len(words) / t * 60:.0f} wpm overall, END {end:.2f}')

# hindi_times.json + pauses -> times.js (LINES snapped to the pauses, WORDS clamped into their line)
import json, numpy as np, soundfile as sf, sys
src = sys.argv[1] if len(sys.argv) > 1 else 'hindi_times.json'; wav = sys.argv[2] if len(sys.argv) > 2 else 'hindi.wav'; out = sys.argv[3] if len(sys.argv) > 3 else 'times.js'
D = json.load(open(src)); W, L = D['words'], D['lines']
a, sr = sf.read(wav, dtype='float32'); hop = int(sr * .01); n = len(a) // hop
rms = np.array([np.sqrt(np.mean(a[i*hop:(i+1)*hop]**2)) + 1e-9 for i in range(n)]); s = 20*np.log10(rms/rms.max()) < -42
P = []; i = 0
while i < n:
    if s[i]:
        j = i
        while j < n and s[j]: j += 1
        if j - i >= 15: P.append((i*.01, j*.01))
        i = j
    else: i += 1
lines = [l.strip() for l in open('hl.txt') if l.strip()]
for k in range(1, len(L)):
    b = L[k]['s']; best = min(P, key=lambda p: abs((p[0]+p[1])/2 - b))
    if abs((best[0]+best[1])/2 - b) < 0.6: L[k]['s'] = round(best[1], 2); L[k-1]['e'] = round(best[0], 2)
L[0]['s'] = 0.0
# clamp words into their lines
li = 0; idx = []
for ln_i, l in enumerate(lines): idx += [ln_i] * len([m for m in __import__('re').finditer(r"([\w']+)([^\w\s']*)", l)])
for w, k in zip(W, idx):
    w['s'] = round(min(max(w['s'], L[k]['s']), L[k]['e'] - 0.05), 3); w['e'] = round(min(max(w['e'], w['s'] + 0.05), L[k]['e']), 3)
END = round(W[-1]['e'] + 1.1, 2)
open(out, 'w').write(f"export const LINES = {json.dumps(L)};\nexport const WORDS = {json.dumps(W, ensure_ascii=False)};\nexport const END = {END};\n")
for k, l in enumerate(L): print(k+1, l['s'], l['e'], lines[k][:30])
print('END', END)

# shorten pauses > 0.4 s to 0.3 s, trim ends; usage: clean.py in.wav out.wav
import sys, numpy as np, soundfile as sf
a, sr = sf.read(sys.argv[1], dtype='float32'); a = a if a.ndim == 1 else a.mean(1)
hop = int(sr * 0.01); n = len(a) // hop
rms = np.array([np.sqrt(np.mean(a[i*hop:(i+1)*hop]**2)) + 1e-9 for i in range(n)])
db = 20 * np.log10(rms / rms.max()); sil = db < -42
runs = []; i = 0
while i < n:
    if sil[i]:
        j = i
        while j < n and sil[j]: j += 1
        runs.append((i, j)); i = j
    else: i += 1
keep = np.ones(len(a), bool); cut = 0
for (i, j) in runs:
    d = (j - i) * 0.01
    if i == 0: keep[:max(0, j*hop - int(0.05*sr))] = False; continue
    if j == n: keep[i*hop + int(0.3*sr):] = False; continue
    if d > 0.4:
        s = i*hop + int(0.15*sr); e = j*hop - int(0.15*sr); keep[s:e] = False; cut += (e - s) / sr
b = a[keep]; sf.write(sys.argv[2], b, sr)
print('in', round(len(a)/sr, 2), 'out', round(len(b)/sr, 2), 'gaps cut', round(cut, 2), 'runs>0.4', sum(1 for i,j in runs if (j-i)*0.01 > 0.4))

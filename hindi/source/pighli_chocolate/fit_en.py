# fit each English line into its Hindi line's slot (Hindi start -> next Hindi start); atempo <= 1.15 if needed
import json, numpy as np, soundfile as sf, subprocess, re
E = json.load(open('en_times.json')); src = open('times.js').read()
HL = json.loads(re.search(r'LINES = (\[.*?\]);', src).group(1)); END = float(re.search(r'END = ([\d.]+)', src).group(1))
a, sr = sf.read('en_clean.wav', dtype='float32')
hop = int(sr * 0.01); env = np.array([np.sqrt(np.mean(a[i*hop:(i+1)*hop]**2)) for i in range(len(a)//hop)])
def snap(t, r=0.25):
    i0, i1 = max(0, int((t - r) * 100)), min(len(env) - 1, int((t + r) * 100))
    return (i0 + int(np.argmin(env[i0:i1 + 1]))) / 100
EL = E['lines']; n = len(EL); out = np.zeros(int((END + 0.5) * sr), np.float32); words = []; rep = []
LOOP = END - 0.9
for i in range(n):
    cs = 0.0 if i == 0 else snap((EL[i-1]['e'] + EL[i]['s']) / 2)
    ce = snap((EL[i]['e'] + EL[i+1]['s']) / 2) if i < n - 1 else min(len(a)/sr, EL[i]['e'] + 0.25)
    seg = a[int(cs*sr):int(ce*sr)]
    lead = EL[i]['s'] - cs                     # silence before the first word inside the segment
    slot = (HL[i+1]['s'] if i < n - 1 else LOOP) - HL[i]['s']
    need = (ce - cs) - lead
    rate = 1.0
    if need > slot - 0.06: rate = need / (slot - 0.06)
    if rate > 1.0:
        sf.write('_seg.wav', seg, sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '_seg.wav', '-af', f'atempo={min(rate,1.15):.4f}', '_segf.wav'], check=True)
        seg, _ = sf.read('_segf.wav', dtype='float32')
    r = min(rate, 1.15)
    st = HL[i]['s'] - lead / r
    p = max(0, int(st * sr)); out[p:p + len(seg)] += seg[:len(out) - p]
    for w, l in zip(E['words'], E['ln']):
        if l == i: words.append({'w': w['w'], 's': round(st + (w['s'] - cs) / r, 3), 'e': round(st + (w['e'] - cs) / r, 3)})
    rep.append((i + 1, round(need, 2), round(slot, 2), round(r, 3)))
sf.write('en_voice.wav', out[:int(END * sr)], sr)
json.dump(words, open('en_words.json', 'w'), indent=0)
for x in rep: print('line %d  speech %.2f s  slot %.2f s  atempo %.3f' % x)
print('fastest atempo', max(x[3] for x in rep), 'over 1.15:', [x[0] for x in rep if x[3] >= 1.15 and x[1] / (x[2] - 0.06) > 1.15])

# Popsicle mix v2: Gemini voice, bouncy marimba bed (made from scratch), fewer and cleaner effects. -14 LUFS.
import json, sys, subprocess, numpy as np
sys.path.insert(0, '/home/claude/kmsaoun/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix, SR
P = '/home/claude/pop'
W = json.load(open(f'{P}/words.json')); L = json.load(open(f'{P}/lines.json'))
def w(word, n=0): return [x for x in W if x['w'].rstrip(':').lower() == word.lower()][n]['s']
ln = lambda i: L[i - 1]['s']
cut = lambda i: (L[i - 1]['s'] + L[i - 2]['e']) / 2
D = W[-1]['e'] + 1.1
m = Mix(D, seed=13)
m.voice(f'{P}/voice.wav', at=0, gain_db=0)
m.music_file(f'{P}/music_bouncy.wav', gain_db=float(sys.argv[1]) if len(sys.argv) > 1 else -17)
FX = 1.6; n = [0]
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); n[0] += 1
def pop_(t, g=.5, f0=900):              # a clean cartoon "pop": short sine drop
    k = np.arange(int(.09 * SR)) / SR; x = np.sin(2 * np.pi * np.cumsum(f0 * np.exp(-k / .025) + 180) / SR) * np.exp(-k / .02)
    m.put(t, x, g * FX, 0, .1); n[0] += 1
# soft whooshes only where the place changes
for t in [cut(4), cut(7), ln(9) + (L[8]['e'] - L[8]['s']) * 0.45, cut(14), cut(15), cut(16)]: m.whoosh(t - .15, d=.6, g=.16 * FX); n[0] += 1
# hook: stick clinks while he stirs
for k in range(4): S('impactglass-light-001', 0.2 + k * 0.33, pitch=2.2, g=.12)
m.door_open(w('porch') + .25); n[0] += 1
S('impactglass-light-002', w('cold') + .05, pitch=2.6, g=.14)
m.door_open(ln(4) + .05); n[0] += 1
S('impactbell-heavy-001', w('ice') + .05, pitch=2.0, g=.18)
pop_(w('slid') + .1, .6)
S('impactbell-heavy-001', w('amazing') + .1, pitch=1.5, g=.22)
pop_(w('frozen'), .4, 1200)
S('impactbell-heavy-001', w('Epsicles') + .05, pitch=1.2, g=.2)
S('impactbell-heavy-001', w("Pop's") + .05, pitch=1.4, g=.18)
for k, f in enumerate([1.2, 1.5, 1.8]): S('impactbell-heavy-001', ln(12) + k * .1, pitch=f, g=.16)
pop_(w('patent'), .4, 1000)
S('impacttin-medium-001', w('ran') + .1, pitch=1.3, g=.22)
S('impactmetal-heavy-001', w('sold', 1) + .05, pitch=.7, g=.22)
for k in range(5): pop_(w('billion') + k * .12, .25, 900 + 150 * k)
for k in range(3): S('impactglass-light-001', D - .8 + k * .33, pitch=2.2, g=.11)
m.write(f'{P}/pop2_raw.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{P}/pop2_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '44100', f'{P}/pop2_mix.wav'], check=True)
print(n[0], 'events', round(D, 1), 's')

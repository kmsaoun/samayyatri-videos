# Pighli Chocolate mix: voice (a parameter) + bouncy bed (english/tools/music.py) + ~30 clean effects on the story's actions.
# Effects follow the PICTURE (Hindi word times in times.js), so the same music and effects serve the English version.
# usage: python3 mix.py VOICE.wav OUT.wav [music_db]
import json, re, sys, subprocess, numpy as np
sys.path.insert(0, '/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix, SR
VOICE, OUT = sys.argv[1], sys.argv[2]; MDB = float(sys.argv[3]) if len(sys.argv) > 3 else -18
src = open('times.js').read()
L = json.loads(re.search(r'LINES = (\[.*?\]);', src).group(1)); W = json.loads(re.search(r'WORDS = (\[.*?\]);', src).group(1))
D = float(re.search(r'END = ([\d.]+)', src).group(1))
def w(word, n=0): f = [x for x in W if x['w'].lower() == word.lower()]; return (f[n] if n < len(f) else f[-1])['s']
ln = lambda i: L[i - 1]['s']
cut = lambda i: (L[i - 1]['s'] + L[i - 2]['e']) / 2
m = Mix(D, seed=16)
m.voice(VOICE, at=0, gain_db=0)
m.music_file('music_bouncy.wav', gain_db=MDB)
FX = 1.6; n = [0]
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); n[0] += 1
def pop_(t, g=.5, f0=900):              # a clean cartoon "pop": short sine drop
    k = np.arange(int(.09 * SR)) / SR; x = np.sin(2 * np.pi * np.cumsum(f0 * np.exp(-k / .025) + 180) / SR) * np.exp(-k / .02)
    m.put(t, x, g * FX, 0, .1); n[0] += 1
def hum(t, d, g=.05, f=120):            # the radar machine's soft electric hum
    k = np.arange(int(d * SR)) / SR; x = (np.sin(2 * np.pi * f * k) + .4 * np.sin(2 * np.pi * 2 * f * k)) * np.minimum(1, np.minimum(k / .2, (d - k) / .3))
    m.put(t, x, g * FX, 0, .05); n[0] += 1
def drip(t, g=.25):                     # a gooey "plip": a rising sine blip
    k = np.arange(int(.08 * SR)) / SR; x = np.sin(2 * np.pi * np.cumsum(500 + 2500 * k / .08) / SR) * np.exp(-k / .03)
    m.put(t, x, g * FX, 0, .1); n[0] += 1
def ding(t, g=.3, f=1760):              # the microwave "ding"
    k = np.arange(int(.9 * SR)) / SR; x = (np.sin(2 * np.pi * f * k) + .3 * np.sin(2 * np.pi * 2.76 * f * k)) * np.exp(-k / .25)
    m.put(t, x, g * FX, 0, .2); n[0] += 1
hum(0, cut(2), .05); hum(cut(4) - .1, cut(5) - cut(4), .035)
for k in range(3): drip(w('pighal') + k * .22, .22)                        # chocolate melts
S('impactsoft-medium-003', w('nahin') + .05, pitch=1.3, g=.12)           # pulls the bar out
S('impactbell-heavy-001', w('hairaani') + .02, pitch=2.0, g=.2)          # shock
pop_(w('kaise') + .05, .4, 800)                                          # the ? pops up
for k in range(4): S('footstep-wood-001', cut(3) + .15 + k * .32, pitch=1.3, g=.12)   # walks in
S('cloth2', w('daane') + .05, pitch=1.1, g=.12)                          # corn bag
S('impactplate-light-001', w('rakh') + .05, pitch=1.4, g=.16)            # the bowl on the table
for k in range(16): pop_(w('phat') - .1 + k * .085 + (k % 3) * .02, .28, 700 + 90 * (k % 7))   # popcorn!
for k in range(6): pop_(w('poori') + k * .16, .18, 900 + 120 * k)
S('impactmetal-light-001', w('rakha') + .02, pitch=1.6, g=.12)           # egg into the kettle
S('impactsoft-heavy-001', w('phata') + .02, pitch=1.2, g=.35); m.splash(w('phata') + .15, g=.5); n[0] += 2   # BANG + splat
for t in [cut(3), cut(7) + .02, cut(8) + .02, cut(9), cut(10), cut(11), cut(12), cut(13)]: m.whoosh(t - .15, d=.6, g=.14 * FX); n[0] += 1
S('impactmetal-medium-001', w('daalin') + .05, pitch=1.2, g=.2)          # metal box door shuts
ding(w('khaana') - .1, .25)                                              # ding! food is hot
S('impactplank-medium-001', w('patent') + .02, pitch=1.4, g=.3)          # STAMP
S('cloth3', w('microwave') - .3, pitch=.9, g=.18)                        # the curtain drops
for k, f in enumerate([1.2, 1.5, 1.8]): S('impactbell-heavy-001', w('microwave') + .05 + k * .1, pitch=f, g=.13)   # ta-da
for k in range(3): S('impactwood-medium-001', w('chhah') - .3 + k * .12, pitch=1.8 + .3 * k, g=.08)   # ruler slides up
S('impactmetal-heavy-001', w('kilo') + .03, pitch=.7, g=.35)             # THUD 340 kg
S('metallatch', w('dollar') + .05, pitch=1.2, g=.18)                     # price tag swings on
S('impactsoft-medium-002', w('ghar') + .05, pitch=1.1, g=.14)            # bump at the door
S('impacttin-medium-001', w('bilkul') + .02, pitch=.8, g=.2)             # sad "doink" on SOLD: 0
S('impactplate-light-002', w('saal', 0) + .05, pitch=1.6, g=.1)          # calendar flips
ding(w('microwave', 1) + .3, .22)                                        # the little oven's ding
for k in range(6): ding(w('ghar', 1) - .2 + k * .22, .07, 1500 + 120 * k)   # windows light up
for k, f in enumerate([1.2, 1.5, 1.8]): S('impactbell-heavy-001', ln(11) + k * .1, pitch=f, g=.14)   # the billboard
m.crowd(ln(11) - .1, ln(12) - .3, g=.05); n[0] += 1
S('cloth1', w('mile') - .2, pitch=1.2, g=.12)                            # the note handed over
S('impacttin-medium-001', w('do') + .05, pitch=.7, g=.22)                # two... dollars
for k in range(3): drip(w('pighli') + k * .2, .18)
hum(LOOP := D - .9, .9, .05)                                             # back at the machine (loop)
m.write('_raw.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '_raw.wav', '-af', 'loudnorm=I=-14:TP=-2.2:LRA=9', '-ar', '44100', OUT], check=True)
print(n[0], 'events', round(D, 1), 's ->', OUT)

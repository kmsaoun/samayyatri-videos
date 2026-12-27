# Galti Ka Gond mix: voice (a parameter) + bouncy bed (english/tools/music.py) + ~30 clean effects on the story's actions.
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
m = Mix(D, seed=15)
m.voice(VOICE, at=0, gain_db=0)
m.music_file('music_bouncy.wav', gain_db=MDB)
FX = 1.6; n = [0]
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); n[0] += 1
def pop_(t, g=.5, f0=900):              # a clean cartoon "pop": short sine drop
    k = np.arange(int(.09 * SR)) / SR; x = np.sin(2 * np.pi * np.cumsum(f0 * np.exp(-k / .025) + 180) / SR) * np.exp(-k / .02)
    m.put(t, x, g * FX, 0, .1); n[0] += 1
def peel(t, g=.3):                      # a short paper "fwip": band noise sweeping up
    k = np.arange(int(.18 * SR)) / SR; x = np.random.default_rng(int(t * 100)).standard_normal(len(k))
    from scipy.signal import butter, sosfilt
    x = sosfilt(butter(2, [1800, 6500], 'band', fs=SR, output='sos'), x) * np.minimum(1, k / .02) * np.exp(-k / .06)
    m.put(t, x, g * FX, 0, .1); n[0] += 1
# soft whooshes only where the place changes
for t in [cut(3), cut(4) + 1.85, cut(9), cut(13)]: m.whoosh(t - .15, d=.6, g=.16 * FX); n[0] += 1
# hook: the stick clinks in the glass while he stirs
for k in range(4): S('impactglass-light-001', 0.15 + k * 0.4, pitch=2.2, g=.12)
pop_(w('mazboot') + .05, .45, 700)                                  # the glue bubbles
peel(w('galti') + .1, .35); S('impactsoft-medium-002', w('galti') + .85, pitch=1.4, g=.18)   # the test sheet slides and lands
S('impacttin-medium-001', w('kamzor') + .02, pitch=0.8, g=.2)       # sad "doink" on WEAK GLUE
pop_(w('chipak') + .02, .5, 1100)                                   # the note sticks
peel(w('utar') - .05, .4)                                           # ...and peels off
for k in range(5): S('impactplate-light-001', ln(3) + .25 + k * .38, pitch=2.4, g=.07)   # calendar pages flip
S('impactsoft-medium-003', w('samajh') + .05, pitch=0.8, g=.2)      # the boss's "no"
S('impactbell-heavy-001', w('aadmi', 1) + .05, pitch=1.6, g=.14)    # a new man
for k in range(3): S('impactglass-light-002', w('gaana') + k * .25, pitch=1.8 + .3 * k, g=.12)   # choir notes
for k in range(3): peel(w('gir') - .15 + k * .14, .22)              # slips flutter out
S('impactsoft-medium-001', w('gir') + .7, pitch=1.6, g=.14)
S('impactbell-heavy-001', w('yaad') + .02, pitch=2.2, g=.24)        # the idea bulb
pop_(w('laga') + .1, .45, 1000)                                     # glue dab
S('cloth2', w('chipka') + .05, pitch=1.2, g=.14)                    # book shake
peel(w('hataane') + .05, .4)
for k in range(4): S('impactglass-light-001', w('saaf') + k * .1, pitch=2.6 + .2 * k, g=.1)   # clean sparkle
for k in range(4): S('impactwood-medium-001', w('note') + k * .16, pitch=2.4, g=.06)          # pencil taps
pop_(w('chipka', 1) + .05, .5, 1100)                                # note on the boss's file
S('impactbell-heavy-001', w('diya', 1) + .1, pitch=1.4, g=.18)
S('metallatch', w('becha') + .05, pitch=1.2, g=.18)                 # shop register
S('impactplank-medium-001', w('bika') + .1, pitch=1.3, g=.22)       # the pad stack tips over
for k in range(6): pop_(w('muft') - .3 + k * .12, .22, 900 + 120 * k)   # notes fly out
for k, f in enumerate([1.2, 1.5, 1.8]): S('impactbell-heavy-001', ln(11) + k * .1, pitch=f, g=.16)   # 90% YES!
m.crowd(ln(11) - .1, ln(12) - .1, g=.06); n[0] += 1
for k in range(6): pop_(w('crore') + k * .12, .25, 900 + 150 * k)  # the mountain of notes
peel(w('chipakta') + .05, .35); S('impactsoft-medium-002', w('chipakta') + .75, pitch=1.4, g=.16)
for k in range(3): S('impactglass-light-001', D - .8 + k * .4, pitch=2.2, g=.11)   # back to stirring (loop)
m.write('_raw.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '_raw.wav', '-af', 'loudnorm=I=-14:TP=-2.2:LRA=9', '-ar', '44100', OUT], check=True)
print(n[0], 'events', round(D, 1), 's ->', OUT)

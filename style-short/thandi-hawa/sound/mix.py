# Thandi Hawa mix: music.py bouncy bed, ~30 clean effects on the Hindi timeline; the voice file is a parameter
# usage: python3 mix.py VOICE.wav OUT.wav [music_db]   (effects follow the Hindi word times: the picture's timeline)
import json, sys, subprocess, numpy as np
sys.path.insert(0, '/home/claude/sk17/snd')
from audio_kit import Mix, SR
voice, out = sys.argv[1], sys.argv[2]
mdb = float(sys.argv[3]) if len(sys.argv) > 3 else -17
W = json.load(open('/home/claude/sk17/words_hi.json'))
LS = {}
for i, w in enumerate(W): LS.setdefault(w['line'], i)
def wr(l, k=0): return W[LS[l] + k]['s']
D = W[-1]['e'] + 1.0
m = Mix(D, seed=17)
m.voice(voice, at=0, gain_db=0)
m.music_file('/home/claude/sk17/snd/music_bouncy.wav', gain_db=mdb)
FX = 1.6; n = [0]
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); n[0] += 1
def pop_(t, g=.5, f0=900):
    k = np.arange(int(.09 * SR)) / SR; x = np.sin(2 * np.pi * np.cumsum(f0 * np.exp(-k / .025) + 180) / SR) * np.exp(-k / .02)
    m.put(t, x, g * FX, 0, .1); n[0] += 1
def roar(t, d=2.0, g=.35):                 # a low fire roar: band-limited low noise, no hiss
    nn = int(d * SR); x = np.random.default_rng(3).standard_normal(nn)
    from audio_kit import _bp
    x = _bp(x, 60, 420); e = np.minimum(1, np.arange(nn) / (.06 * SR)) * np.exp(-np.arange(nn) / SR / (d * .45))
    m.put(t, x / np.abs(x).max() * e, g * FX, 0, .2); n[0] += 1
def wh(t, d=.6, g=.16): m.whoosh(t - .15, d=d, g=g * FX); n[0] += 1
# place changes
for l in [2, 5, 8, 10, 11, 13, 15]: wh(wr(l))
wh(wr(10, 7)); wh(wr(15, 7), .9, .2)
# hook
S('impactmetal-medium-001', 0.05, pitch=.8, g=.2)
for k in range(3): pop_(wr(0, 7) + k * .22, .18, 500)
wh(wr(0, 8), .5, .12)
S('impactbell-heavy-001', wr(0, 15), pitch=1.3, g=.16)
pop_(wr(1, 1), .3, 700)
S('impactbell-heavy-002', wr(2, 7), pitch=1.7, g=.2)      # the till: dear
wh(wr(2, 9), .7, .12)                                     # the clock spins
pop_(wr(3, 8), .3, 1100)
for k in range(4): S('impactmetal-light-001', wr(4) + .35 + k * .62, pitch=1.1, g=.18)   # hammering the pot
pop_(wr(4, 13), .35, 1000)
m.splash(wr(5) + .35, g=.35); n[0] += 1
S('metallatch', wr(5, 8), pitch=.9, g=.35)
roar(wr(5, 8) + .05, 1.2, .12)
S('impactpunch-heavy-001', wr(6, 6) - .02, pitch=.6, g=.4)
roar(wr(6, 6), 3.2, .4)
for k in range(6): S('impactglass-light-002', wr(7) + .15 + k * .27, pitch=2.4, g=.08)  # spark crackle
S('impactmetal-medium-002', wr(7, 4) + .3, pitch=.7, g=.22)                              # the pot tilts
m.splash(wr(7, 4) + .9, g=.3); n[0] += 1
S('impactbell-heavy-001', wr(7, 9), pitch=1.5, g=.2)
S('bookplace1', wr(8) + .3, pitch=1.0, g=.25)
for k in range(2): S('impactbell-heavy-003', wr(8, 9) + k * .14, pitch=2.2, g=.12)        # coins
for k in range(3): S('impactmetal-light-002', wr(9) + .2 + k * .55, pitch=1.0, g=.2)
S('impactglass-heavy-001', wr(9, 8), pitch=1.0, g=.45)                                   # it shatters
S('impactplank-medium-001', wr(10, 4), pitch=1.1, g=.35)                                 # the page slapped down
S('impactpunch-medium-001', wr(10, 9), pitch=1.0, g=.25)
for k in range(5): S('footstep-concrete-00%d' % k, wr(11) + .2 + k * .32, pitch=1.0, g=.12)
S('creak2', wr(11) + .4, pitch=1.1, g=.12)
S('impactmetal-heavy-001', wr(11, 9), pitch=.8, g=.3)                                    # the gate
for k in range(3): S('impactbell-heavy-003', wr(12, 2) + k * .16, pitch=2.0, g=.12)
pop_(wr(12, 7), .3, 800)
S('impactpunch-medium-002', wr(12, 10), pitch=1.2, g=.2)
S('impactbell-heavy-001', wr(12, 11), pitch=1.6, g=.24); pop_(wr(12, 11) + .05, .3, 1200)
pop_(wr(13, 2), .35, 900); pop_(wr(13, 4), .35, 1000); pop_(wr(13, 11), .35, 1100)
for k in range(4): pop_(wr(13, 5) + k * .35, .12, 600 + 80 * k)
roar(wr(14, 3), 1.4, .18); pop_(wr(14, 7), .3, 1000)
S('impactbell-heavy-001', wr(14, 15), pitch=1.4, g=.22)
roar(wr(15), 1.6, .12)
m.engine_pass(wr(15, 9), d=3.0, g=.14); n[0] += 1
S('impactbell-heavy-001', wr(15, 13), pitch=1.2, g=.18)
m.write(out + '.raw.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', out + '.raw.wav', '-af', 'loudnorm=I=-14:TP=-2.0:LRA=9', '-ar', '44100', out], check=True)
print(n[0], 'events', round(D, 2), 's')

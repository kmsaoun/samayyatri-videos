# Dabba Marod Do mix: the Gemini voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
# python3 sound/sound.py [bed gain]   (run from the film folder; audio_kit and its sfx live in pipeline/ on main)
import json, os, sys, subprocess
K = os.environ.get('AUDIO_KIT', '/home/claude/sy-main/pipeline/scripts')
sys.path.insert(0, K)
from audio_kit import Mix
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(f'{P}/src/films/dabba/words.json'))
D = W[-1]['e'] + 1.0 + 0.05
BED = float(sys.argv[1]) if len(sys.argv) > 1 else 1.6
m = Mix(D, seed=13)
m.voice(f'{P}/public/dabba/voice.wav', at=0, gain_db=0)
m.music('hopeful', bpm=100, gain=BED)
ev = []
FX = 2.0
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); ev.append((round(t, 2), name))
def WH(t, d=.9, g=.26): m.whoosh(t - 0.3, d=d, g=g * FX); ev.append((round(t, 2), 'whoosh'))
def POP(t, g=.22): m.splash(t, g=g * FX); ev.append((round(t, 2), 'pop'))
def ENGINE(t, d, g=.16): m.nb(t, 60, 400, d, .25, .4, g * FX); m.nb(t, 400, 1400, d, .25, .4, g * .35 * FX); ev.append((round(t, 2), 'engine'))
def GUST(t, d=1.0, g=.2): m.nb(t, 300, 2500, d, d * .4, d * .5, g * FX); ev.append((round(t, 2), 'gust'))
def CREAK(t, g=.3): S(f'creak{1 + int(t * 10) % 3}', t, g=g, pitch=1.6)
N = [14, 7, 11, 13, 12, 13, 12, 13, 12, 8, 10, 13, 8, 13, 15, 14, 10]
LS = [sum(N[:i]) for i in range(len(N))]
Lw = lambda i, k=0: W[LS[i] + k]['s']
L = lambda i: Lw(i)
LOOP = D - 0.05 - 0.9
# the shop: a quiet street outside, the box creaks as he twists it, a whoosh on the claim, the laugh
m.street_bed([(0, 0), (0.1, .35), (L(3), .35), (L(3) + .3, 0), (L(6), 0), (L(6) + .3, .35), (L(7), .35), (L(7) + .3, 0), (L(10), 0), (L(10) + .3, .35), (L(11), .35), (L(11) + .3, 0), (L(16), 0), (L(16) + .3, .35), (D, .35)])
for k in range(3): CREAK(Lw(0, 7) + k * 0.16)
WH(Lw(0, 11), d=.6, g=.3)
m.crowd(L(1) - 0.05, L(2) + 0.2, g=.2); ev.append((L(1), 'laugh'))
# the shop at work: hammer on a wheel rim
WH(L(2), d=.8, g=.18)
for k in range(3): S('impactmetal-light-001', Lw(2, 5) + 0.1 + k * 0.62, g=.2, pitch=1.3)
# the dunes: wind, the glider's flight, a gust flips it, the crash in the sand
m.wind_bed([(0, 0), (L(3) - .2, 0), (L(3), .7), (L(6) - .2, .7), (L(6), 0), (L(7) - .2, 0), (L(7), .7), (Lw(8, 6) - .2, .7), (Lw(8, 6), 0), (D, 0)])
WH(L(3), d=1.0)
GUST(Lw(3, 9) - 0.1, d=1.2, g=.3); S('cloth3', Lw(3, 10), g=.2)
GUST(Lw(4, 4), d=0.9, g=.25)
S('impactsoft-heavy-001', Lw(4, 10), g=.55); S('impactwood-medium-002', Lw(4, 10) + 0.04, g=.35); POP(Lw(4, 10) + 0.06, g=.3)
# the kite: a cry, wing feathers
WH(L(5), d=1.0, g=.2)
m.nb(Lw(5, 3), 2400, 3600, .45, .03, .25, .1 * FX); m.nb(Lw(5, 6) + .3, 2200, 3400, .5, .03, .3, .09 * FX); ev.append((Lw(5, 3), 'cry'))
# the box again, the cloth wings twist on the bench
WH(L(6), d=.9, g=.22)
for k in range(2): CREAK(Lw(6, 3) + k * 0.2, g=.25)
CREAK(Lw(6, 10) + 0.1, g=.22)
# the brothers push it on the sand; the engine, the lift-off, the run
WH(L(7), d=.9)
for k in range(3): m.step(L(7) + 0.4 + k * 0.6, surface='grass', g=.16 * FX)
ev.append((L(7), 'steps'))
ENGINE(L(8) - 0.3, Lw(8, 6) - L(8) + 0.5, g=.18)
# the newsroom: typing, the letter tossed into the basket, his laugh
WH(Lw(8, 6), d=.8)
for k in range(6): m.tick(Lw(8, 6) + 0.05 + k * 0.13, g=.07 * FX, pan=-.2)
ev.append((Lw(8, 6), 'typing'))
S('cloth1', Lw(8, 10), g=.18); S('dropleather', L(9) - 0.05, g=.3)
m.crowd(Lw(9, 3), L(10), g=.1); ev.append((Lw(9, 3), 'laugh'))
# liars: the customers laugh over the paper, a sigh
WH(L(10), d=.8, g=.2)
m.crowd(L(10), Lw(10, 5), g=.17); ev.append((L(10), 'laugh'))
m.sigh(Lw(10, 6), g=.25); ev.append((Lw(10, 6), 'sigh'))
# Le Mans: the crowd's murmur, the engine passing, a gasp and applause
WH(L(11), d=1.0)
m.crowd(L(11), L(13) - 0.2, g=.12)
m.engine_pass(L(11) + 0.4, d=3.4, g=.2 * FX); ev.append((L(11) + 0.4, 'engine'))
m.engine_pass(Lw(11, 9), d=3.0, pan0=.6, pan1=-.7, g=.2 * FX); ev.append((Lw(11, 9), 'engine'))
for k in range(10): S('impactsoft-medium-001', Lw(11, 12) + 0.1 + k * 0.09, g=.06, pitch=1.6 + 0.2 * (k % 3))
ev.append((Lw(11, 12), 'applause'))
# the board: the tip creaks round, the air arrow rushes up, the labels pop, the machine banks and turns
WH(L(13), d=1.0, g=.2)
CREAK(Lw(13, 3), g=.25); POP(Lw(13, 4)); GUST(Lw(13, 9), d=1.0, g=.2); POP(Lw(13, 10))
WH(Lw(14, 6), d=1.0, g=.2); POP(Lw(14, 12))
# today: the jet's hum, the aileron's whirr, the label
WH(L(15), d=1.0)
m.air_bed([(0, 0), (L(15) - .2, 0), (L(15), .7), (L(16) - .2, .7), (L(16), 0), (D, 0)])
ENGINE(L(15), L(16) - L(15), g=.1)
for k in range(3): m.nb(Lw(15, 5) + k * 1.2, 900, 2400, .35, .05, .15, .07 * FX)
ev.append((Lw(15, 5), 'whirr'))
# punch: the box once more, a bell, back to the opening
WH(L(16), d=.9); S('impactbell-heavy-001', Lw(16, 7), g=.18, pitch=2.0)
WH(LOOP, d=.8)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{P}/sound/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=7', '-ar', '48000', f'{P}/sound/mix.wav'], check=True)
ts = sorted(t for t, _ in ev)
grp = []
for t in ts:
    if not grp or t - grp[-1] > 0.45: grp.append(t)
print('effect moments', len(grp), 'per min', round(len(grp) / D * 60, 1), '(raw layers', len(ev), ')')

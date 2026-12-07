# Ice King mix: voice, the kit's synth bed, effects on the story's actions; then loudnorm -14 LUFS, -1 dBTP.
import json, sys, subprocess
sys.path.insert(0, '/home/claude/kmsaoun/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P = '/home/claude/kmsaoun/samayyatri-videos/style-short/haath-dho'
W = json.load(open(f'{P}/src/films/ice/words.json')); L = json.load(open(f'{P}/src/films/ice/lines.json'))
def w(word, n=0):
    hits = [x for x in W if x['w'] == word]; return hits[n]['s']
ln = lambda i: L[i]['s']
D = W[-1]['e'] + 0.5
m = Mix(D, seed=7)
m.voice(f'{P}/public/ice/voice.wav', at=0, gain_db=0)
m.music('hopeful', bpm=100, gain=float(sys.argv[1]) if len(sys.argv) > 1 else 1.6)
FX = 2.0; ev = []
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); ev.append((round(t, 2), name))
def WH(t, d=.5, g=.3): m.whoosh(t - 0.15, d=d, g=g * FX); ev.append((round(t, 2), 'whoosh'))
# cuts and dissolves
for t in [w('sends'), w('island'), ln(1), w('No'), w('So'), ln(3), ln(4), w('thrown'), ln(5), w('Let'), ln(7), ln(8), ln(10), ln(11), ln(12)]: WH(t)
for t in [ln(2), ln(6), ln(9)]: WH(t, d=.9, g=.28)
# hook: ice clinks as he pats the blocks
for k in range(3): S('impactglass-light-002', w('sends') + 0.15 + k * 0.33, pitch=1.3, g=.3)
m.splash(w('island') + 0.2, g=.5 * FX); ev.append((w('island'), 'waves'))
m.crowd(ln(1) + 0.2, w('No') - 0.05, g=.18); ev.append((ln(1), 'laughs'))
S('impactwood-medium-001', w('No') + 0.1, g=.45)
S('impactglass-light-001', w('So') + 0.1, pitch=2.0, g=.35)  # coin
S('impactbell-heavy-001', w('So') + 0.8, pitch=1.4, g=.22)
for k in range(4): m.splash(w('melted') + k * 0.28, g=.25 * FX)
ev.append((w('melted'), 'drips'))
m.tick(w('Nobody'), g=.08); m.sigh(ln(4) + 0.2, g=.35)
for k in range(3): S('impactmetal-heavy-002', w('times') + k * 0.28, g=.55)
m.cloth(w('diary'), g=.15); S('impactbell-heavy-001', w('Let') + 0.05, pitch=1.1, g=.3)
for k in range(5): S('chop', ln(6) + 0.3 + k * 0.62, pitch=0.9, g=.3)
m.door_open(ln(7) + 0.3)
for k in range(3): m.cup_down(ln(8) + 0.4 + k * 0.45)
for k in range(3): S('impactglass-light-002', w('Once') + k * 0.2, pitch=1.5, g=.28)
m.crowd(w('Once') + 0.5, w('Once') + 2.0, g=.12)
m.splash(ln(9) + 0.3, g=.4 * FX); m.tick(w('expects'), g=.08)
S('impactbell-heavy-001', ln(10) + 0.1, pitch=0.9, g=.35)
m.crowd(w('city'), ln(11) + 0.2, g=.24); ev.append((w('city'), 'cheer'))
for k in range(5): S('impactglass-light-001', ln(11) + 0.2 + k * 0.18, pitch=2.0, g=.25)  # coins
S('impactbell-heavy-001', w('rich') + 0.1, pitch=1.3, g=.3)
S('impactsoft-medium-002', ln(12) + 0.05, pitch=1.2, g=.35)
m.crowd(ln(12) + 1.0, D - 0.2, g=.14)
m.write(f'{P}/sound/ice_raw.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{P}/sound/ice_raw.wav', '-af', 'loudnorm=I=-14:TP=-1:LRA=9', '-ar', '44100', f'{P}/sound/ice_mix.wav'], check=True)
print(len(ev) + 12, 'events', round(D, 1), 's')

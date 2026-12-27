# Play-Doh mix: voice, the kit's synth bed, effects on the story's actions; then loudnorm -14 LUFS, -1 dBTP.
import json, sys, subprocess
sys.path.insert(0, '/home/claude/kmsaoun/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P = '/home/claude/kmsaoun/samayyatri-videos/style-short/haath-dho'
W = json.load(open(f'{P}/src/films/doh/words.json')); L = json.load(open(f'{P}/src/films/doh/lines.json'))
def w(word, n=0): return [x for x in W if x['w'] == word][n]['s']
ln = lambda i: L[i]['s']
D = W[-1]['e'] + 1.1
m = Mix(D, seed=11)
m.voice(f'{P}/public/doh/voice.wav', at=0, gain_db=0)
m.music('hopeful', bpm=104, gain=1.6)
FX = 2.0; n = [0]
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); n[0] += 1
def WH(t, d=.5, g=.3): m.whoosh(t - 0.15, d=d, g=g * FX); n[0] += 1
for t in [w('scrub'), ln(1), w('Roll'), ln(3), w('Nobody'), ln(7), ln(8), ln(9), ln(11), ln(13), D - 0.9]: WH(t)
for t in [ln(2), ln(4), ln(5), ln(6), ln(10), ln(12), ln(14)]: WH(t, d=.9, g=.26)
# hook: kids giggle, then wet dough rolling on the wall
m.crowd(0.05, w('scrub'), g=.12); n[0] += 1
for k in range(4): S('impactsoft-medium-001', w('scrub') + 0.1 + k * 0.32, pitch=0.8, g=.32)
for k in range(3): S('creak1', ln(1) + 0.4 + k * 0.9, pitch=1.6, g=.12)                 # coal stove ticking
S('impactmetal-light-001', ln(2) + 0.2, pitch=0.8, g=.3); S('chop', ln(2) + 0.7, pitch=0.7, g=.25)   # factory clank, stir
for k in range(4): S('impactsoft-medium-002', w('Roll') + k * 0.36, pitch=0.85, g=.3)
for k in range(5): S('impactglass-light-001', ln(3) + 0.2 + k * 0.16, pitch=2.0, g=.22)     # coins: good years
S('metalclick', ln(4) + 0.3, g=.3); m.tick(w('Nobody'), g=.08); n[0] += 1                 # gas tap
S('impactmetal-heavy-001', ln(5) + 0.2, pitch=0.6, g=.3); m.sigh(w('Shelves'), g=.3); n[0] += 1   # slump
m.door_open(ln(6) + 0.1); n[0] += 1
m.cloth(w('brings'), g=.2); S('impacttin-medium-001', w('brings') + 0.3, g=.3); n[0] += 1
m.crowd(w('squish') - 0.3, ln(9) - 0.1, g=.22); n[0] += 1                                  # kids go crazy
for k in range(4): S('impactsoft-medium-001', w('squish') + k * 0.3, pitch=1.2, g=.25)
S('impactpunch-medium-001', w('Sell') + 0.05, pitch=1.2, g=.3)
for k in range(4): S('impactglass-light-002', ln(10) + 0.2 + k * 0.33, pitch=1.4 + 0.2 * k, g=.22)   # colours
S('impactbell-heavy-001', w('Play-Doh') + 0.05, pitch=1.3, g=.35)
S('impacttin-medium-001', ln(11) + 0.15, g=.3); S('impactglass-light-001', w('toy', 2) + 0.2, pitch=2.0, g=.3)
for k, f in enumerate([1.5, 1.9, 2.25]): S('impactbell-heavy-001', ln(12) + 0.2 + k * 0.18, pitch=f, g=.18)   # TV jingle
m.crowd(w('explodes'), ln(13), g=.22); n[0] += 1
for k in range(10): S('impacttin-medium-001', ln(13) + 0.1 + k * 0.09, pitch=0.9 + 0.05 * k, g=.18)        # cans pile up
S('impactbell-heavy-001', w('saw') + 0.1, pitch=1.2, g=.3)
m.crowd(D - 0.9, D, g=.12); n[0] += 1   # the loop: the kids' giggle carries into the opening
m.write(f'{P}/sound/doh_raw.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{P}/sound/doh_raw.wav', '-af', 'loudnorm=I=-14:TP=-1:LRA=9', '-ar', '44100', f'{P}/sound/doh_mix.wav'], check=True)
print(n[0], 'events', round(D, 1), 's')

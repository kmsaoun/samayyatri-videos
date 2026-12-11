# Popsicle mix: voice, the kit's synth bed, effects on the story's actions; then loudnorm -14 LUFS, -1 dBTP.
import json, sys, subprocess
sys.path.insert(0, '/home/claude/kmsaoun/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P = '/home/claude/pop'
W = json.load(open(f'{P}/words.json')); L = json.load(open(f'{P}/lines.json'))
def w(word, n=0): return [x for x in W if x['w'].rstrip(':') == word][n]['s']
ln = lambda i: L[i - 1]['s']
cut = lambda i: (L[i - 1]['s'] + L[i - 2]['e']) / 2
D = W[-1]['e'] + 1.1
m = Mix(D, seed=13)
m.voice(f'{P}/voice.wav', at=0, gain_db=0)
m.music('hopeful', bpm=100, gain=1.6)
FX = 2.0; n = [0]
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); n[0] += 1
def WH(t, d=.5, g=.3): m.whoosh(t - 0.15, d=d, g=g * FX); n[0] += 1
for i in [3, 4, 6, 8, 9, 10, 11, 12, 14, 16]: WH(cut(i))
for t in [w('cold'), w('ice'), w('beach'), w('Epsicles'), w('better'), w('money'), w('since'), w('Popsicles', 1), D - 0.9]: WH(t, d=.8, g=.24)
# hook: the stick clinks in the glass while he stirs, then the door as he goes in
for k in range(5): S('impactglass-light-001', 0.15 + k * 0.33, pitch=2.2, g=.16)
m.door_open(w('porch') + 0.2); n[0] += 1
m.splash(w('water'), g=.35); n[0] += 1; S('impactglass-light-002', w('stick') + 0.05, pitch=1.8, g=.2)
# the cold night: wind, crackling frost
m.wind_bed([(0, 0), (ln(3) - 0.3, 0), (ln(3) + 0.3, .45), (ln(4) - 0.4, .45), (ln(4), 0), (D, 0)]); n[0] += 1
for k in range(6): S('impactglass-light-002', w('colder') + k * 0.14, pitch=2.6 + 0.1 * k, g=.12)
# morning: door, the shock, the ice block
m.door_open(ln(4) + 0.1); n[0] += 1
S('impactbell-heavy-001', w('ice') + 0.05, pitch=2.0, g=.22)
S('impactsoft-medium-002', w('pulled'), pitch=0.9, g=.3); S('impactpunch-medium-001', w('slid') + 0.15, pitch=1.6, g=.3)
S('impactbell-heavy-001', w('amazing') + 0.1, pitch=1.5, g=.28)
# eighteen years go by: the clock
for k in range(8): m.tick(w('grew') + k * 0.32, g=.07); n[0] += 1
# kids, the treat, the beach
m.crowd(w('kids') - 0.2, ln(9) + 0.8, g=.12); n[0] += 1
S('impacttin-medium-001', w('frozen'), g=.25)
m.crowd(w('beach'), ln(12), g=.2); n[0] += 1
S('impactbell-heavy-001', w('Epsicles') + 0.05, pitch=1.2, g=.25)
S('impactbell-heavy-001', w("Pop's") + 0.05, pitch=1.4, g=.22)
for k, f in enumerate([1.2, 1.5, 1.8]): S('impactbell-heavy-001', ln(12) + k * 0.12, pitch=f, g=.2)
S('impactpunch-medium-001', ln(12) + 0.02, pitch=1.2, g=.3)
# patent, empty jar, sold
m.cloth(w('patent'), g=.2); n[0] += 1
S('impacttin-medium-001', w('ran') + 0.1, pitch=1.3, g=.28)
S('impactmetal-heavy-001', w('sold', 1) + 0.05, pitch=0.7, g=.3)
m.sigh(w('flat'), g=.3); n[0] += 1
# today: two billion
m.crowd(ln(15), ln(16), g=.18); n[0] += 1
for k in range(8): S('impactglass-light-001', w('billion') + k * 0.12, pitch=1.4 + 0.12 * k, g=.15)
# the loop: the stirring clink carries into the opening
for k in range(3): S('impactglass-light-001', D - 0.8 + k * 0.33, pitch=2.2, g=.14)
m.write(f'{P}/pop_raw.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{P}/pop_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '44100', f'{P}/pop_mix.wav'], check=True)
print(n[0], 'events', round(D, 1), 's')

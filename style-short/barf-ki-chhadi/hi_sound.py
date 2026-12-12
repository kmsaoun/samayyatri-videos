# Barf Ki Chhadi (Hindi Popsicle) mix: Khaled's Hindi voice, the kit's bed, effects on the actions (en03's, moved to the Hindi words); -14 LUFS
import json, sys, subprocess
sys.path.insert(0, '/home/claude/wt-main/pipeline/scripts')
from audio_kit import Mix
P = '/home/claude/pop'
W = json.load(open(f'{P}/words_hi.json')); L = json.load(open(f'{P}/lines_hi.json'))
def w(word, n=0): return [x for x in W if x['w'] == word][n]['s']
ln = lambda i: L[i - 1]['s']
cut = lambda i: (L[i - 1]['s'] + L[i - 2]['e']) / 2
D = W[-1]['e'] + 1.1
m = Mix(D, seed=13)
m.voice(f'{P}/voice/pop/hindi.wav', at=0, gain_db=0)
m.music('hopeful', bpm=100, gain=1.6)
FX = 2.0; n = [0]
def S(name, t, g=.5, **k): m.sfx(name, t, g=g * FX, **k); n[0] += 1
def WH(t, d=.5, g=.3): m.whoosh(t - 0.15, d=d, g=g * FX); n[0] += 1
for i in [3, 4, 6, 8, 9, 10, 11, 12, 14, 16]: WH(cut(i))
for t in [w('thand'), w('tukda'), w('samundar'), w('Epsicle'), w('behtar'), w('paise'), w('raha'), w('Popsicle', 1), D - 0.9]: WH(t, d=.8, g=.24)
for k in range(5): S('impactglass-light-001', 0.15 + k * 0.33, pitch=2.2, g=.16)
m.door_open(w('gaya') + 0.2); n[0] += 1
m.splash(w('paani'), g=.35); n[0] += 1; S('impactglass-light-002', w('chhadi') + 0.05, pitch=1.8, g=.2)
m.wind_bed([(0, 0), (ln(3) - 0.3, 0), (ln(3) + 0.3, .45), (ln(4) - 0.4, .45), (ln(4), 0), (D, 0)]); n[0] += 1
for k in range(6): S('impactglass-light-002', w('Hamesha') + k * 0.14, pitch=2.6 + 0.1 * k, g=.12)
m.door_open(ln(4) + 0.1); n[0] += 1
S('impactbell-heavy-001', w('tukda') + 0.05, pitch=2.0, g=.22)
S('impactsoft-medium-002', w('kheenchi'), pitch=0.9, g=.3); S('impactpunch-medium-001', w('nikal') + 0.15, pitch=1.6, g=.3)
S('impactbell-heavy-001', w('kamaal') + 0.1, pitch=1.5, g=.28)
for k in range(8): m.tick(w('bada') + k * 0.32, g=.07); n[0] += 1
m.crowd(w('bachche') - 0.2, ln(9) + 0.8, g=.12); n[0] += 1
S('impacttin-medium-001', w('thandi'), g=.25)
m.crowd(w('samundar'), ln(12), g=.2); n[0] += 1
S('impactbell-heavy-001', w('Epsicle') + 0.05, pitch=1.2, g=.25)
S('impactbell-heavy-001', w("Pop's") + 0.05, pitch=1.4, g=.22)
for k, f in enumerate([1.2, 1.5, 1.8]): S('impactbell-heavy-001', ln(12) + k * 0.12, pitch=f, g=.2)
S('impactpunch-medium-001', ln(12) + 0.02, pitch=1.2, g=.3)
m.cloth(w('patent'), g=.2); n[0] += 1
S('impacttin-medium-001', w('khatam') + 0.1, pitch=1.3, g=.28)
S('impactmetal-heavy-001', w('bech') + 0.05, pitch=0.7, g=.3)
m.sigh(w('kangaal'), g=.3); n[0] += 1
m.crowd(ln(15), ln(16), g=.18); n[0] += 1
for k in range(8): S('impactglass-light-001', w('crore') + k * 0.12, pitch=1.4 + 0.12 * k, g=.15)
for k in range(3): S('impactglass-light-001', D - 0.8 + k * 0.33, pitch=2.2, g=.14)
m.write(f'{P}/snd/hi_raw.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{P}/snd/hi_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '44100', f'{P}/snd/hi_mix.wav'], check=True)
print(n[0], 'events', round(D, 1), 's')

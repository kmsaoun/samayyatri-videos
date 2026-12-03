# Haath Dho mix: the cloned voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
import json,sys,subprocess
sys.path.insert(0,'/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P='/home/claude/style-short-1'
W=json.load(open(f'{P}/src/films/hands/words.json'));w=lambda i:W[i]['s']
D=W[-1]['e']+0.45+0.05
BED=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
m=Mix(D,seed=4)
m.voice(f'{P}/public/hands/voice.wav',at=0,gain_db=0)
m.music('hopeful',bpm=96,gain=BED)
ev=[]
FX=2.0 # round 16: effects +6 dB (v4 measured 8.4 effect candidates a minute, theirs 17.5-31.4)
def S(name,t,g=.5,**k): m.sfx(name,t,g=g*FX,**k); ev.append((round(t,2),name))
m.splash(0.08,g=.8*FX); ev.append((0.08,'splash'))
for t in [w(12)-0.1,w(17),w(51),w(82),w(88),w(114),w(181),w(209)]: m.whoosh(t-0.15,d=.5,g=.3*FX); ev.append((t,'whoosh'))
m.crowd(w(21)-0.1,w(25)+0.3,g=.16); ev.append((w(21),'laughs'))
for t in [w(25),w(57),w(122),w(133),w(141),w(194)]: m.whoosh(t-0.35,d=.9,g=.28*FX); ev.append((t,'whoosh'))
for k in range(8): m.step(w(64)+0.3+k*0.36,surface='wood',g=.18*FX)
S('impactwood-medium-001',w(76)+0.05,g=.5)
S('impactplank-medium-002',w(78),g=.45)
m.door_open(w(122)+0.1)
S('impactpunch-heavy-001',w(126)+0.05,g=.6)
S('impactmetal-heavy-002',w(131),g=.55)
for t in [w(157)+.1,w(158),w(160),w(161)]: S('impactglass-light-002',t,pitch=1.6,g=.25)
for t in [w(172),w(173),w(174)]: S('impactsoft-medium-002',t,pitch=1.5,g=.3)
for i in range(5): m.splash(w(186)+i*(w(191)-w(186))/5,g=.35*FX); ev.append((w(186),'splash'))
m.splash(w(194)+0.2,g=.25)
S('impactbell-heavy-001',w(209),pitch=1.2,g=.25)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{P}/sound/mix_raw.wav','-af','loudnorm=I=-14:TP=-1:LRA=7','-ar','48000',f'{P}/sound/mix.wav'],check=True)
print('events',len(ev),'per min',round(len(ev)/D*60,1))

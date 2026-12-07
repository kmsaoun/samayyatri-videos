# Haath Dho mix: the cloned voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
import json,sys,subprocess
sys.path.insert(0,'/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P='/home/claude/style-short-3'
W=json.load(open(f'{P}/src/films/ulcer/words.json'));w=lambda i:W[i]['s']
D=W[-1]['e']+0.45+0.05
BED=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
m=Mix(D,seed=4)
m.voice(f'{P}/public/ulcer/voice.wav',at=0,gain_db=0)
m.music('hopeful',bpm=96,gain=BED)
ev=[]
FX=2.0 # round 16: effects +6 dB (v4 measured 8.4 effect candidates a minute, theirs 17.5-31.4)
def S(name,t,g=.5,**k): m.sfx(name,t,g=g*FX,**k); ev.append((round(t,2),name))
N=[20,4,18,18,15,12,18,13,10,9,14,18,15,13,18];LS=[sum(N[:i]) for i in range(len(N))]
Lw=lambda i,k=0:W[LS[i]+k]['s'];L=lambda i:Lw(i)
S('impactglass-light-001',0.15,g=.4)                                       # glass lifted
for k in range(4): S('impactsoft-medium-00%d'%(k%3),Lw(0,8)+k*0.28,pitch=0.7,g=.35)   # gulps
for t in [Lw(0,7),Lw(0,14),Lw(2,10),Lw(4,13),Lw(5,10),Lw(6,15),Lw(8,3),Lw(9,6),Lw(11,2),Lw(12,14),Lw(14,16)]: m.whoosh(t-0.15,d=.5,g=.3*FX); ev.append((t,'whoosh'))
m.crowd(L(1)-0.1,L(2)+0.1,g=.16); ev.append((L(1),'laugh'))
for t in [L(2),L(3),L(4),L(7),L(8),L(10),L(14)]: m.whoosh(t-0.35,d=.9,g=.28*FX); ev.append((t,'whoosh'))
S('impactsoft-medium-001',Lw(2,10),pitch=1.3,g=.4); S('impactsoft-medium-002',Lw(2,13),pitch=1.3,g=.4); S('impactglass-light-002',Lw(2,16),g=.35)
m.splash(Lw(3,14),g=.3*FX); ev.append((Lw(3,14),'fizz'))
m.crowd(Lw(5,5),L(6),g=.14)
S('impactplank-medium-001',Lw(6,3),g=.4)
for k in range(3): S('impactsoft-medium-003',Lw(6,6)+k*0.5,pitch=1.6,g=.3)   # pig oinks stand-in
m.crowd(Lw(6,15),L(7)+0.2,g=.2)
for k in range(4): S('impactsoft-medium-00%d'%(k%3),Lw(7,10)+k*0.28,pitch=0.7,g=.35)
S('impactsoft-heavy-001',Lw(8,3),g=.5)
for t in [Lw(11,2),Lw(11,5),Lw(11,8)]: S('impactmetal-light-002',t,pitch=1.8,g=.25)   # drilling ticks
S('impactsoft-heavy-002',Lw(12,14),g=.6)
for k in range(6): S('impactglass-light-003',L(13)+0.3+k*0.25,pitch=1.4,g=.25)       # pills
m.crowd(Lw(14,14),Lw(14,17)+0.6,g=.2); ev.append((Lw(14,14),'applause'))
S('impactbell-heavy-001',Lw(14,16),pitch=1.1,g=.3)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{P}/sound/mix_raw.wav','-af','loudnorm=I=-14:TP=-1:LRA=7','-ar','48000',f'{P}/sound/mix.wav'],check=True)
print('events',len(ev),'per min',round(len(ev)/D*60,1))

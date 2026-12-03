# Haath Dho mix: the cloned voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
import json,sys,subprocess
sys.path.insert(0,'/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P='/home/claude/style-short-2'
W=json.load(open(f'{P}/src/films/lift/words.json'));w=lambda i:W[i]['s']
D=W[-1]['e']+0.45+0.05
BED=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
m=Mix(D,seed=4)
m.voice(f'{P}/public/lift/voice.wav',at=0,gain_db=0)
m.music('hopeful',bpm=96,gain=BED)
ev=[]
FX=2.0 # round 16: effects +6 dB (v4 measured 8.4 effect candidates a minute, theirs 17.5-31.4)
def S(name,t,g=.5,**k): m.sfx(name,t,g=g*FX,**k); ev.append((round(t,2),name))
N=[21,6,14,12,12,14,13,8,14,7,8,5,11,7,19,13];LS=[sum(N[:i]) for i in range(len(N))]
Lw=lambda i,k=0:W[LS[i]+k]['s'];L=lambda i:Lw(i)
m.crowd(0.0,Lw(0,10),g=.08); ev.append((0,'murmur'))
for t in [Lw(0,12),Lw(0,17),Lw(6,7),Lw(10,5),Lw(11,2),Lw(14,12)]: m.whoosh(t-0.15,d=.5,g=.3*FX); ev.append((t,'whoosh'))
m.crowd(L(1)-0.1,L(2)+0.2,g=.16); ev.append((L(1),'laugh'))
for t in [L(2),L(4),L(5),L(8),L(15)]: m.whoosh(t-0.35,d=.9,g=.28*FX); ev.append((t,'whoosh'))
S('impactplank-medium-001',Lw(3,1),g=.5); S('impactwood-heavy-002',Lw(3,5),g=.7); S('impactsoft-heavy-001',Lw(3,5)+0.05,g=.5)
for k in range(8): m.step(L(4)+0.2+k*0.45,surface='wood',g=.18*FX)
for k in range(4): S('impactmetal-light-00%d'%(k%4),L(5)+0.3+k*0.4,g=.3)
m.crowd(L(6)+0.5,L(7),g=.12)
S('impactmetal-light-003',L(7)+0.6,pitch=1.5,g=.35)
m.crowd(L(8),L(9),g=.07)
S('chop',Lw(9,1),g=.7); S('impactplank-heavy-000' if False else 'impactplank-medium-003',Lw(9,3),g=.6)
m.crowd(Lw(9,4),L(10)+0.3,g=.2); ev.append((Lw(9,4),'scream'))
S('impactmetal-heavy-001',Lw(10,5),g=.7)
m.crowd(L(11)+0.3,L(12),g=.16); ev.append((L(11),'cheer'))
S('impactmetal-medium-002',Lw(14,4)+0.05,g=.6); S('impactmetal-medium-004',Lw(14,4)+0.12,g=.5)
S('impactbell-heavy-001',L(15)+0.2,pitch=1.1,g=.25)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{P}/sound/mix_raw.wav','-af','loudnorm=I=-14:TP=-1:LRA=7','-ar','48000',f'{P}/sound/mix.wav'],check=True)
print('events',len(ev),'per min',round(len(ev)/D*60,1))

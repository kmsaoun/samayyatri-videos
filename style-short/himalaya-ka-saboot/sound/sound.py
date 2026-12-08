# Himalaya Ka Saboot mix: the cloned voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
import json,sys,subprocess
sys.path.insert(0,'/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P='/home/claude/film/style-short/himalaya-ka-saboot'
W=json.load(open(f'{P}/src/films/himalaya/words.json'))
D=W[-1]['e']+0.45+0.05
BED=float(sys.argv[1]) if len(sys.argv)>1 else 1.6
m=Mix(D,seed=12)
m.voice(f'{P}/public/himalaya/voice.wav',at=0,gain_db=0)
m.music('hopeful',bpm=96,gain=BED)
ev=[]
FX=2.0
def S(name,t,g=.5,**k): m.sfx(name,t,g=g*FX,**k); ev.append((round(t,2),name))
def WH(t,d=.9,g=.26): m.whoosh(t-0.3,d=d,g=g*FX); ev.append((round(t,2),'whoosh'))
N=[18,3,19,15,11,13,13,13,15,12,10,18,14,16,10,19];LS=[sum(N[:i]) for i in range(len(N))]
Lw=lambda i,k=0:W[LS[i]+k]['s'];L=lambda i:Lw(i)
LOOP=D-0.05-0.9
# hook: scissor snips, the pieces slide, the snap zoom
for k in range(2): m.tick(0.35+k*0.5,g=.12*FX); ev.append((0.25+k*0.32,'snip'))
WH(Lw(0,6),d=.5,g=.3); S('impactsoft-medium-001',Lw(0,9),g=.4)
WH(Lw(0,10),d=.4,g=.25); WH(Lw(0,12),d=.5,g=.32)
m.crowd(L(1)-0.1,L(2)+0.2,g=.16); ev.append((L(1),'laugh'))
WH(L(2)); S('impactglass-light-001',Lw(2,5),pitch=1.3,g=.25); S('impactglass-light-002',Lw(2,7),pitch=1.3,g=.25)
S('impactplank-medium-001',Lw(2,16),g=.45)
S('impactsoft-medium-001',L(3)+0.6,g=.35)
for i,k in enumerate([8,9,11]): S('impactglass-light-00%d'%(1+i%2),Lw(3,k),pitch=1.5,g=.3)
WH(L(4),d=.5); m.drone([(0,0),(Lw(4,6),0),(Lw(4,6)+.3,.5),(L(5),.5),(L(5)+.3,0),(D,0)]); ev.append((Lw(4,6),'rumble'))
WH(L(5)); S('impactsoft-heavy-001',Lw(5,5),g=.6); ev.append((Lw(5,5),'slam'))
WH(Lw(6,6)); m.crowd(L(7),L(8)+0.1,g=.15); ev.append((L(7),'laugh'))
for k in range(3): m.step(Lw(7,9)+0.1+k*0.34,surface='wood',g=.18*FX); ev.append((Lw(7,9)+0.1+k*0.34,'step'))
m.wind_bed([(0,0),(L(8)-.3,0),(L(8),.9),(L(9),.9),(L(9)+.3,.2),(L(10),.2),(L(10)+.3,0),(D,0)])
WH(L(8)); 
for k in range(2): m.step(L(8)+0.2+k*0.42,surface='concrete',g=.1*FX); ev.append((L(8)+0.2+k*0.42,'snowstep'))
S('impactsoft-medium-001',Lw(8,9),g=.25)
WH(L(9)); 
for k in range(3): S('impactbell-heavy-001',Lw(9,6)+k*0.5,pitch=2.2,g=.16)
WH(L(10),d=1.2); m.thunder(Lw(10,9),g=.3*FX); ev.append((Lw(10,9),'rumble'))
for k in range(3): m.splash(L(11)+0.3+k*0.8,g=.22*FX); ev.append((L(11)+0.3+k*0.45,'bubble'))
WH(Lw(11,13),d=.5,g=.3)
for k in range(3): m.tick(L(12)+0.3+k*0.9,g=.1*FX); ev.append((L(12)+0.3+k*0.5,'belt'))
WH(Lw(12,8),d=.5)
WH(L(13)); WH(Lw(13,5),d=1.4,g=.22)
m.thunder(Lw(13,15)+0.12,g=.45*FX); S('impactsoft-heavy-001',Lw(13,15)+0.12,g=.7); ev.append((Lw(13,15),'crash'))
m.drone([(0,0),(Lw(14,4),0),(Lw(14,4)+.3,.7),(Lw(14,9),.7),(Lw(14,9)+.3,0),(D,0)])
S('impactbell-heavy-001',Lw(14,9),pitch=1.1,g=.3)
WH(L(15)); S('impactglass-light-002',Lw(15,15),pitch=1.2,g=.3)
WH(LOOP,d=.8)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{P}/sound/mix_raw.wav','-af','loudnorm=I=-14:TP=-1:LRA=7','-ar','48000',f'{P}/sound/mix.wav'],check=True)
print('events',len(ev),'per min',round(len(ev)/D*60,1))

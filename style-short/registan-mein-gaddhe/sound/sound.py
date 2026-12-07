# Registan Mein Gaddhe mix: the cloned voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
import json,sys,subprocess
sys.path.insert(0,'/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P='/home/claude/film/style-short/registan-mein-gaddhe'
W=json.load(open(f'{P}/src/films/desert/words.json'))
D=W[-1]['e']+0.45+0.05
BED=float(sys.argv[1]) if len(sys.argv)>1 else 1.6
m=Mix(D,seed=7)
m.voice(f'{P}/public/desert/voice.wav',at=0,gain_db=0)
m.music('hopeful',bpm=96,gain=BED)
ev=[]
FX=2.0
def S(name,t,g=.5,**k): m.sfx(name,t,g=g*FX,**k); ev.append((round(t,2),name))
N=[19,10,13,14,9,16,8,14,11,16,11,11,14,17,15,13];LS=[sum(N[:i]) for i in range(len(N))]
Lw=lambda i,k=0:W[LS[i]+k]['s'];L=lambda i:Lw(i)
LOOP=D-0.05-0.9
hits=lambda a,b:[(k+0.75)/1.35 for k in range(200) if a<=(k+0.75)/1.35<b]
# desert wind under the dry scenes, rain under the rain
m.wind_bed([(0,.5),(L(8)-.3,.5),(L(8),0),(Lw(9,8),0),(Lw(9,8)+.5,.25),(L(12),.25),(L(12)+.3,0),(L(15),0),(L(15)+.3,.3),(D,.3)])
m.rain_bed([(0,0),(Lw(3,5)-.1,0),(Lw(3,5),1),(L(4),1),(L(4)+.2,0),(L(8)-.1,0),(L(8),1),(Lw(9,8),1),(Lw(9,8)+.3,0),(D,0)])
for i,t in enumerate(hits(0,Lw(0,12))+hits(Lw(5,6),L(6))): S('chop' if i%2 else 'impactsoft-heavy-001',t,g=.45)
for t in [Lw(0,14),Lw(7,9),Lw(9,5),Lw(10,6)]: m.whoosh(t-0.15,d=.5,g=.3*FX); ev.append((t,'whoosh'))
for t in [L(2),L(4),L(5),L(8),Lw(9,8),L(11),L(12),L(15),LOOP]: m.whoosh(t-0.35,d=.9,g=.26*FX); ev.append((t,'whoosh'))
m.crowd(L(1)-0.1,L(2)+0.2,g=.16); ev.append((L(1),'laugh'))
S('impactmetal-medium-002',Lw(3,1),g=.55); S('impactplank-medium-001',Lw(3,1)+.03,g=.4)
m.splash(Lw(3,9),g=.5*FX); ev.append((Lw(3,9),'splash'))
S('impactglass-light-001',L(4)+0.6,pitch=.7,g=.2)
for k in range(3): S('impactplate-light-00%d'%k,Lw(6,3)+k*0.12,pitch=.6,g=.25)
S('impactsoft-medium-001',Lw(6,5)+0.1,g=.6); m.splash(Lw(6,5)+0.12,g=.25*FX)
for k in range(7): m.step(L(7)+0.15+k*0.38,surface='concrete',g=.16*FX)
m.crowd(Lw(7,8),L(8)+0.1,g=.12); ev.append((Lw(7,8),'laugh'))
m.thunder(L(8)+0.1,g=.5*FX); ev.append((L(8),'thunder'))
m.splash(Lw(8,6),g=.6*FX); ev.append((Lw(8,6),'splash')); m.splash(Lw(8,9),g=.5*FX); ev.append((Lw(8,9),'splash'))
for k in range(3): m.splash(L(9)+0.3+k*0.5,g=.35*FX); ev.append((L(9)+0.3+k*0.5,'drip'))
m.crowd(Lw(9,8)+0.3,L(10),g=.08); ev.append((Lw(9,8),'murmur'))
for k in range(5): S('impactplate-light-00%d'%(k%4),L(10)+0.4+k*0.35,pitch=1.6,g=.22)
m.crowd(Lw(10,6),L(11),g=.12)
for k in range(5): m.splash(L(12)+0.4+k*0.45,g=.18*FX); ev.append((L(12)+0.4+k*0.45,'drop'))
for k in range(6): m.tick(L(13)+0.3+k*0.25,g=.08*FX); ev.append((L(13)+0.3+k*0.25,'scuttle'))
S('drawknife1',Lw(13,6),g=.35)
m.splash(Lw(13,11),g=.5*FX); ev.append((Lw(13,11),'flow'))
S('impactglass-light-002',Lw(14,4),pitch=1.3,g=.3)
m.whoosh(Lw(14,11)-0.2,d=1.0,g=.3*FX); ev.append((Lw(14,11),'grow'))
S('impactbell-heavy-001',Lw(15,7),pitch=1.1,g=.25)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{P}/sound/mix_raw.wav','-af','loudnorm=I=-14:TP=-1:LRA=7','-ar','48000',f'{P}/sound/mix.wav'],check=True)
print('events',len(ev),'per min',round(len(ev)/D*60,1))

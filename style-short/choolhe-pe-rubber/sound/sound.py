# Choolhe Pe Rubber mix: the cloned voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
import json,sys,subprocess
sys.path.insert(0,'/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P='/home/claude/ss/style-short/choolhe-pe-rubber'
W=json.load(open(f'{P}/src/films/rubber/words.json'))
D=W[-1]['e']+0.45+0.05
BED=float(sys.argv[1]) if len(sys.argv)>1 else 1.6
m=Mix(D,seed=19)
m.voice(f'{P}/public/rubber/voice.wav',at=0,gain_db=0)
m.music('hopeful',bpm=96,gain=BED)
ev=[]
FX=2.0
def S(name,t,g=.5,**k): m.sfx(name,t,g=g*FX,**k); ev.append((round(t,2),name))
def WH(t,d=.9,g=.26): m.whoosh(t-0.3,d=d,g=g*FX); ev.append((round(t,2),'whoosh'))
def POP(t,g=.22): m.splash(t,g=g*FX); ev.append((round(t,2),'pop'))
def SIZ(t,d=.6,g=.25): m.nb(t,2500,9000,d,.01,d*.7,g*FX); ev.append((round(t,2),'sizzle'))
N=[18,3,17,10,14,18,12,15,18,10,18,18,14,14,16];LS=[sum(N[:i]) for i in range(len(N))]
Lw=lambda i,k=0:W[LS[i]+k]['s'];L=lambda i:Lw(i)
LOOP=D-0.05-0.9
# hook: the pot bubbles, the spoon clinks on the rim, the cuts whoosh
POP(0.3,g=.2); S('impactmetal-light-001',0.9,g=.22,pitch=1.4)
WH(Lw(0,6),d=.5,g=.25); WH(Lw(0,11),d=.5,g=.32)
m.crowd(L(1)-0.1,L(2)+0.25,g=.17); ev.append((L(1),'laugh'))
# summer: the goods melt and drip, the smell
m.drone([(0,0),(Lw(2,5),0),(Lw(2,5)+.3,.4),(L(3)-.2,.4),(L(3),0),(D,0)])
POP(Lw(2,9),g=.22)
S('impactsoft-medium-001',Lw(2,14),g=.3)
# winter: wind, the knock, the crack
m.wind_bed([(0,0),(L(3)-.3,0),(L(3),.8),(L(4)-.1,.8),(L(4)+.2,0),(D,0)])
WH(L(3)); S('impactwood-medium-002',Lw(3,5),g=.3)
S('impactglass-heavy-001',Lw(3,7),g=.5,pitch=0.8)
# he goes on: the spoon, then steps down the street
for k in range(5): m.step(Lw(4,5)+0.1+k*0.38,surface='concrete',g=.16*FX)
ev.append((Lw(4,5),'steps'))
m.crowd(Lw(5,15)-0.05,L(6)+0.25,g=.17); ev.append((Lw(5,15),'laugh'))
# mailbags: plonk on the rack, the sun's swell, they sag and drip, the postmaster slams
S('dropleather',Lw(6,3),g=.4)
m.drone([(0,0),(Lw(6,5),0),(Lw(6,5)+.2,.7),(Lw(6,8),.7),(Lw(6,8)+.3,0),(D,0)])
POP(Lw(6,10),g=.24)
# jail: the latch, the door; the books
WH(L(7)); S('metallatch',L(7)+0.35,g=.45); 
S('bookplace1',Lw(7,12),g=.4)
# the night: the clock, the slip, the landing, the sizzle
WH(L(8)); 
for k in range(4): m.tick(L(8)+0.1+k*0.6,g=.05*FX)
ev.append((L(8),'clock'))
S('impactsoft-heavy-001',Lw(8,13)+0.35,g=.45); SIZ(Lw(8,13)+0.38,d=1.2,g=.3)
S('impactbell-heavy-001',L(9)+0.1,pitch=1.8,g=.22)
S('impactsoft-medium-001',Lw(9,8)+0.05,g=.35)
# the diagram: threads pop in, heat, they slide; sulfur dots pop, knots tick, the charpai creaks
WH(L(10),d=1.1)
SIZ(Lw(10,10),d=1.0,g=.18)
POP(L(11),g=.18)
for k in range(5): m.tick(Lw(11,8)+k*0.22,g=.06*FX)
ev.append((Lw(11,8),'knots'))
S('creak2',Lw(11,15),g=.3)
S('impactsoft-medium-002',Lw(12,3)+0.1,g=.4)
S('impactglass-light-001',Lw(12,10)+0.1,pitch=1.6,g=.3)
# today: traffic
WH(L(13)); m.engine_pass(L(13)+0.1,d=1.6,g=.2*FX); ev.append((L(13),'engine'))
m.step(Lw(13,6),surface='concrete',g=.2*FX); m.step(Lw(13,7)+0.1,surface='concrete',g=.2*FX); ev.append((Lw(13,6),'step'))
m.street_bed([(0,0),(Lw(13,9)-.2,0),(Lw(13,9),.7),(L(14),.7),(L(14)+.2,0),(Lw(14,7),0),(Lw(14,7)+.3,.7),(LOOP,.7),(LOOP+.3,0),(D,0)])
m.engine_pass(Lw(13,9)+0.2,d=2.0,g=.2*FX)
# punch: the empty chair, then the road
WH(L(14),d=1.0,g=.2); m.drone([(0,0),(L(14),0),(L(14)+.3,.5),(Lw(14,7),.5),(Lw(14,7)+.3,0),(D,0)])
WH(Lw(14,7),d=.8); m.engine_pass(Lw(14,8),d=2.2,g=.2*FX); ev.append((Lw(14,8),'engine'))
WH(LOOP,d=.8)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{P}/sound/mix_raw.wav','-af','loudnorm=I=-14:TP=-1:LRA=7','-ar','48000',f'{P}/sound/mix.wav'],check=True)
print('events',len(ev),'per min',round(len(ev)/D*60,1))

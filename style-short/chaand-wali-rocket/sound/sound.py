# Chaand Wali Rocket mix: the cloned voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
import json,sys,subprocess
sys.path.insert(0,'/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P='/home/claude/work/hd/style-short/chaand-wali-rocket'
W=json.load(open(f'{P}/src/films/rocket/words.json'))
D=W[-1]['e']+1.0+0.05
BED=float(sys.argv[1]) if len(sys.argv)>1 else 1.6
m=Mix(D,seed=26)
m.voice(f'{P}/public/rocket/voice.wav',at=0,gain_db=0)
m.music('hopeful',bpm=96,gain=BED)
ev=[]
FX=2.0
def S(name,t,g=.5,**k): m.sfx(name,t,g=g*FX,**k); ev.append((round(t,2),name))
def WH(t,d=.9,g=.26): m.whoosh(t-0.3,d=d,g=g*FX); ev.append((round(t,2),'whoosh'))
def POP(t,g=.22): m.splash(t,g=g*FX); ev.append((round(t,2),'pop'))
def ROAR(t,d=1.5,g=.3): m.nb(t,60,900,d,.08,d*.6,g*FX); m.nb(t,1500,6000,d*.8,.05,d*.5,g*.35*FX); ev.append((round(t,2),'roar'))
def HISS(t,d=.8,g=.2): m.nb(t,2500,9000,d,.02,d*.6,g*FX); ev.append((round(t,2),'hiss'))
def RING(t): 
    for k in range(4): S('impactbell-heavy-002',t+k*0.09,g=.12,pitch=2.6)
def WHISTLE(t): m.nb(t,2600,3300,.35,.01,.1,.25*FX); m.nb(t+.45,2600,3300,.5,.01,.15,.25*FX); ev.append((round(t,2),'whistle'))
N=[20,3,12,13,14,15,13,14,13,14,14,14,13,17,14,13];LS=[sum(N[:i]) for i in range(len(N))]
Lw=lambda i,k=0:W[LS[i]+k]['s'];L=lambda i:Lw(i)
LOOP=D-0.05-0.9
FLY0=L(5)+0.25; FLY1=Lw(5,14)+0.1
# the snowy farm: wind, the torch, the motor lights, the cuts whoosh
m.wind_bed([(0,0),(0.1,.6),(L(2),.6),(L(2)+.3,0),(L(5)-.2,0),(L(5),.6),(L(6),.6),(L(6)+.3,0),(LOOP,0),(LOOP+.3,.6),(D,.6)])
HISS(Lw(0,10),d=1.2,g=.25); ROAR(Lw(0,10)+0.1,d=1.4,g=.22)
WH(Lw(0,14),d=.5,g=.32)
m.crowd(L(1)-0.1,L(2)+0.25,g=.17); ev.append((L(1),'laugh'))
# space: the rocket's hiss, the puffs on the air, the question
WH(L(2),d=1.0); ROAR(L(2)+0.2,d=3.0,g=.12)

m.drone([(0,0),(L(3),0),(L(3)+.3,.5),(L(4)-.2,.5),(L(4),0),(D,0)])
S('impactbell-heavy-001',Lw(3,10),g=.2,pitch=2.0)
# the newsroom: typing, the page lands
WH(L(4))
for k in range(9): m.tick(L(4)+0.05+k*0.13,g=.07*FX,pan=-.2)
ev.append((L(4),'typing'))
S('dropleather',Lw(4,5),g=.35)
# 1926: up it goes, two and a half seconds, into the cabbages
WH(L(5)); ROAR(FLY0,d=FLY1-FLY0+0.2,g=.3)
S('impactsoft-heavy-001',FLY1,g=.5); S('impactplank-medium-002',FLY1+0.05,g=.35); POP(FLY1+0.1,g=.25)
# 1929: the big roar, the phone rings, the whistle, boots
WH(L(6)); ROAR(Lw(6,2),d=2.4,g=.4); m.thunder(Lw(6,4),g=.35); ev.append((Lw(6,4),'boom'))
RING(Lw(6,7)); WHISTLE(Lw(6,10))
for k in range(3): m.step(Lw(6,10)+0.1+k*0.3,surface='grass',g=.2*FX)
ev.append((Lw(6,10),'steps'))
# the headline, the laughs
S('dropleather',L(7),g=.35); m.crowd(Lw(7,7)-0.05,L(8)+0.2,g=.18); ev.append((Lw(7,7),'laugh'))
# the ban: three knocks; the desert: wind, steps
for k in range(3): S('impactplank-medium-001',Lw(8,3)+k*0.45,g=.35)
WH(Lw(8,8)); m.air_bed([(0,0),(Lw(8,8),0),(Lw(8,8)+.3,.6),(L(10)-.2,.6),(L(10),0),(D,0)])
for k in range(4): m.step(Lw(8,8)+0.2+k*0.36,surface='concrete',g=.16*FX)
ev.append((Lw(8,8),'steps'))
for k in range(4): S('impactmetal-light-001',L(9)+0.2+k*0.45,g=.22,pitch=1.2)
WH(Lw(9,6),d=1.0,g=.2); m.drone([(0,0),(Lw(9,6),0),(Lw(9,6)+.3,.6),(L(10)-.2,.6),(L(10),0),(D,0)])
# 1969: ignition, the ground shakes, it climbs; then space
WH(L(10)); m.thunder(Lw(10,4),g=.5); ROAR(Lw(10,4),d=4.5,g=.45); ev.append((Lw(10,4),'boom'))
# the apology
WH(L(11))
for k in range(8): m.tick(L(11)+0.1+k*0.14,g=.07*FX,pan=-.2)
ev.append((L(11),'typing'))
S('dropleather',Lw(11,8),g=.35)
# the balloon: blown up, let go
WH(L(12),d=1.0); m.nb(L(12)+0.3,300,2000,1.4,.3,.4,.12*FX); ev.append((L(12)+0.3,'inflate'))
m.nb(Lw(12,4),500,3500,2.0,.02,1.0,.28*FX); ev.append((Lw(12,4),'pfft'))

# the rocket: fire, gas, it goes up
POP(Lw(13,7)); HISS(Lw(13,2),d=4.0,g=.18); ROAR(Lw(13,2),d=4.0,g=.15)
WH(Lw(13,13),d=1.0,g=.24)
# space again
WH(L(14),d=1.0); ROAR(L(14)+0.2,d=3.5,g=.12); 
# punch: the old page, the rooftop, the rocket far away
WH(L(15),d=1.0,g=.2); S('dropleather',L(15)+0.2,g=.25)
WH(Lw(15,6),d=.9); S('impactbell-heavy-001',Lw(15,9),g=.18,pitch=2.0)
m.street_bed([(0,0),(Lw(15,6),0),(Lw(15,6)+.3,.5),(LOOP,.5),(LOOP+.3,0),(D,0)])
WH(LOOP,d=.8)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{P}/sound/mix_raw.wav','-af','loudnorm=I=-14:TP=-1:LRA=7','-ar','48000',f'{P}/sound/mix.wav'],check=True)
ts=sorted(t for t,_ in ev);grp=[]
for t in ts:
    if not grp or t-grp[-1]>0.45: grp.append(t)
print('effect moments',len(grp),'per min',round(len(grp)/D*60,1),'(raw layers',len(ev),')')

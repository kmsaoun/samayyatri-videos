# Barf Ka Jahaaz mix: the cloned voice, our own synth bed (audio_kit), effects on the story's actions; -14 LUFS, -1 dBTP.
import json,sys,subprocess
sys.path.insert(0,'/home/claude/samayyatri-videos/pipeline/scripts')
from audio_kit import Mix
P='/home/claude/ssbranch/style-short/barf-ka-jahaaz'
W=json.load(open(f'{P}/src/films/ice/words.json'))
D=W[-1]['e']+1.0+0.05
BED=float(sys.argv[1]) if len(sys.argv)>1 else 1.6
m=Mix(D,seed=1806)
m.voice(f'{P}/public/ice/voice.wav',at=0,gain_db=0)
m.music('hopeful',bpm=96,gain=BED)
ev=[]
FX=2.0
def S(name,t,g=.5,**k): m.sfx(name,t,g=g*FX,**k); ev.append((round(t,2),name))
def WH(t,d=.9,g=.26): m.whoosh(t-0.3,d=d,g=g*FX); ev.append((round(t,2),'whoosh'))
def POP(t,g=.22): m.splash(t,g=g*FX); ev.append((round(t,2),'pop'))
def CLINK(t,g=.25,p=1.0): S('impactglass-light-00%d'%(int(t*10)%5),t,g=g,pitch=p)
def THUD(t,g=.4): S('impactsoft-heavy-001',t,g=g); S('impactglass-medium-002',t+0.02,g=g*.5,pitch=.8)
def CREAK(t,g=.25): S('creak%d'%(1+int(t*3)%3),t,g=g)
def SCRATCH(t,d=1.2,g=.08):
    k=0
    while k*0.18<d: m.nb(t+k*0.18,3000,9000,.12,.01,.08,g*FX); k+=1
    ev.append((round(t,2),'quill'))
def WAVES(a,b,g=.25):
    t=a
    while t<b: m.nb(t,150,1200,1.6,.6,.8,g*FX*.5); t+=1.3
    ev.append((round(a,2),'waves'))
N=[17,3,15,14,14,11,13,18,14,9,13,9,16,16,14,16];LS=[sum(N[:i]) for i in range(len(N))]
Lw=lambda i,k=0:W[LS[i]+k]['s'];L=lambda i:Lw(i)
LOOP=D-0.05-0.9
# the winter wharf: wind, the ship creaks, the derrick drops a block into the hold
m.wind_bed([(0,0),(0.1,.5),(L(2),.5),(L(2)+.3,.6),(L(3)-.2,.6),(L(3),0),(L(6),0),(L(6)+.3,.5),(Lw(6,5),.5),(Lw(6,5)+.3,0),(L(7),0),(L(7)+.3,.6),(L(9),0),(L(15),0),(L(15)+.3,.5),(Lw(15,6),.5),(Lw(15,6)+.3,0),(LOOP,0),(LOOP+.3,.5),(D,.5)])
CREAK(0.4); WH(Lw(0,5),d=.6,g=.3)
THUD(Lw(0,9)-0.05)
WH(Lw(0,11),d=.5,g=.32)
m.crowd(L(1)-0.1,L(2)+0.25,g=.17); ev.append((L(1),'laugh'))
# the lake: an ice pick chops on the far man's swing
WH(L(2),d=1.0)
S('chop',L(2)+0.5,g=.2) # round 1: 50 effect moments a minute (target 25-30): fewer repeats
# the newsroom: the quill, the page lands, his laugh
WH(L(3)); SCRATCH(L(3)+0.1,d=1.3); S('dropleather',Lw(3,4),g=.35); m.crowd(Lw(3,9),L(4)+0.1,g=.08)
# the hot island: waves, the brig bumps the quay, drips as the ice melts, a sigh
WH(L(4)); m.air_bed([(0,0),(L(4),0),(L(4)+.3,.5),(L(6)-.2,.5),(L(6),0),(D,0)]); WAVES(L(4),L(6),g=.22)
S('impactwood-heavy-001',L(4)+0.4,g=.3)
POP(L(5)+0.3,g=.18)
m.sigh(Lw(5,6),g=.35); ev.append((Lw(5,6),'sigh'))
# paagal: the wharf laughs; jail: the bars clang, the latch
WH(L(6)); m.crowd(L(6)-0.05,Lw(6,5)+0.2,g=.18); ev.append((L(6),'laugh'))
WH(Lw(6,5)); S('impactmetal-heavy-002',Lw(6,10),g=.4,pitch=.9); S('metallatch',Lw(6,10)+0.35,g=.35)
for k in range(2): m.step(Lw(6,5)+0.3+k*0.4,surface='concrete',g=.16*FX)
# winter after winter: his pick, then sawdust poured
WH(L(7))
S('chop',L(7)+0.35,g=.24)
WH(Lw(7,10),d=1.0,g=.2); m.nb(Lw(7,10)+0.4,200,1800,2.4,.3,.8,.12*FX); ev.append((Lw(7,10)+0.4,'pour'))
# 27 years on: the derrick again, the block lands
WH(L(8)); THUD(Lw(8,8),g=.3)
# the sea: waves, the ship's creak, the sun's heat, the labels
WH(Lw(8,9),d=1.0); WAVES(Lw(8,9),L(10),g=.3); CREAK(Lw(9,3),g=.2)
POP(Lw(8,13),g=.25)
m.drone([(0,0),(Lw(9,3),0),(Lw(9,4)+.3,.6),(L(10)-.2,.6),(L(10),0),(D,0)])
# Calcutta: the crowd jokes; the hatch creaks open on shining ice; gasps
WH(L(10)); m.street_bed([(0,0),(L(10),0),(L(10)+.3,.5),(L(12)-.2,.5),(L(12),0),(Lw(15,6),0),(Lw(15,6)+.3,.5),(LOOP,.5),(LOOP+.3,0),(D,0)])
m.crowd(Lw(10,6),L(11)+0.1,g=.14); ev.append((Lw(10,6),'laugh'))
CREAK(Lw(11,2),g=.35); S('impactwood-medium-001',Lw(11,4),g=.3)
for k in range(4): S('impactbell-heavy-002',Lw(11,4)+0.08+k*0.1,g=.1,pitch=2.8)
ev.append((Lw(11,4),'shine'))
m.sigh(Lw(11,5)+0.1,g=.3)
# the board: blocks click into place, the sawdust pours, the heat hisses and stops
WH(L(12),d=1.0)
a,b=Lw(12,2),Lw(12,14)
for k in (0,2): CLINK(a+(b-a)*(k*7+2)/21,g=.22,p=1.0+0.1*k)
m.nb(Lw(13,4),200,1800,1.6,.2,.6,.14*FX); ev.append((Lw(13,4),'pour'))
m.nb(Lw(13,9),2500,8000,1.2,.1,.5,.06*FX) # the heat's hiss, soft, not counted
S('impactpunch-medium-001',Lw(13,13),g=.3); POP(Lw(13,13),g=.2)
# punch: the wharf laughs once more; the sharbat's ice clinks
WH(L(15),d=.9,g=.22); m.crowd(L(15)-0.05,Lw(15,6)+0.15,g=.16)
WH(Lw(15,6),d=.9)
CLINK(Lw(15,11),g=.3,p=1.2); CLINK(Lw(15,11)+0.18,g=.22,p=1.4)
WH(LOOP,d=.8)
m.write(f'{P}/sound/mix_raw.wav')
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{P}/sound/mix_raw.wav','-af','loudnorm=I=-14:TP=-1:LRA=7','-ar','48000',f'{P}/sound/mix.wav'],check=True)
ts=sorted(t for t,_ in ev);grp=[]
for t in ts:
    if not grp or t-grp[-1]>0.45: grp.append(t)
print('effect moments',len(grp),'per min',round(len(grp)/D*60,1),'(raw layers',len(ev),')')

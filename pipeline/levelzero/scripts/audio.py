# usage: python3 audio.py <episode_dir>  -> mix.wav  (needs vo/*.wav, timeline.json, audio.json)
# audio.json: {"music":[{"from":"s1","to":"s5","mood":"sad"|"tense"|"hope"|"action"}],
#   "sfx":[{"kind":K,"shot":"s2","at":1.2} | {"kind":K,"line":"v1","frac":0.72,"off":0.4}],
#   "rain":["s4a",...],"murmur":["s1",...],"pulse":["s7"],"heartbeat":["s8"],"typing":[{"line":"a1","frac":1,"pitch":1400}],
#   "beeps":[{"shot":"s1","every":0.9,"g":0.07}],
#   "footsteps":[{"shot":"s3","skip":[a,b]}],"laughs":[{"shot":"s2","n":8}],"end_hit":true}
# kinds: ting (flash chime+boom), horn (truck, 1.3 s), peep (small car horn), thud, clang, whoosh, boom, hum (1.1 s phone buzz), alarm, punch, swoosh, glass, door, crowd_gasp
import sys,os,json,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,lfilter
os.chdir(sys.argv[1]);sr=48000
tl=json.load(open('timeline.json'));SH={s['name']:s for s in tl['shots']};L=tl['lines'];T=tl['total']
A=json.load(open('audio.json'));n=int(sr*(T+0.5));rng=np.random.default_rng(3)
z=lambda:np.zeros(n)
def put(buf,t0,sig,g=1.0):
    i=int(t0*sr);j=min(n,i+len(sig))
    if 0<=i<n and j>i:buf[i:j]+=g*sig[:j-i]
def env(Ln,a=.01,r=.3):t=np.arange(Ln)/sr;return np.minimum(1,t/a)*np.exp(-t/r)
def tone(f,d,a=.005,r=.5,h=(1,.5,.25)):
    Ln=int(d*sr);t=np.arange(Ln)/sr;return sum(hh*np.sin(2*np.pi*f*(k+1)*t) for k,hh in enumerate(h))*env(Ln,a,r)
def lp(x,fc):b,a=butter(2,fc/(sr/2));return lfilter(b,a,x)
def hp(x,fc):b,a=butter(2,fc/(sr/2),'high');return lfilter(b,a,x)
def noise(d):return rng.standard_normal(int(d*sr))
midi=lambda m:440*2**((m-69)/12)
mus=z();sfx=z();amb=z()
PROG={'sad':[[50,57,62,65],[46,53,58,62],[41,48,53,57],[48,55,60,64]],'hope':[[48,55,60,64],[43,50,55,59],[45,52,57,60],[41,48,53,57]]}
for seg in A.get('music',[]):
    t0,t1=SH[seg['from']]['s'],SH[seg['to']]['e'];mood=seg['mood']
    if mood in PROG:
        ch_=PROG[mood];t=t0;i=0;beat=.42 if mood=='sad' else .32
        while t<t1-.3:
            ch=ch_[(i//8)%4];put(mus,t,tone(midi(ch[[0,1,2,3,2,1,2,3][i%8]]+12),2.2,r=.9,h=(1,.35,.12)),.10)
            if i%8==0:put(mus,t,tone(midi(ch[0]),3.5,r=1.8,h=(1,.3)),.10)
            t+=beat;i+=1
    else:
        Ln=int((t1-t0)*sr);tt=np.arange(Ln)/sr
        d=(np.sin(2*np.pi*36.7*tt)+.5*np.sin(2*np.pi*55*tt)+.3*np.sin(2*np.pi*73.4*tt))*.09
        if mood=='action':
            k=0.0
            while k<t1-t0:put(mus,t0+k,lp(noise(.15),180)*env(int(.15*sr),.002,.06)*3,.3);put(mus,t0+k+.25,hp(noise(.08),3000)*env(int(.08*sr),.001,.03),.08);k+=.5
        put(mus,t0,d*np.minimum(1,tt/1.5)*np.minimum(1,(t1-t0-tt)/.8))
for nm in A.get('pulse',[]):
    t=SH[nm]['s']
    while t<SH[nm]['e']:put(mus,t,lp(noise(.12),200)*env(int(.12*sr),.002,.05)*3,.25);t+=.5
for nm in A.get('heartbeat',[]):
    t=SH[nm]['s']+.2
    while t<SH[nm]['e']:
        for o,g in((0,.5),(.22,.35)):put(sfx,t+o,tone(48,.25,a=.003,r=.07,h=(1,.3)),g)
        t+=.9
for nm in A.get('murmur',[]):
    s0,s1=SH[nm]['s'],SH[nm]['e'];x=lp(hp(noise(s1-s0),300),1200)*.05;put(amb,s0,x*np.minimum(1,np.arange(len(x))/sr/.2))
for nm in A.get('rain',[]):
    s0,s1=SH[nm]['s'],SH[nm]['e'];put(amb,s0,lp(hp(noise(s1-s0),500),5000)*.045)
for f in A.get('laughs',[]):
    s0,s1=SH[f['shot']]['s'],SH[f['shot']]['e']
    for k in range(f['n']):
        t0=s0+.2+k*(s1-s0-.4)/f['n']+rng.random()*.15;Lh=int(.18*sr);tt=np.arange(Lh)/sr;fr=300+rng.random()*200
        put(sfx,t0,lp(np.sin(2*np.pi*fr*tt+3*np.sin(2*np.pi*7*tt))*env(Lh,.01,.06)+.3*rng.standard_normal(Lh)*env(Lh,.01,.05),2500),.10)
for f in A.get('beeps',[]):   # hospital monitor beep (Part 8+): {"shot":"s1","every":0.9}
    s0,s1=SH[f['shot']]['s'],SH[f['shot']]['e'];t=s0+f.get('at',.1)
    while t<s1-.1:put(sfx,t,tone(1046,.14,a=.002,r=.06,h=(1,.2)),f.get('g',.07));t+=f.get('every',.9)
for f in A.get('footsteps',[]):
    s0,s1=SH[f['shot']]['s'],SH[f['shot']]['e'];sk=f.get('skip',[-1,-1]);t=s0+.1
    while t<s1:
        if not(sk[0]<t-s0<sk[1]):put(sfx,t,lp(noise(.06),900)*env(int(.06*sr),.001,.02),.35)
        t+=.45
for f in A.get('typing',[]):
    a=L[f['line']];e=a['s']+(a['e']-a['s'])*f.get('frac',1);c=int((e-a['s'])*5)
    for k in range(c):put(sfx,a['s']+k*(e-a['s'])/max(1,c),tone(f.get('pitch',1400),.05,a=.001,r=.015,h=(1,)),.06)
def when(f):
    if 'line' in f:a=L[f['line']];return a['s']+(a['e']-a['s'])*f.get('frac',0)+f.get('off',0)
    return SH[f['shot']]['s']+f.get('at',0)
wl=int(.5*sr)
for f in A.get('sfx',[]):
    t=when(f);k=f['kind']
    if k=='ting':put(sfx,t,tone(1318,1.8,r=.6),.30);put(sfx,t+.06,tone(1760,1.6,r=.5),.18);put(sfx,t,tone(45,1.2,a=.003,r=.4),.45);put(sfx,t-.4,lp(noise(.5)*np.sin(np.linspace(0,np.pi,wl)),3000),.12)
    elif k=='thud':put(sfx,t,tone(70,.5,a=.002,r=.12,h=(1,.5)),.6)
    elif k=='clang':put(sfx,t,tone(420,.6,a=.001,r=.18,h=(1,0,.4,0,.2)),.18)
    elif k=='whoosh':put(sfx,t,lp(noise(.5)*np.sin(np.linspace(0,np.pi,wl)),2000),.15)
    elif k=='boom':put(sfx,t,tone(50,1.0,a=.003,r=.3),.4)
    elif k=='hum':tt=np.arange(int(1.1*sr))/sr;put(sfx,t,np.sin(2*np.pi*110*tt)*(np.sin(2*np.pi*13*tt)>0)*.15)
    elif k=='alarm':put(sfx,t,tone(880,.25,a=.002,r=.1,h=(1,0,.3)),.2);put(sfx,t+.3,tone(880,.25,a=.002,r=.1,h=(1,0,.3)),.2)
    elif k=='punch':put(sfx,t,lp(noise(.12),1500)*env(int(.12*sr),.001,.03),.5);put(sfx,t,tone(80,.25,a=.001,r=.06),.5)
    elif k=='swoosh':put(sfx,t,hp(noise(.25)*np.sin(np.linspace(0,np.pi,int(.25*sr))),1500),.15)
    elif k=='glass':[put(sfx,t+i*.03,tone(2000+rng.random()*3000,.4,a=.001,r=.1,h=(1,)),.06) for i in range(8)]
    elif k=='door':put(sfx,t,lp(noise(.3),600)*env(int(.3*sr),.01,.1),.3);put(sfx,t+.25,tone(90,.3,a=.002,r=.08),.4)
    elif k=='horn':tt=np.arange(int(1.3*sr))/sr;hw=(np.sign(np.sin(2*np.pi*233*tt))+np.sign(np.sin(2*np.pi*294*tt)))*np.minimum(1,tt/.03)*np.minimum(1,(1.3-tt)/.15);put(sfx,t,lp(hw,2500),.10)
    elif k=='peep':tt=np.arange(int(.35*sr))/sr;put(sfx,t,lp(np.sign(np.sin(2*np.pi*520*tt))*np.minimum(1,(.35-tt)/.05),3000),.04)
    elif k=='crowd_gasp':put(sfx,t,lp(hp(noise(.8),400),2500)*np.sin(np.linspace(0,np.pi,int(.8*sr))),.12)
if A.get('end_hit') and 'end' in SH:
    e=SH['end']['s'];put(mus,e,tone(36.7,3.0,a=.005,r=1.2,h=(1,.6,.3,.2)),.55);put(mus,e,tone(midi(74),3,r=1.5,h=(1,.4)),.10);put(mus,e,tone(midi(77),3,r=1.5,h=(1,.4)),.08)
put(sfx,0.05,tone(1318,1.2,r=.4),.18)   # cover-frame chime
VO_RMS,DUCK,BED,SFX=.32,.6,1.0,.8   # Part 3+: louder voice (Khaled, 3 Dec). Older parts used peak-norm, duck .55, bed 1.0
vo=z()
for k,v in L.items():
    w,s0=sf.read(f'vo/{k}.wav');w=w if w.ndim==1 else w.mean(1)
    if s0!=sr:w=resample_poly(w,sr,s0)
    w=w/(np.max(np.abs(w))+1e-9)*.9;sp=tl['spk'][k]
    if sp=='A':d=int(.012*sr);w2=w.copy();w2[d:]+=.5*w[:-d];e=int(.11*sr);w2[e:]+=.25*w2[:-e];w=w2/np.max(np.abs(w2))*.9
    if sp in('N','D'):e=int(.07*sr);w2=w.copy();w2[e:]+=.12*w[:-e];w=w2/np.max(np.abs(w2))*.9
    w=w*(VO_RMS/(np.sqrt(np.mean(w[np.abs(w)>.02]**2))+1e-9));w=np.tanh(1.6*w)/np.tanh(1.6)   # even loudness per line + gentle compression
    put(vo,v['s'],w)
duck=1-DUCK*np.clip(lp(np.abs(vo),5)/.12,0,1)
bed=BED*(mus*duck+amb*duck)+SFX*sfx
def _db(x,m):return 10*np.log10(np.mean(x[m]**2)+1e-12)
_m=lp(np.abs(vo),5)>.05;print('voice over background: %+.1f dB (aim +13..+17)'%(_db(vo,_m)-_db(bed,_m)))
mix=vo+bed;mix=mix/np.max(np.abs(mix))*.89
sf.write('mix.wav',np.stack([mix,mix],1),sr);print('mix.wav',round(len(mix)/sr,1),'s')

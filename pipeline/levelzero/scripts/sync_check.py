# usage: python3 sync_check.py <episode_dir>   (after render.py + audio.py; finalize.sh optional)
# Voice <-> picture check, frame by frame:
#  * every line fits inside ONE shot (voice never spills onto the next picture), no two lines overlap
#  * line window length == its vo/KEY.wav length (the episode really used the real durations)
#  * where the voice actually sits in mix.wav (cross-correlation) == where the picture expects it, within 1 frame
#  * all frames exist; final.mp4 length matches the timeline
#  * warns on dead air (> 2.0 s without voice outside the cover / end card)
# Then writes sync_1.jpg, sync_2.jpg ...: per line 4 frames (start, middle, last frame, 0.25 s after) with the line text.
# Open every sheet with Read: right character on screen, mouth moving only while they speak, the picture shows
# what the words say, caption matches. Exit code 1 if any FAIL.
import sys,os,json,subprocess,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from PIL import Image,ImageDraw,ImageFont
os.chdir(sys.argv[1]);FPS=24;fails=[];warns=[]
tl=json.load(open('timeline.json'));L=tl['lines'];SH=tl['shots'];T=tl['total']
rows=json.load(open('lines.json'));TXT={r[0]:r[3] for r in rows};SPK={r[0]:r[1] for r in rows}
keys=sorted(L,key=lambda k:L[k]['s'])
for i,k in enumerate(keys):
    s,e=L[k]['s'],L[k]['e']
    sh=[x for x in SH if x['s']-1e-6<=s<x['e']]
    if not sh or e>sh[0]['e']+1/FPS:fails.append(f"{k}: voice {s:.2f}-{e:.2f} spills past its shot {sh[0]['name'] if sh else '?'} (ends {sh[0]['e'] if sh else 0:.2f})")
    d=sf.info(f'vo/{k}.wav').duration
    if abs((e-s)-d)>0.05:fails.append(f"{k}: window {e-s:.2f}s but vo is {d:.2f}s (DUR not applied?)")
    if i+1<len(keys):
        n=keys[i+1];gap=L[n]['s']-e
        if gap<-1e-3:fails.append(f"{k} overlaps {n} by {-gap:.2f}s")
        elif gap>2.0:warns.append(f"dead air {gap:.1f}s between {k} and {n}")
# where is each voice really in the mix?
mix,sr=sf.read('mix.wav');mix=mix.mean(1) if mix.ndim>1 else mix
env=lambda x,r:np.sqrt(np.convolve(x**2,np.ones(r//100)/(r//100),'same'))[::r//100]   # 100 Hz envelope
M=env(mix,sr)
for k in keys:
    w,r=sf.read(f'vo/{k}.wav');w=w.mean(1) if w.ndim>1 else w
    V=env(w,r);s0=int(round(L[k]['s']*100));best,bo=-1,0
    for o in range(-50,51):
        a=s0+o
        if a<0 or a+len(V)>len(M):continue
        seg=M[a:a+len(V)];c=np.dot(seg-seg.mean(),V-V.mean())/(np.std(seg)*np.std(V)*len(V)+1e-9)
        if c>best:best,bo=c,o
    if abs(bo)/100>1/FPS+0.005:fails.append(f"{k}: voice found {bo*10:+d} ms off its picture timing (corr {best:.2f})")
    elif best<0.3:warns.append(f"{k}: voice hard to find in mix (corr {best:.2f}) - too quiet under music?")
nf=int(T*FPS);miss=[i for i in range(nf) if not os.path.exists(f'frames/{i:05d}.jpg')]
if miss:fails.append(f"{len(miss)} frames missing, first {miss[:5]}")
if os.path.exists('final.mp4'):
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','final.mp4'],capture_output=True,text=True).stdout or 0)
    if abs(d-T)>0.3:fails.append(f"final.mp4 is {d:.2f}s, timeline {T:.2f}s")
# sheets
W,H=180,320
try:F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
except Exception:F=ImageFont.load_default()
def fr(t):
    i=min(nf-1,max(0,int(round(t*FPS))));p=f'frames/{i:05d}.jpg'
    return Image.open(p).resize((W,H)) if os.path.exists(p) else Image.new('RGB',(W,H),'red')
per=5
for si in range(0,len(keys),per):
    ks=keys[si:si+per];img=Image.new('RGB',(W*4+300,H*len(ks)),'white');dr=ImageDraw.Draw(img)
    for j,k in enumerate(ks):
        s,e=L[k]['s'],L[k]['e']
        for c,t in enumerate([s+2/FPS,(s+e)/2,e-1/FPS,e+0.25]):img.paste(fr(t),(c*W,j*H))
        txt=f"{k} [{SPK[k]}] {s:.2f}-{e:.2f}\n\n"+TXT[k];lines=[];cur=''
        for wd in txt.replace('\n',' \n ').split(' '):
            if wd=='\n':lines.append(cur);cur='';continue
            if len(cur)+len(wd)>24:lines.append(cur);cur=wd
            else:cur=(cur+' '+wd).strip()
        lines.append(cur);dr.text((W*4+10,j*H+10),'\n'.join(lines),fill='black',font=F)
        dr.line([(0,j*H),(W*4+300,j*H)],fill='black',width=2)
    img.save(f'sync_{si//per+1}.jpg',quality=85)
print('SYNC', 'FAIL' if fails else 'OK', f'- {len(keys)} lines, {T:.1f}s, sheets: sync_1..{(len(keys)-1)//per+1}.jpg')
for f in fails:print('FAIL',f)
for w in warns:print('WARN',w)
sys.exit(1 if fails else 0)

# shorten silent runs > 0.4 s to 0.3 s; usage: tighten.py in.wav out.wav
import sys, numpy as np, soundfile as sf
a, sr = sf.read(sys.argv[1], dtype='float32'); a = a if a.ndim == 1 else a.mean(1)
hop = int(sr*0.01); n = len(a)//hop
rms = np.array([np.sqrt(np.mean(a[i*hop:(i+1)*hop]**2)+1e-12) for i in range(n)])
db = 20*np.log10(rms); thr = max(-45, np.percentile(db, 95)-38)
sil = db < thr
runs=[]; i=0
while i<n:
    if sil[i]:
        j=i
        while j<n and sil[j]: j+=1
        runs.append((i,j)); i=j
    else: i+=1
keep=[]; cur=0; removed=0; cnt=0
for i,j in runs:
    L=(j-i)*0.01
    if i==0 or j>=n: continue
    if L>0.4:
        c0=(i+15)*hop; c1=(j-15)*hop
        keep.append(a[cur:c0]); cur=c1; removed+=(c1-c0)/sr; cnt+=1
keep.append(a[cur:])
# trim lead/tail silence to 0.15 s
o=np.concatenate(keep)
idx=np.where(np.abs(o)>10**(thr/20)*3)[0]
s=max(0,idx[0]-int(0.12*sr)); e=min(len(o),idx[-1]+int(0.25*sr))
o=o[s:e]
sf.write(sys.argv[2], o, sr)
print('thr',round(thr,1),'gaps cut',cnt,'removed',round(removed,2),'len',round(len(o)/sr,2))

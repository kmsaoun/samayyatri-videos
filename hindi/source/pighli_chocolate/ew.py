import json,re,difflib,numpy as np,soundfile as sf
from faster_whisper import WhisperModel
a,sr=sf.read('en_clean.wav',dtype='float32'); a=a if a.ndim==1 else a.mean(1)
x=np.interp(np.arange(0,len(a),sr/16000),np.arange(len(a)),a).astype(np.float32)
M=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1)
seg,_=M.transcribe(x,language='en',word_timestamps=True,beam_size=5,condition_on_previous_text=False)
H=[(w.word.strip(),w.start,w.end) for s in seg for w in s.words]
norm=lambda w: re.sub(r"[^a-z0-9]","",w.lower())
lines=[l.strip() for l in open('en.txt') if l.strip()]
R=[];LN=[]
for li,l in enumerate(lines):
    for w in l.split(): R.append(w);LN.append(li)
rs=[norm(w) for w in R]; hs=[norm(w) for w,_,_ in H]
sm=difflib.SequenceMatcher(None,rs,hs,autojunk=False); T=[None]*len(R)
for tag,a0,a1,b0,b1 in sm.get_opcodes():
    if tag=='equal':
        for k in range(a1-a0): T[a0+k]=(H[b0+k][1],H[b0+k][2])
    elif tag=='replace':
        s0,e0=H[b0][1],H[b1-1][2];n=a1-a0
        for j in range(n): T[a0+j]=(s0+(e0-s0)*j/n,s0+(e0-s0)*(j+1)/n)
for i in range(len(T)):
    if T[i] is None:
        p=T[i-1][1] if i>0 else 0; q=next((T[j][0] for j in range(i+1,len(T)) if T[j]),len(a)/sr); T[i]=(p,min(q,p+0.3))
W=[{'w':w,'s':round(t[0],3),'e':round(t[1],3)} for w,t in zip(R,T)]
L=[{'s':min(x['s'] for x,l in zip(W,LN) if l==li),'e':max(x['e'] for x,l in zip(W,LN) if l==li)} for li in range(len(lines))]
json.dump({'words':W,'lines':L,'ln':LN},open('en_times.json','w'),indent=0)
print('matched',sum(t[2]-t[1] for t in sm.get_opcodes() if t[0]=='equal'),'of',len(R))
for i,l in enumerate(L): print(i+1,l['s'],l['e'],round(l['e']-l['s'],2))

# word times for the Roman captions: whisper (hi) on the final voice, aligned to the Devanagari script, 1:1 to Roman words
import json,re,difflib,sys,numpy as np,soundfile as sf
from faster_whisper import WhisperModel
L=json.load(open('lines.json'));src=sys.argv[1];out=sys.argv[2]
a,sr=sf.read(src,dtype='float32');a=a if a.ndim==1 else a.mean(1)
M=WhisperModel('small',device='cpu',compute_type='int8');O=json.load(open('offsets.json'))
class Wd:
    def __init__(s,w,a,b): s.word,s.start,s.end=w,a,b
H=[]
for i,(h,_) in enumerate(L):
    x,_s=sf.read(f'line{i}.wav',dtype='float32')
    x16=np.interp(np.arange(0,len(x),_s/16000),np.arange(len(x)),x).astype(np.float32)
    seg,_=M.transcribe(x16,language='hi',word_timestamps=True,beam_size=5,initial_prompt=h)
    H+=[Wd(w.word,w.start+O[i],w.end+O[i]) for s in seg for w in s.words]
dev=[];rom=[]
for h,r in L:
    dev+=re.findall(r'[ऀ-ॿ]+',h)
    for m in re.finditer(r"([\w']+)([^\w\s']*)",r): rom.append((m.group(1),m.group(2)))
nz=lambda s:re.sub(r'[^ऀ-ॿ]','',s)
hw=[nz(w.word) for w in H]
sm=difflib.SequenceMatcher(None,[nz(d) for d in dev],hw,autojunk=False)
T=[None]*len(dev)
for tag,a0,a1,b0,b1 in sm.get_opcodes():
    if tag=='equal':
        for k in range(a1-a0): T[a0+k]=(H[b0+k].start,H[b0+k].end)
    elif tag=='replace' and b1>b0:
        s0,e0=H[b0].start,H[b1-1].end;n=a1-a0;ln=[len(dev[j]) for j in range(a0,a1)];tot=sum(ln);c=s0
        for j,l in zip(range(a0,a1),ln):
            d=(e0-s0)*l/tot;T[j]=(c,c+d);c+=d
# fill gaps by interpolation on char length
i=0
while i<len(T):
    if T[i] is None:
        j=i
        while j<len(T) and T[j] is None: j+=1
        s0=T[i-1][1] if i>0 else 0.0; e0=T[j][0] if j<len(T) else len(a)/sr
        ln=[len(dev[k]) for k in range(i,j)];tot=sum(ln);c=s0
        for k,l in zip(range(i,j),ln): d=(e0-s0)*l/tot;T[k]=(c,c+d);c+=d
        i=j
    else: i+=1
matched=sum(1 for t in sm.get_opcodes() if t[0]=='equal' for _ in range(t[2]-t[1]))
W=[{'w':w,'s':round(t[0],3),'e':round(t[1],3),'p':p} for (w,p),t in zip(rom,T)]
json.dump(W,open(out,'w'),ensure_ascii=False,indent=0);print('words',len(W),'matched',matched,'end',W[-1]['e'])

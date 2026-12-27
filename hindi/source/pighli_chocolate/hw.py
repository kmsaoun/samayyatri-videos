# Hindi voice -> Roman caption word times: whisper (hi) words in Devanagari, crudely romanised, aligned to the Roman script
import json,re,difflib,numpy as np,soundfile as sf
from faster_whisper import WhisperModel
a,sr=sf.read('hindi.wav',dtype='float32'); a=a if a.ndim==1 else a.mean(1)
x=np.interp(np.arange(0,len(a),sr/16000),np.arange(len(a)),a).astype(np.float32)
M=WhisperModel('medium',device='cpu',compute_type='int8')
prompt=open('hl.txt').read().replace('\n',' ')
seg,_=M.transcribe(x,language='hi',word_timestamps=True,beam_size=5,condition_on_previous_text=False,vad_filter=False)
H=[(w.word.strip(),w.start,w.end) for s in seg for w in s.words]
H=[h for h in H if re.search(r'[\u0900-\u097F0-9]',h[0])]
json.dump(H,open('hi_words.json','w'),ensure_ascii=False)
C={'क':'k','ख':'kh','ग':'g','घ':'gh','च':'ch','छ':'chh','ज':'j','झ':'jh','ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'f','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h','ड़':'d','ढ़':'dh','क़':'k','ख़':'kh','ग़':'g','ज़':'z','फ़':'f'}
Vw={'अ':'a','आ':'a','इ':'i','ई':'i','उ':'u','ऊ':'u','ए':'e','ऐ':'e','ओ':'o','औ':'o','ा':'a','ि':'i','ी':'i','ु':'u','ू':'u','े':'e','ै':'e','ो':'o','ौ':'o','ं':'n','ँ':'n','ृ':'r'}
def rom(s):
    o=''
    for ch in s:
        if ch in C: o+=C[ch]
        elif ch in Vw: o+=Vw[ch]
        elif ch.isascii() and ch.isalnum(): o+=ch.lower()
    return o
def sk(s):  # consonant skeleton
    s=s.lower().replace('w','v').replace('z','j').replace('q','k')
    s=re.sub(r'(.)\1+',r'\1',s); s=re.sub(r'h','',s)
    return re.sub(r'[aeiou]','',s) or s[:1]
lines=[l.strip() for l in open('hl.txt') if l.strip()]
R=[];LN=[]
for li,l in enumerate(lines):
    for m in re.finditer(r"([\w']+)([^\w\s']*)",l): R.append((m.group(1),m.group(2)));LN.append(li)
NUM={'1945':'unnisaupaintalis'}
rs=[sk(NUM.get(w,w).replace("'",'')) for w,_ in R]; hs=[sk(rom(w)) for w,_,_ in H]
sm=difflib.SequenceMatcher(None,rs,hs,autojunk=False)
T=[None]*len(R)
for tag,a0,a1,b0,b1 in sm.get_opcodes():
    if tag=='equal':
        for k in range(a1-a0): T[a0+k]=(H[b0+k][1],H[b0+k][2])
    elif tag=='replace':
        s0,e0=H[b0][1],H[b1-1][2];ln=[max(1,len(R[j][0])) for j in range(a0,a1)];tot=sum(ln);c=s0
        for j,l in zip(range(a0,a1),ln): d=(e0-s0)*l/tot;T[j]=(c,c+d);c+=d
i=0
while i<len(T):
    if T[i] is None:
        j=i
        while j<len(T) and T[j] is None: j+=1
        s0=T[i-1][1] if i>0 else 0.0; e0=T[j][0] if j<len(T) else len(a)/sr
        ln=[max(1,len(R[k][0])) for k in range(i,j)];tot=sum(ln);c=s0
        for k,l in zip(range(i,j),ln): d=(e0-s0)*l/tot;T[k]=(c,c+d);c+=d
        i=j
    else: i+=1
W=[{'w':w,'s':round(t[0],3),'e':round(t[1],3),'p':p} for (w,p),t in zip(R,T)]
L=[{'s':min(x['s'] for x,l in zip(W,LN) if l==li),'e':max(x['e'] for x,l in zip(W,LN) if l==li)} for li in range(len(lines))]
json.dump({'words':W,'lines':L},open('hindi_times.json','w'),ensure_ascii=False,indent=0)
eq=sum(t[2]-t[1] for t in sm.get_opcodes() if t[0]=='equal')
print('whisper words',len(H),'script words',len(R),'matched',eq)
for li,l in enumerate(L): print(li+1, round(l['s'],2), round(l['e'],2), lines[li][:40])

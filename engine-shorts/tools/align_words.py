# char-level difflib alignment of script words to whisper words.
# usage: align_words.py script_native.txt roman.txt wh.json out_prefix   -> out_words.json (roman, {w,s,e}), out_lines.json, report
import sys,json,difflib,re
dev=[l.split() for l in open(sys.argv[1],encoding='utf8').read().strip().split('\n')]
rom=[l.split() for l in open(sys.argv[2],encoding='utf8').read().strip().split('\n')]
wh=json.load(open(sys.argv[3])); out=sys.argv[4]
assert [len(a) for a in dev]==[len(b) for b in rom], [(i,len(a),len(b)) for i,(a,b) in enumerate(zip(dev,rom)) if len(a)!=len(b)]
norm=lambda s: re.sub(r'[^\w]','',s.lower()).replace('़','')
S=[];Sidx=[]
flat=[(li,w) for li,l in enumerate(dev) for w in l]
for k,(li,w) in enumerate(flat):
    for c in norm(w): S.append(c);Sidx.append(k)
T=[];Tt=[]
for x in wh:
    n=norm(x['w']);L=max(1,len(n))
    for j,c in enumerate(n): T.append(c);Tt.append(x['s']+(x['e']-x['s'])*j/L)
sm=difflib.SequenceMatcher(None,S,T,autojunk=False)
ct=[None]*len(S)
for a,b,n in sm.get_matching_blocks():
    for i in range(n): ct[a+i]=Tt[b+i]
N=len(flat);st=[None]*N;en=[None]*N;matched=[0]*N;tot=[0]*N
for i,k in enumerate(Sidx):
    tot[k]+=1
    if ct[i] is not None:
        matched[k]+=1
        if st[k] is None: st[k]=ct[i]
# word end: next word start; interpolate missing
known=[k for k in range(N) if st[k] is not None and matched[k]>=max(1,tot[k]//3)]
for k in range(N):
    if k not in known: st[k]=None
end_audio=max(x['e'] for x in wh)
for k in range(N):
    if st[k] is None:
        p=max([j for j in known if j<k],default=None);q=min([j for j in known if j>k],default=None)
        ps=st[p] if p is not None else 0.0; qs=st[q] if q is not None else end_audio
        pi=p if p is not None else -1; qi=q if q is not None else N
        st[k]=ps+(qs-ps)*(k-pi)/(qi-pi)
# monotonic
for k in range(1,N): st[k]=max(st[k],st[k-1]+0.04)
# ends: whisper end of word containing last matched char if available, else next start
for k in range(N): en[k]=st[k+1] if k+1<N else end_audio
rflat=[w for l in rom for w in l]
words=[{'w':rflat[k],'s':round(st[k],3),'e':round(en[k],3),'line':flat[k][0]} for k in range(N)]
lines=[];k=0
for li,l in enumerate(dev):
    ws=words[k:k+len(l)];lines.append([ws[0]['s'],ws[-1]['e']]);k+=len(l)
json.dump(words,open(out+'_words.json','w'),ensure_ascii=False)
json.dump(lines,open(out+'_lines.json','w'))
unm=[k for k in range(N) if k not in known]
print('matched',N-len(unm),'/',N,'unmatched:',[(flat[k][0]+1,rflat[k]) for k in unm])
for li,(a,b) in enumerate(lines): print(li+1,'%.2f-%.2f'%(a,b),' '.join(rom[li][:4]))

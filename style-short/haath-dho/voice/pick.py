# pick the clearer of two takes per line, trim edges, close long inner pauses, join with short gaps
import json,re,difflib,subprocess,sys,numpy as np,soundfile as sf
from faster_whisper import WhisperModel
L=json.load(open('lines.json'));M=WhisperModel('small',device='cpu',compute_type='int8')
SR=44100
def load(p):
    a=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(a,np.float32).copy()
def hear(a):
    a16=np.interp(np.arange(0,len(a),SR/16000),np.arange(len(a)),a).astype(np.float32)
    seg,_=M.transcribe(a16,language='hi',word_timestamps=True,beam_size=5)
    return [w for s in seg for w in s.words]
norm=lambda s:re.sub(r'[^ऀ-ॿ]','',s)
out=[];log=[]
for i,(h,r) in enumerate(L):
    best=None
    for k in (0,1):
        a=load(f'take{i}_{k}.wav'); ws=hear(a)
        sc=difflib.SequenceMatcher(None,norm(h),norm(''.join(w.word for w in ws))).ratio()
        if best is None or sc>best[0]: best=(sc,k,a,ws)
    sc,k,a,ws=best; log.append((i,k,round(sc,3)))
    # energy-based trim
    e=np.convolve(np.abs(a),np.ones(441)/441,'same'); on=np.where(e>0.01)[0]
    a=a[max(0,on[0]-int(.03*SR)):on[-1]+int(.06*SR)]
    # close inner pauses longer than 0.32 s down to 0.24 s
    e=np.convolve(np.abs(a),np.ones(441)/441,'same')<0.006
    keep=np.ones(len(a),bool);j=0
    while j<len(a):
        if e[j]:
            s=j
            while j<len(a) and e[j]: j+=1
            if j-s>0.32*SR: keep[s+int(.12*SR):j-int(.12*SR)]=False
        else: j+=1
    out.append(a[keep])
gap=np.zeros(int(0.16*SR),np.float32)
v=np.concatenate([np.concatenate([x,gap]) for x in out])
off=0.0;O=[]
for i,x in enumerate(out):
    sf.write(f'line{i}.wav',x,SR);O.append(off);off+=(len(x)+len(gap))/SR
json.dump(O,open('offsets.json','w'))
sf.write('voice_raw.wav',v,SR);print(log);print('len',len(v)/SR)

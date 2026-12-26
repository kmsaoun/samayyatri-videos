# faster-whisper medium word timestamps -> json [{w,s,e}] ; usage: whisper_words.py in.wav out.json lang [start end]
import sys,json,os,subprocess,numpy as np
os.environ.setdefault('HF_HUB_DISABLE_XET','1')
from faster_whisper import WhisperModel
src,out,lang=sys.argv[1:4]
a=np.frombuffer(subprocess.run(['ffmpeg','-v','quiet','-i',src,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
off=0.0
if len(sys.argv)>5:
    s,e=float(sys.argv[4]),float(sys.argv[5]);a=a[int(s*16000):int(e*16000)];off=s
m=WhisperModel('medium',device='cpu',compute_type='int8')
segs,_=m.transcribe(a,language=lang,word_timestamps=True,condition_on_previous_text=False,beam_size=5)
W=[{'w':w.word.strip(),'s':round(w.start+off,3),'e':round(w.end+off,3)} for sg in segs for w in sg.words]
json.dump(W,open(out,'w'),ensure_ascii=False);print(len(W),'words')

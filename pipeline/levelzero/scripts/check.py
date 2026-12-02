# usage: python3 check.py <wav>  -> prints a Hindi transcript (faster-whisper small) to verify the words
import sys,os,soundfile as sf,numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
m=WhisperModel(os.environ.get('WHISPER_DIR','/home/claude/tts/fw-small'),device='cpu',compute_type='int8')
for f in sys.argv[1:]:
    w,sr=sf.read(f);w=w if w.ndim==1 else w.mean(1);w=resample_poly(w,16000,sr).astype(np.float32)
    print(os.path.basename(f),'|',' '.join(s.text for s in m.transcribe(w,language='hi',beam_size=3)[0]),flush=True)

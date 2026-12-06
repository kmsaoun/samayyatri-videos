# THE voice step for LEVEL ZERO (from 6 Dec 2026, replaces tts.py/gen_all.sh).
# usage: python3 scripts/clone.py <episode_dir>
# Every row of lines.json [key, speaker, devanagari, hinglish] is spoken by copying ONE fixed reference voice
# (voices/<speaker>.wav) through the free VoxCPM Space (openbmb/VoxCPM-Demo, GPU, no RAM limit -> whole lines, no splitting).
# A take is kept only if BOTH pass:  voice similarity to the reference >= 0.80 (resemblyzer)  AND  words match (whisper, ratio >= 0.65).
# Up to 6 takes per line; the best one is kept but marked FAIL if it still doesn't pass -> then you must NOT post.
# Writes vo/<key>.wav and voice_report.txt. Exit code 1 if any line fails.
import sys,json,os,shutil,time,difflib,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from gradio_client import Client, handle_file
from resemblyzer import VoiceEncoder, preprocess_wav
from faster_whisper import WhisperModel
HERE=os.path.dirname(os.path.abspath(__file__));REFS=os.path.join(HERE,'..','voices')
ep=os.path.abspath(sys.argv[1]);os.chdir(ep);os.makedirs('vo',exist_ok=True)
E=VoiceEncoder('cpu');W=WhisperModel(os.environ.get('WHISPER_DIR','/home/claude/tts/fw-small'),device='cpu',compute_type='int8')
ref={};c=None;report=[];bad=0
def words(f,want):
    w,sr=sf.read(f);w=w if w.ndim==1 else w.mean(1);w=resample_poly(w,16000,sr).astype(np.float32)
    got=' '.join(s.text for s in W.transcribe(w,language='hi',beam_size=3)[0]).strip()
    strip=lambda s:''.join(ch for ch in s if ch.isalnum())
    return difflib.SequenceMatcher(None,strip(got),strip(want)).ratio(),got
for row in json.load(open('lines.json')):
    k,sp,hi=row[0],row[1],row[2];f=f'vo/{k}.wav'
    if sp not in ref:ref[sp]=E.embed_utterance(preprocess_wav(f'{REFS}/{sp}.wav'))
    if os.path.exists(f):
        s=float(E.embed_utterance(preprocess_wav(f))@ref[sp]);a,got=words(f,hi);best=(s>=.8 and a>=.65,s,a,got,f)
    else:
        best=(False,0,0,'',None)
        for t in range(6):
            try:
                c=c or Client("openbmb/VoxCPM-Demo",verbose=False)
                r=c.predict(text_input=hi,control_instruction="",reference_wav_path_input=handle_file(f'{REFS}/{sp}.wav'),use_prompt_text=False,
                            prompt_text_input="",cfg_value_input=2.0,do_normalize=True,denoise=False,api_name="/generate")
                tmp=f'vo/_{k}_{t}.wav';shutil.copy(r if isinstance(r,str) else r[0],tmp)
                s=float(E.embed_utterance(preprocess_wav(tmp))@ref[sp]);a,got=words(tmp,hi);ok=s>=.8 and a>=.65
                if (ok,s+a)>(best[0],best[1]+best[2]):best=(ok,s,a,got,tmp)
                if ok:break
            except Exception as e:
                print(k,'retry',str(e)[:90],flush=True);c=None;time.sleep(min(120,10+20*t))
        if best[4]:shutil.copy(best[4],f)
        for g in os.listdir('vo'):
            if g.startswith(f'_{k}_'):os.remove(f'vo/{g}')
    ok,s,a,got,_=best;bad+=not ok
    line=f"{k} [{sp}] voice {s:.2f} words {a:.2f} {'OK' if ok else 'FAIL'} | heard: {got}"
    print(line,flush=True);report.append(line)
open('voice_report.txt','w').write('\n'.join(report)+f"\n\n{'ALL VOICES OK' if not bad else f'{bad} LINE(S) FAILED'}\n")
print('ALL VOICES OK' if not bad else f'{bad} LINE(S) FAILED');sys.exit(1 if bad else 0)

# two takes per line with the cloned voice; keep the one the recogniser understands best
import json,shutil,time,sys,difflib,os
import soundfile as sf,numpy as np
from gradio_client import Client,handle_file
REF='/home/claude/samayyatri-videos/pipeline/voice/vox_deep.wav'
L=json.load(open('lines.json'));c=None
for i,(hi,_) in enumerate(L):
    for k in (0,1):
        out=f'take{i}_{k}.wav'
        if os.path.exists(out):continue
        for a in range(8):
            try:
                c=c or Client("openbmb/VoxCPM-Demo",verbose=False)
                r=c.predict(text_input=hi,control_instruction="",reference_wav_path_input=handle_file(REF),use_prompt_text=False,prompt_text_input="",cfg_value_input=2.0,do_normalize=True,denoise=False,api_name="/generate")
                shutil.copy(r if isinstance(r,str) else r[0],out);print('ok',i,k,flush=True);break
            except Exception as e:
                print('retry',i,k,str(e)[:80],flush=True);time.sleep(8+6*a);c=None

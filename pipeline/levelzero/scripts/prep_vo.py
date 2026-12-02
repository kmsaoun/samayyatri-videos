# usage: python3 prep_vo.py <episode_dir> : trims silence; joins split parts key_1,key_2.. into key.wav (0.35 s gap)
import sys,os,json,glob,soundfile as sf,numpy as np
os.chdir(sys.argv[1])
def trim(w,sr,th=0.02):
    a=np.abs(w);idx=np.where(a>th*a.max())[0];return w[max(0,idx[0]-int(.04*sr)):min(len(w),idx[-1]+int(.08*sr))]
for k,*_ in json.load(open('lines.json')):
    parts=sorted(glob.glob(f'vo/{k}_[0-9].wav'))
    if parts:
        ws=[]
        for p in parts:
            w,sr=sf.read(p);ws+=[trim(w,sr),np.zeros(int(.35*sr))]
        sf.write(f'vo/{k}.wav',np.concatenate(ws[:-1]),sr)
    else:
        w,sr=sf.read(f'vo/{k}.wav');sf.write(f'vo/{k}.wav',trim(w,sr),sr)
    print(k,round(sf.info(f'vo/{k}.wav').duration,2))

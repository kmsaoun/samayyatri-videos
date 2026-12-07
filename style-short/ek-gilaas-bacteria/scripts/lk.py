# brightness / saturation of PNG stills, the way reverse-video's measure.py computes them
import sys,glob,cv2,numpy as np
L=[];S=[];B=[];Wm=[]
for p in sorted(glob.glob(sys.argv[1])):
    im=cv2.resize(cv2.imread(p),(270,480));rgb=im[...,::-1].astype(np.float32)
    y=rgb[...,0]*.2126+rgb[...,1]*.7152+rgb[...,2]*.0722;L.append(y.mean()/255);S.append(cv2.cvtColor(im,cv2.COLOR_BGR2HSV)[...,1].mean()/255);B.append(np.percentile(y,3)/255);Wm.append((rgb[...,0]-rgb[...,2]).mean()/255)
print('black',round(np.median(B),3),'warm',round(np.median(Wm),3));print('luma',round(np.mean(L),3),'sat',round(np.median(S),3),' per:',' '.join(f'{l:.2f}/{s:.2f}' for l,s in zip(L,S)))

# usage: measure.py video.mp4  -> brightness, blacks (<0.1 luma share), saturation, warmth (R-B), LUFS, dBTP
import sys,subprocess,numpy as np,re
v=sys.argv[1]
raw=subprocess.run(['ffmpeg','-v','quiet','-i',v,'-vf','fps=1,scale=270:480','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.uint8).reshape(-1,480,270,3)/255.0
y=0.2126*a[...,0]+0.7152*a[...,1]+0.0722*a[...,2]
mx=a.max(-1);mn=a.min(-1);s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
r=subprocess.run(['ffmpeg','-i',v,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
I=re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1];P=re.findall(r'Peak:\s+(-?[\d.]+) dBFS',r)[-1]
print('brightness %.3f blacks %.3f saturation %.3f warmth %+.3f LUFS %s dBTP %s'%(y.mean(),(y<0.1).mean(),s.mean(),(a[...,0]-a[...,2]).mean(),I,P))

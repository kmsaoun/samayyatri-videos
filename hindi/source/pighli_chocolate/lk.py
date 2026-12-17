# brightness / saturation / red share on 1 fps frames of a video (or a folder of PNGs)
import sys, glob, subprocess, os, numpy as np
from PIL import Image
src = sys.argv[1]; tmp = '_lk'; os.makedirs(tmp, exist_ok=True); [os.remove(f) for f in glob.glob(tmp + '/*.png')]
vf = sys.argv[2] if len(sys.argv) > 2 else 'null'
if src.endswith('.mp4'): subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', src, '-vf', f'fps=1,{vf},scale=270:480', tmp + '/f%03d.png'], check=True)
else: subprocess.run(['ffmpeg', '-loglevel', 'error', '-framerate', '30', '-i', src + '/%04d.png', '-vf', f'fps=1,{vf},scale=270:480', tmp + '/f%03d.png'], check=True)
B = []; Sa = []; R = []
for f in sorted(glob.glob(tmp + '/*.png')):
    hsv = np.asarray(Image.open(f).convert('HSV')).astype(float) / 255; rgb = np.asarray(Image.open(f).convert('RGB')).astype(float)
    B.append((rgb[..., 0] * .2126 + rgb[..., 1] * .7152 + rgb[..., 2] * .0722).mean() / 255); Sa.append(hsv[..., 1].mean())
    h = hsv[..., 0]; R.append(((h < 0.05) | (h > 0.95)).__and__(hsv[..., 1] > 0.3).mean())
print(f'frames {len(B)}  brightness {np.mean(B):.3f} (min {min(B):.2f})  saturation {np.median(Sa):.3f}  red share {np.mean(R):.3f} (max {max(R):.2f})')

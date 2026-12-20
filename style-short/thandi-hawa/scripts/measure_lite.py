"""A light stand-in for reverse-video's measure.py (that skill's venv isn't in this workspace): the look (brightness,
blacks, saturation, warmth, as scripts/lk.py computes them) on frames at 2 fps, and the cut count with the detector
cutspots.py describes (s = 2*D + HD per frame at 15 fps, a cut where s tops 3.5 x its +-0.4 s median + 0.03 and is a
local peak), plus loudness and true peak.
  python3 scripts/measure_lite.py out/dabba/v1.mp4 [audio.wav]
"""
import subprocess, sys, tempfile, glob, os, re
import numpy as np, cv2

v = sys.argv[1]
aud = sys.argv[2] if len(sys.argv) > 2 else v
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout)
td = tempfile.mkdtemp()
subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', 'fps=2,scale=270:480', f'{td}/l%04d.png'], check=True)
L, S, B, Wm = [], [], [], []
for p in sorted(glob.glob(f'{td}/l*.png')):
    im = cv2.imread(p)
    rgb = im[..., ::-1].astype(np.float32)
    y = rgb[..., 0] * .2126 + rgb[..., 1] * .7152 + rgb[..., 2] * .0722
    L.append(y.mean() / 255); S.append(cv2.cvtColor(im, cv2.COLOR_BGR2HSV)[..., 1].mean() / 255)
    B.append(np.percentile(y, 3) / 255); Wm.append((rgb[..., 0] - rgb[..., 2]).mean() / 255)
print(f'length {dur:.1f} s | brightness {np.mean(L):.3f} | blacks {np.median(B):.3f} | saturation {np.median(S):.3f} | warmth {np.median(Wm):+.3f}')
# cuts
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', 'fps=15,scale=64:114,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, 114, 64).astype(np.float32) / 255
s = [0.0]
for a, b in zip(fr[:-1], fr[1:]):
    D = np.abs(a - b).mean()
    ha = np.histogram(a, 16, (0, 1))[0] / a.size
    hb = np.histogram(b, 16, (0, 1))[0] / b.size
    s.append(2 * D + 0.5 * np.abs(ha - hb).sum())
s = np.array(s)
cuts = []
for i in range(1, len(s) - 1):
    lo, hi = max(0, i - 6), min(len(s), i + 7)
    base = np.median(s[lo:hi])
    if s[i] > 3.5 * base + 0.03 and s[i] >= s[i - 1] and s[i] >= s[i + 1]:
        if not cuts or i / 15 - cuts[-1] > 0.25:
            cuts.append(i / 15)
first5 = sum(1 for c in cuts if c < 5)
print(f'cuts {len(cuts)} = {len(cuts) / dur * 60:.1f}/min, {first5} in the first 5 s, first at {cuts[0] if cuts else 0:.1f} s')
print('cut times', ' '.join(f'{c:.1f}' for c in cuts))
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', aud, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = re.findall(r'I:\s+(-?[\d.]+) LUFS', r)
P = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)
if I: print(f'loudness {I[-1]} LUFS, true peak {P[-1] if P else "?"} dBTP')

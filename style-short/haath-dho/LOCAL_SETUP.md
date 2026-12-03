# This workspace's setup for reverse-video + style-short (cloud, no GPU)
Before running either skill:
  export PATH=/root/.local/ff9:$PATH          # ffmpeg 9 (system one is 6.1, too old for -/filter)
  export HF_HUB_DISABLE_XET=1                  # Xet host blocked by proxy
  export REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
  export REMOTION_GL=swangle                   # software WebGL, no GPU
  PY=~/.claude/skills/reverse-video/.venv/bin/python   # uses system torch (pytorch.org blocked)
YuNet model copied from HF (opencv/face_detection_yunet) to ~/.cache/reverse-video/models/yunet.onnx.
doctor.py warns about two OpenCV builds: cosmetic (venv headless build shadows the system ones).
Kit patched: render.mjs/stills.mjs read REMOTION_BROWSER and REMOTION_GL.

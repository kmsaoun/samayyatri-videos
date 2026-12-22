# Set up the NoCodeHack animation engine in a cloud workspace with no GPU.
# usage: bash setup.sh /home/claude/animation-engine
set -e
D=${1:-/home/claude/animation-engine}
HERE=$(cd "$(dirname "$0")" && pwd)
export GIT_LFS_SKIP_SMUDGE=1
[ -d $D/.git ] || git clone -q --depth 1 https://github.com/nocodehack/animation-engine $D
cd $D
# the engine version our patches were made for (22 Dec 2026); if GitHub no longer serves it, the newest one is used
PIN=6f317821e63c1afcaac873d3973aebe5cab3b87d
[ "$(git rev-parse HEAD)" = $PIN ] || { git fetch -q --depth 1 origin $PIN && git checkout -q $PIN; } || echo "WARNING: using the newest engine, not the pinned one"
[ -x .venv/bin/python ] || python3 -m venv --system-site-packages .venv
.venv/bin/pip install -q --disable-pip-version-check moderngl python-dotenv imageio-ffmpeg
[ -f .env ] || cp .env.example .env
# headless OpenGL (Mesa llvmpipe through EGL) when AE_EGL=1
grep -q AE_EGL engine/renderer/__init__.py || sed -i "s/create_standalone_context(require=330)/create_standalone_context(require=330, **({'backend': 'egl'} if __import__('os').environ.get('AE_EGL') else {}))/" engine/__main__.py engine/renderer/__init__.py
# fewer motion-blur samples at 1080 when AE_SAMPLES is set (5 samples = ~4.5 h for 1 min on CPU; 2 = ~1.5 h)
grep -q AE_SAMPLES engine/renderer/__init__.py || sed -i 's/(10 if rush else 5 if quick else 2) if self.w == 540 else (20 if rush else 11 if quick else 5)/(10 if rush else 5 if quick else 2) if self.w == 540 else int(__import__("os").environ.get("AE_SAMPLES", 0)) or (20 if rush else 11 if quick else 5)/' engine/renderer/__init__.py
.venv/bin/python "$HERE/bean/apply.py" "$D"   # our own characters
AE_EGL=1 .venv/bin/python -m engine doctor | grep -E "OpenGL|FFmpeg"

#!/usr/bin/env bash
# LEVEL ZERO one-time setup in a fresh session (~10 min). Safe to re-run.
set -e
python3 -c "import torch" 2>/dev/null || pip install -q --break-system-packages torch torchaudio   # PyPI wheel (download.pytorch.org is blocked)
python3 -c "import voxcpm" 2>/dev/null || pip install -q --break-system-packages voxcpm
python3 -c "import faster_whisper" 2>/dev/null || pip install -q --break-system-packages faster-whisper
python3 -c "import gradio_client, resemblyzer" 2>/dev/null || pip install -q --break-system-packages gradio_client resemblyzer
python3 -c "import soundfile, scipy, PIL, playwright" 2>/dev/null || pip install -q --break-system-packages soundfile scipy pillow playwright
M=${MODEL_DIR:-/home/claude/tts/VoxCPM2}; W=${WHISPER_DIR:-/home/claude/tts/fw-small}
# hf_xet's CAS host is blocked by the proxy -> plain HTTPS downloads
[ -f $M/model.safetensors ] || HF_HUB_DISABLE_XET=1 python3 -c "from huggingface_hub import snapshot_download;snapshot_download('openbmb/VoxCPM2',local_dir='$M')"
[ -f $W/model.bin ] || HF_HUB_DISABLE_XET=1 python3 -c "from huggingface_hub import snapshot_download;snapshot_download('Systran/faster-whisper-small',local_dir='$W')"
# shrink KV cache (lines are short) -> saves RAM
python3 -c "import json;p='$M/config.json';c=json.load(open(p));c['max_length']=1024;json.dump(c,open(p,'w'),indent=1)"
CH=$(ls /usr/bin/google-chrome 2>/dev/null || true); [ -n "$CH" ] || python3 -m playwright install chromium
which ffmpeg >/dev/null && echo "levelzero setup ok"

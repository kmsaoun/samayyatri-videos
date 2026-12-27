#!/usr/bin/env bash
# One-time setup in a fresh session. Safe to re-run.
set -e
python3 -c "import gradio_client" 2>/dev/null || pip install -q --break-system-packages gradio_client
python3 -c "import soundfile, scipy, PIL" 2>/dev/null || pip install -q --break-system-packages soundfile scipy pillow
python3 -c "import playwright" 2>/dev/null || pip install -q --break-system-packages playwright
python3 - <<'PY' || python3 -m playwright install chromium
from playwright.sync_api import sync_playwright
with sync_playwright() as p: p.chromium.launch().close()
PY
which ffmpeg >/dev/null && echo "setup ok"

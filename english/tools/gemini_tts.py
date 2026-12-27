# Gemini TTS: python3 tts.py KEYFILE MODEL VOICE "STYLE" TEXTFILE OUT.wav   (style goes in speech_metadata, never read aloud)
import json, sys, base64, urllib.request, urllib.error, re, wave
key = re.sub(r'\s', '', open(sys.argv[1], encoding='utf-8-sig').read())
model, voice, style, textfile, out = sys.argv[2:7]
text = open(textfile, encoding='utf-8').read().strip()
body = {"model": model,
        "input": [{"type": "user_input", "content": [{"type": "text", "text": text, "annotations": [{"type": "speech_metadata", "style": style}]}]}],
        "response_format": {"type": "audio"}, "generation_config": {"speech_config": [{"voice": voice}]}}
req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions", data=json.dumps(body).encode(),
                             headers={"Content-Type": "application/json", "x-goog-api-key": key})
try:
    r = json.load(urllib.request.urlopen(req, timeout=175))
except urllib.error.HTTPError as e:
    print("HTTP", e.code, e.read().decode()[:600]); sys.exit(1)
aud = [c for s in r.get("steps", []) if s.get("type") == "model_output" for c in s.get("content", []) if c.get("type") == "audio"]
if not aud: print("no audio", json.dumps(r)[:600]); sys.exit(1)
open(out, "wb").write(base64.b64decode(aud[-1]["data"]))
w = wave.open(out); print("ok", out, round(w.getnframes() / w.getframerate(), 1), "s")

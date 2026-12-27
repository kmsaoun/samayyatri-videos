"""Fit the new voice to the rendered video: each new line is tightened, babble after the last word is cut, then it is
time-stretched (pitch kept) so its first and last words land where the old line's did (lines.json). words.json stays."""
import json, re, subprocess
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel

SR = 44100
D = '/home/claude/kmsaoun/samayyatri-videos/style-short/haath-dho'
lines = [l.split('|', 1)[1] for l in open('/home/claude/ice/script.txt').read().strip().split('\n')]
L = json.load(open(f'{D}/src/films/ice/lines.json'))
M = WhisperModel('/home/claude/whisper', device='cpu', compute_type='int8')
norm = lambda x: re.sub(r'[^a-z0-9]', '', x.lower())

def load(p):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def tighten(a):
    env = np.convolve(np.abs(a), np.ones(441) / 441, 'same'); on = env > 0.012
    out = []; i = 0; n = len(a)
    while i < n:
        j = i
        while j < n and on[j] == on[i]: j += 1
        seg = a[i:j]
        if not on[i] and (j - i) > int(0.32 * SR): seg = np.concatenate([seg[:int(0.12 * SR)], seg[-int(0.12 * SR):]])
        out.append(seg); i = j
    return np.concatenate(out)

def heard(a):
    a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
    seg, _ = M.transcribe(a16, language='en', word_timestamps=True, condition_on_previous_text=False)
    return [(w.word.strip(), w.start, w.end) for s in seg for w in s.words]

total = L[-1]['e'] + 0.6
out = np.zeros(int(total * SR) + SR, np.float32)
for i, line in enumerate(lines):
    a = load(f'/home/claude/ice/v2/x{i}.wav')
    env = np.convolve(np.abs(a), np.ones(882) / 882, 'same'); on = np.where(env > 0.05 * env.max())[0]
    speech = a[max(0, on[0] - int(0.04 * SR)): on[-1] + int(0.1 * SR)]
    hw = heard(speech)
    last = norm(line.split()[-1]); nexp = len(line.split())
    for k, (w, s0_, e0_) in enumerate(hw):
        if norm(w) == last and k >= int(nexp * 0.6):
            if k < len(hw) - 1: speech = speech[: int((e0_ + 0.12) * SR)]
            hw = hw[:k + 1]; break
    want = (L[i]['e'] - L[i]['s']) + 0.17
    r = (len(speech) / SR) / want
    r = min(max(r, 0.7), 1.35)
    tmp_in, tmp_out = f'/tmp/fit_in{i}.wav', f'/tmp/fit_out{i}.wav'
    sf.write(tmp_in, speech, SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp_in, '-af', f'atempo={r:.4f}', tmp_out], check=True)
    st, _ = sf.read(tmp_out, dtype='float32')
    at = int(max(0, L[i]['s'] - 0.05) * SR)
    out[at:at + len(st)] += st[: len(out) - at]
    print(i, ' '.join(w for w, _, _ in hw), f'| stretch x{r:.2f}')
out = out[: int(total * SR)]
out = out / np.max(np.abs(out)) * 0.9
sf.write(f'{D}/public/ice/voice.wav', out, SR)
print('done', round(len(out) / SR, 1), 's')

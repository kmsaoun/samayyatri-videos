# whisper a voice and align to the script lines; usage: align.py voice.wav lang out.json  (lines from lines.py; lang hi|en)
import sys, re, json, difflib, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
src, lang, out = sys.argv[1:4]
sys.path.insert(0, '.')
if lang == 'hi':
    from lines import L
    ref = [d for d, r in L]; cap = [r for d, r in L]
    norm = lambda s: re.sub(r'[^\u0900-\u097f]', '', s)
else:
    from lines_en import E
    ref = E; cap = E
    norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
a, sr = sf.read(src, dtype='float32'); a = a if a.ndim == 1 else a.mean(1)
x16 = np.interp(np.arange(0, len(a), sr/16000), np.arange(len(a)), a).astype(np.float32)
M = WhisperModel(sys.argv[4] if len(sys.argv) > 4 else 'medium', device='cpu', compute_type='int8')
seg, _ = M.transcribe(x16, language=lang, word_timestamps=True, beam_size=5, initial_prompt=' '.join(ref)[:800], vad_filter=False)
H = [w for s in seg for w in s.words]
print('whisper:', ' '.join(w.word for w in H)[:3000])
dev = []; rom = []; line_of = []
for i, (h, r) in enumerate(zip(ref, cap)):
    dh = h.split(); rr = r.split()
    assert len(dh) == len(rr), i
    dev += dh; rom += rr; line_of += [i]*len(dh)
hw = [norm(w.word) for w in H]
sm = difflib.SequenceMatcher(None, [norm(d) for d in dev], hw, autojunk=False)
T = [None]*len(dev); matched = 0
for tag, a0, a1, b0, b1 in sm.get_opcodes():
    if tag == 'equal':
        for k in range(a1-a0): T[a0+k] = (H[b0+k].start, H[b0+k].end); matched += 1
    elif tag == 'replace' and b1 > b0:
        s0, e0 = H[b0].start, H[b1-1].end; ln = [max(1, len(norm(dev[j]))) for j in range(a0, a1)]; tot = sum(ln); c = s0
        for j, l in zip(range(a0, a1), ln): d = (e0-s0)*l/tot; T[j] = (c, c+d); c += d
i = 0
while i < len(T):
    if T[i] is None:
        j = i
        while j < len(T) and T[j] is None: j += 1
        s0 = T[i-1][1] if i > 0 else 0.0; e0 = T[j][0] if j < len(T) else len(a)/sr
        ln = [max(1, len(norm(dev[k]))) for k in range(i, j)]; tot = sum(ln); c = s0
        for k, l in zip(range(i, j), ln): d = (e0-s0)*l/tot; T[k] = (c, c+d); c += d
        i = j
    else: i += 1
W = []
for (w, t, li) in zip(rom, T, line_of):
    m = re.match(r"^([^\w']*)([\w'’,.\-£]*?)([^\w']*)$", w)
    core = re.sub(r"[^\w'£,-]", '', w).strip(',')
    W.append({'w': core, 's': round(t[0], 3), 'e': round(t[1], 3), 'p': re.sub(r"[\w'’£-]", '', w), 'line': li, 'raw': w})
json.dump(W, open(out, 'w'), ensure_ascii=False, indent=0)
print('words', len(W), 'matched', matched, 'end', W[-1]['e'], 'dur', round(len(a)/sr, 2))

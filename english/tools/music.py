# Upbeat, light "storytime" music bed made from scratch (no samples, no licence issues).
# usage: python3 music.py STYLE SECONDS OUT.wav     STYLE: bouncy | pizz
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 44100
style, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
rng = np.random.default_rng(5)
bpm = 123 if style == 'bouncy' else 112
beat = 60 / bpm; N = int(dur * SR) + SR
L = np.zeros(N); R = np.zeros(N)
nf = lambda m: 440 * 2 ** ((m - 69) / 12)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def put(t, x, g=1, pan=0):
    i = int(t * SR); x = x[: max(0, N - i)]
    L[i:i + len(x)] += x * g * (1 - max(0, pan)); R[i:i + len(x)] += x * g * (1 + min(0, pan))
def env(n, a=0.003, d=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def kick():
    n = int(0.35 * SR); t = np.arange(n) / SR; f = 50 + 110 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12)
def clap():
    n = int(0.25 * SR); x = rng.standard_normal(n)
    x = sosfilt(butter(2, [900, 4000], 'band', fs=SR, output='sos'), x)
    e = np.exp(-np.arange(n) / SR / 0.06); e[:int(0.012 * SR)] *= np.tile([1, 0.4, 1, 0.4], int(0.012 * SR) // 4 + 1)[:int(0.012 * SR)]
    return x * e
def hat(open_=False):
    n = int((0.12 if open_ else 0.04) * SR); return hp(rng.standard_normal(n), 7000) * np.exp(-np.arange(n) / SR / (0.05 if open_ else 0.012))
def pluck(m, d=0.35, bright=1.0):        # marimba-ish: sine + a few soft harmonics, quick decay
    n = int(d * 2.5 * SR); t = np.arange(n) / SR; f = nf(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * bright * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.05) + 0.15 * np.sin(2 * np.pi * 2 * f * t)
    return x * env(n, 0.002, d)
def pizz(m, d=0.18):
    n = int(0.5 * SR); t = np.arange(n) / SR; f = nf(m)
    x = sum(np.sin(2 * np.pi * k * f * t) / k ** 1.3 for k in range(1, 7))
    return lp(x, 2500) * env(n, 0.004, d)
def bass(m, d):
    n = int(d * SR); t = np.arange(n) / SR; f = nf(m)
    x = 2 * ((f * t) % 1) - 1
    return lp(x, 380) * np.minimum(1, t / 0.005) * np.exp(-t / (d * 0.9))
def pad(ch, d):
    n = int(d * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * nf(m) * t + 0.3 * np.sin(2 * np.pi * 5 * t)) for m in ch)
    return lp(x, 1500) * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.3)

# I - V - vi - IV in C (bouncy) or F (pizz)
root = 0 if style == 'bouncy' else 5
prog = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
prog = [[n + root for n in c] for c in prog]
melody = [0, 2, 1, 2, 0, 2, 1, 3]   # arpeggio pattern indexes per 8th
bar = 4 * beat; t = 0.0; b = 0
while t < dur:
    ch = prog[b % 4]
    intro = b < 1
    for k in range(4):                                   # drums
        tt = t + k * beat
        if not intro or k >= 2: put(tt, kick(), 0.55)
        if k in (1, 3) and not intro: put(tt, clap(), 0.18, 0.1)
        for h in range(2): put(tt + h * beat / 2, hat(h == 1 and k == 3), 0.07, -0.3)
    for k in range(8):                                   # bass on 8ths, root/fifth
        m = ch[0] - 24 + (7 if k in (3, 7) else 0)
        put(t + k * beat / 2, bass(m, beat / 2), 0.32)
    for k in range(8):                                   # lead: bouncing arpeggio, with a little variation every other bar
        idx = melody[k] if b % 2 == 0 else melody[(k + 3) % 8]
        m = (ch + [ch[0] + 12])[idx] + 12
        if style == 'bouncy': put(t + k * beat / 2, pluck(m, 0.22), 0.16, 0.25 if k % 2 else -0.25)
        else: put(t + k * beat / 2, pizz(m), 0.2, 0.2 if k % 2 else -0.2)
    put(t, pad([n for n in ch], bar), 0.05)
    t += bar; b += 1
mix = np.stack([L, R], 1)[: int(dur * SR)]
fade = int(1.0 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix = mix / np.abs(mix).max() * 0.8
sf.write(out, mix, SR)
print('music', style, bpm, 'bpm', dur, 's')

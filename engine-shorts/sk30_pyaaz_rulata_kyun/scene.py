"""Sachchi Kahaani #30 (Aisa Kyun? #3): Pyaaz kaatte hi rona kyun aata hai?
Animation engine + our bean cast. Built from sk29's scene.py (F(), cam2(), face(), sbox(), eyes())."""

import json
from math import pi, sin, cos
from pathlib import Path

import numpy as np

from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube, put, LEG
from engine.core import V, ease, lerp, rot, roll, tilt, unit, roundmesh
from engine.environments import terrain
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words_full.json").read_text(encoding="utf-8"))
LINES = json.loads((HERE / "lines.json").read_text())
END = round(LINES[-1][1] + 0.45, 2)


def Lw(line, k):
    return [w for w in WORDS if w["line"] == line][k]["s"]


def Le(line, k):
    return [w for w in WORDS if w["line"] == line][k]["e"]


def L(i):
    return LINES[i][0]


K = V(0, 0, 0)            # kitchen (day)
IN = V(90, 0, 0)          # inside the onion
EY = V(-90, 0, 0)         # inside the eye
FD = V(0, 0, 90)          # the onion's field

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#e23a6a", hair="curly", haircol="#1f1716", buttons="", collar="", tall=0.97, fat=0.95)
mum = B("Mum", "#f2c21c", hair="bun", haircol="#2a1a12", bindi=True, earrings=True, apron="#fbfbf7", buttons="", collar="",
        tall=0.92, fat=1.06)
papa = B("Papa", "#2a5fd0", hair="balding", haircol="#2a1a12", glasses=True, mustache="walrus", beardcol="#1f1716", buttons="#fbfbf7",
         tall=1.03, fat=1.22)
pad = B("Padosan", "#3bbf9a", hair="long", haircol="#3a2414", earrings=True, bindi=True, scarf="#ff7a1a", buttons="", collar="",
        tall=0.95, fat=1.14)
bro = B("Bro", "#ff7a1a", hat="peaked", hatcol="#24306a", buttons="", collar="", tall=0.8, fat=0.95)
CAST = (hero, mum, papa, pad, bro)

INK = "#24242c"
P = pose


# ---------------------------------------------------------------- helpers
def sbox(m, pos, size, col, R=np.eye(3), edge=0.012, e=0.22):
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(22, 16)
    b = np.sign(q) * np.abs(q) ** e
    nn = unit(np.sign(q) * np.abs(q) ** (2 - e) / size) @ R.T
    put(m, (b * size) @ R.T + pos, 81, col, edge, n=nn)


def eyes(m, c, R, s=1.0, look=0.0, blink=False, up=0.0):
    for x in (-0.09, 0.09):
        e = c + R @ V(x * s, 0, 0)
        blob(m, e, (0.07 * s, 0.085 * s if not blink else 0.012 * s, 0.03 * s), 81, "#fdfcf6", R, 0.008)
        if not blink:
            blob(m, e + R @ V(0.025 * s * look, -0.01 * s + 0.03 * s * up, 0.025 * s), (0.032 * s, 0.038 * s, 0.01 * s), 81, "#16161c", R)


def face(t, base, beats=()):
    for a, b, f in beats:
        if a <= t < b:
            return f
    for a, b, f in beats:
        if a - 0.09 <= t < a:
            return "blink"
    return base


def hipof(spec, o):
    return o + V(0, LEG * spec.tall, 0)


HEAD = lambda o, sp: o + V(0, LEG * sp.tall + 1.67, 0)


def halo(m, c, rad, col, R=np.eye(3), r=0.03, n=33, a0=0.0, a1=2 * pi):
    a = np.linspace(a0, a1, n)
    tube(m, [c + R @ V(rad * cos(u), rad * sin(u), 0) for u in a], r, 81, col)


def qmark(m, q, k, col="#ffd23a", s=1.0):
    if k < 0.02:
        return
    a = np.linspace(pi * 1.1, -pi * 0.45, 12)
    tube(m, [q + V(0.25 * k * s * cos(u), 0.3 * k * s + 0.25 * k * s * sin(u), 0) for u in a] + [q + V(0, -0.1 * k * s, 0)], 0.07 * k * s, 81,
         col, 0.01)
    blob(m, q + V(0, -0.38 * k * s, 0), (0.08 * k * s,) * 3, 81, col, edge=0.01)


def stars(m, c, t, n=5, r=0.5, col="#ffd23a"):
    for i in range(n):
        a = 2 * pi * i / n + 3 * t
        blob(m, c + V(r * cos(a), 0.12 * sin(2 * a), r * sin(a)), (0.06, 0.06, 0.06), 81, col)


def tears(m, head, t, s=1.0, big=False):
    for sx in (-1, 1):
        for j in range(2 if big else 1):
            u = (t * 2.2 + 0.5 * (sx > 0) + 0.5 * j) % 1
            blob(m, head + V(sx * (0.45 + 0.35 * u), 0.05 - 0.5 * u * u, 0.5), (0.06 * s, 0.085 * s, 0.06 * s), 81, "#7fc8f2", edge=0.008)


def puffs(m, c, k, t, s=1.0, col="#8fd14f", n=5, face_=True, R=np.eye(3)):
    """a little green gas cloud, k = size 0..1, with sly eyes"""
    if k < 0.02:
        return
    for i in range(n):
        a = 2 * pi * i / n + 0.6 * sin(2 * t + i)
        blob(m, c + V(0.28 * s * k * cos(a), 0.18 * s * k * sin(a), 0.05 * s * sin(a + 1)), (0.26 * s * k,) * 3, 81, col, edge=0.01)
    blob(m, c, (0.34 * s * k, 0.3 * s * k, 0.3 * s * k), 81, col, edge=0.01)
    if face_ and k > 0.4:
        eyes(m, c + R @ V(0, 0.05 * s * k, 0.3 * s * k), R, 1.3 * s * k, look=0.5 * sin(3 * t))
        a = np.linspace(-0.9, 0.9, 9)
        tube(m, [c + R @ V(0.12 * s * k * sin(u), -0.1 * s * k - 0.04 * s * k * cos(u), 0.31 * s * k) for u in a], 0.016 * s * k, 81, INK)


def drops(m, c, t, n=6, s=1.0, col="#9fe07a", spread=0.8, t0=0.0):
    """small droplets thrown up and out from c (repeat every 0.8 s)"""
    for i in range(n):
        u = ((t - t0) * 1.25 + i / n) % 1
        a = 2 * pi * i / n + 0.4
        p = c + V(spread * u * cos(a) * s, (1.1 * u - 0.9 * u * u) * s, spread * u * sin(a) * 0.5 * s)
        blob(m, p, (0.035 * s, 0.045 * s, 0.035 * s), 81, col, edge=0.006)


# ---------------------------------------------------------------- props
def onion(m, c, s=1.0, R=np.eye(3), mood=None, t=0.0, look=0.0, helmet=0.0, fists=0.0, flag=0.0, halo_=False, tear=False, blink=False):
    """red Indian onion with an optional face. front = R's +z."""
    blob(m, c, (0.42 * s, 0.38 * s, 0.42 * s), 81, "#b8487a", R, 0.012)
    for i in range(6):
        a = pi * i / 6
        pts = [c + R @ V(0.425 * s * sin(v) * cos(a), 0.385 * s * cos(v), 0.425 * s * sin(v) * sin(a)) for v in np.linspace(0.15, 2.95, 12)]
        tube(m, pts, 0.012 * s, 81, "#e290b8")
    top = c + R @ V(0, 0.36 * s, 0)
    tube(m, [top, top + R @ V(0.02 * s, 0.14 * s, 0), top + R @ V(0.06 * s, 0.24 * s, 0)], 0.035 * s, 81, "#a8723a", 0.006)
    for i in range(5):
        a = 2 * pi * i / 5
        b0 = c + R @ V(0, -0.37 * s, 0)
        tube(m, [b0, b0 + R @ V(0.08 * s * cos(a), -0.1 * s, 0.08 * s * sin(a))], 0.012 * s, 81, "#efe2bf")
    if helmet > 0.01:
        hc = c + R @ V(0, (0.3 + 0.4 * (1 - helmet)) * s, 0)
        blob(m, hc, (0.36 * s, 0.17 * s, 0.36 * s), 81, "#5a7a3a", R, 0.012)
        tube(m, [hc + R @ V(-0.38 * s, -0.08 * s, 0.05 * s), hc + R @ V(0.38 * s, -0.08 * s, 0.05 * s)], 0.03 * s, 81, "#4a6630")
    if mood is None:
        return
    fc = c + R @ V(0, 0.06 * s, 0.4 * s)
    eyes(m, fc, R, 1.5 * s, look=look, blink=blink, up=0.6 if halo_ else 0.0)
    if mood in ("angry", "sad", "cry"):
        sl = -1 if mood == "angry" else 1
        for sx in (-1, 1):
            tube(m, [fc + R @ V(sx * 0.06 * s, 0.13 * s + sl * 0.03 * s, 0.02 * s), fc + R @ V(sx * 0.22 * s, 0.13 * s - sl * 0.03 * s, 0.0)],
                 0.018 * s, 81, INK)
    a = np.linspace(-1.0, 1.0, 9)
    if mood in ("happy", "innocent"):
        mouth = [fc + R @ V(0.1 * s * sin(u), -0.13 * s - 0.04 * s * cos(u), 0.0) for u in a]
    elif mood == "angry":
        mouth = [fc + R @ V(0.1 * s * sin(u), -0.16 * s + 0.015 * s * sin(9 * t + 4 * u), 0.0) for u in a]
    else:
        mouth = [fc + R @ V(0.09 * s * sin(u), -0.19 * s + 0.035 * s * cos(u), 0.0) for u in a]
    tube(m, mouth, 0.018 * s, 81, INK)
    if halo_:
        halo(m, c + R @ V(0, 0.75 * s, 0), 0.22 * s, "#ffd23a", R @ tilt(pi / 2 - 0.25), 0.025 * s)
    if tear:
        u = (t * 1.6) % 1
        blob(m, fc + R @ V(0.12 * s, -0.05 * s - 0.25 * s * u, 0.02 * s), (0.03 * s, 0.045 * s, 0.03 * s), 81, "#7fc8f2", R, 0.006)
    if fists > 0.01:
        for sx in (-1, 1):
            sh = c + R @ V(sx * 0.4 * s, 0.0, 0.05 * s)
            fi = c + R @ V(sx * (0.55 * s), (-0.1 + 0.35 * fists + 0.06 * sin(10 * t + sx)) * s, 0.25 * s)
            tube(m, [sh, fi], 0.03 * s, 81, "#b8487a", 0.006)
            blob(m, fi, (0.07 * s,) * 3, 81, "#b8487a", edge=0.008)
    if flag > 0.01:
        h0 = c + R @ V(0.45 * s, -0.05 * s, 0.2 * s)
        top_ = h0 + R @ V(0.05 * s, 0.95 * s * flag, 0)
        tube(m, [c + R @ V(0.38 * s, 0, 0.1 * s), h0], 0.03 * s, 81, "#b8487a", 0.006)
        tube(m, [h0, top_], 0.018 * s, 81, "#8a5a2a")
        if flag > 0.6:
            w = 0.04 * s * sin(9 * t)
            sbox(m, top_ + R @ V(0.3 * s, -0.18 * s, w + 0.06 * s), (0.3 * s, 0.19 * s, 0.012 * s), "#fbfbf7", R @ rot(0.2 * sin(7 * t)), 0.006, e=0.3)


def rings(m, c, s=1.0, n=5, seed=0):
    rng = np.random.default_rng(seed)
    for i in range(n):
        p = c + V(rng.uniform(-0.25, 0.25) * s, 0, rng.uniform(-0.2, 0.2) * s)
        halo(m, p, rng.uniform(0.06, 0.1) * s, "#e7a6c8", tilt(pi / 2), 0.02 * s, 17)


def knife(m, base, R=np.eye(3), s=1.0, thick=False):
    """handle at base, blade along R's +x, edge down (-y), flat face toward +z"""
    sbox(m, base, (0.17 * s, 0.045 * s, 0.04 * s), "#6a4220", R, 0.008, e=0.3)
    if thick:
        sbox(m, base + R @ V(0.42 * s, -0.02 * s, 0), (0.26 * s, 0.1 * s, 0.045 * s), "#8a8f99", R, 0.01, e=0.3)
        for i in range(3):
            blob(m, base + R @ V((0.3 + 0.12 * i) * s, -0.12 * s, 0.0), (0.03 * s, 0.025 * s, 0.05 * s), 81, "#5a5f69", R)
    else:
        sbox(m, base + R @ V(0.44 * s, -0.02 * s, 0), (0.28 * s, 0.085 * s, 0.008 * s), "#dfe5ee", R, 0.006, e=0.35)
        tube(m, [base + R @ V(0.18 * s, -0.1 * s, 0.01 * s), base + R @ V(0.7 * s, -0.08 * s, 0.01 * s)], 0.006 * s, 81, "#ffffff")


def board(m, c):
    sbox(m, c, (0.55, 0.035, 0.33), "#d9a35a", edge=0.008, e=0.3)


def tv(m, c, garland=0.0, t=0.0):
    sbox(m, c + V(0, 0.45, 0), (0.95, 0.45, 0.35), "#7a4a2a", edge=0.012, e=0.3)              # cabinet
    sc = c + V(0, 1.75, -0.1)
    sbox(m, sc, (0.85, 0.52, 0.05), "#24242c", edge=0.012, e=0.3)
    sbox(m, sc + V(0, 0, 0.04), (0.76, 0.44, 0.02), "#4f9fe0", edge=0.0, e=0.3)
    blob(m, sc + V(0.3, 0.2, 0.065), (0.12, 0.08, 0.01), 81, "#fbfbf7")
    if garland > 0.01:
        n = 19
        for i in range(n):
            u = i / (n - 1)
            if u > garland:
                break
            x = lerp(-0.82, 0.82, u)
            y = 0.48 - 0.55 * (1 - (2 * u - 1) ** 2)
            blob(m, sc + V(x, y, 0.12 + 0.03 * sin(i)), (0.08, 0.08, 0.06), 81, "#ff8a1a" if i % 2 else "#ffd23a", edge=0.006)


def garland_on(m, head, k=1.0, R=np.eye(3)):
    """garland of marigolds round someone's neck"""
    for i in range(13):
        u = i / 12
        a = lerp(-0.2, pi + 0.2, u)
        p = head + R @ V(0.55 * cos(a), -0.95 - 0.35 * sin(a) * k, 0.25 + 0.3 * sin(a))
        blob(m, p, (0.08, 0.08, 0.07), 81, "#ff8a1a" if i % 2 else "#ffd23a", edge=0.006)


def plate(m, c, n_samosa=3, held=True):
    blob(m, c, (0.42, 0.04, 0.32), 81, "#fbfbf7", edge=0.008)
    for i in range(n_samosa):
        p = c + V(-0.2 + 0.2 * i, 0.12, 0.03 * (i % 2))
        R = rot(0.6 * i) @ roll(0.15)
        sbox(m, p, (0.12, 0.1, 0.09), "#e0a03a", R, 0.008, e=0.5)


def pot(m, c, t, helmet=True):
    tube(m, [c + V(0, -0.25, 0), c + V(0, 0.18, 0)], 0.48, 81, "#5a5f69", 0.012)
    blob(m, c + V(0, 0.19, 0), (0.46, 0.03, 0.46), 81, "#d8762a")
    rings(m, c + V(0, 0.23, 0), 1.4, 6, 3)
    if helmet:
        blob(m, c + V(0.12, 0.25 + 0.02 * sin(2 * t), 0.08), (0.16, 0.07, 0.16), 81, "#5a7a3a", rot(0.5) @ roll(0.3), 0.01)
    for i in range(3):      # steam
        u = (t * 0.7 + i / 3) % 1
        blob(m, c + V(-0.2 + 0.2 * i + 0.06 * sin(5 * t + i), 0.4 + 0.8 * u, 0), (0.1 * (1 - u) + 0.01,) * 3, 81, "#f2efe6")
    for sx in (-1, 1):
        blob(m, c + V(sx * 0.52, 0.12, 0), (0.08, 0.04, 0.12), 81, "#3a3d44", edge=0.006)


def magnifier(m, c, R=np.eye(3), s=1.0):
    halo(m, c, 0.2 * s, "#3a3d44", R, 0.035 * s)
    blob(m, c, (0.18 * s, 0.18 * s, 0.01 * s), 81, "#cfeefc", R)
    tube(m, [c + R @ V(0.14 * s, -0.14 * s, 0), c + R @ V(0.34 * s, -0.36 * s, 0)], 0.045 * s, 81, "#6a4220")


def bag(m, c, col, s=1.0, burst=0.0, t=0.0, look=0.0, R=np.eye(3)):
    """a tiny 'bag' in the onion cell, with a face; burst 0..1 pops it"""
    if burst < 0.35:
        k = 1 - burst * 1.5
        blob(m, c, (0.36 * s * k, 0.36 * s * k, 0.3 * s * k), 81, col, R, 0.012)
        eyes(m, c + R @ V(0, 0.06 * s * k, 0.29 * s * k), R, 1.2 * s * k, look=look, blink=(int(t * 2 + c[0]) % 7 == 0))
    else:
        for i in range(6):
            a = 2 * pi * i / 6
            blob(m, c + V(0.6 * s * burst * cos(a), 0.6 * s * burst * sin(a), 0.1), (0.07 * s,) * 3, 81, col, edge=0.006)


def eyeball(m, c, s=1.0, look=0.0, red=0.0, lid=0.0):
    """the big eye on the back wall (faces +z)"""
    blob(m, c + V(0, 0, -0.1), (2.05 * s, 1.4 * s, 0.25 * s), 81, "#f4c39a", edge=0.016)          # skin around
    blob(m, c, (1.75 * s, 1.1 * s, 0.25 * s), 81, "#fdfcf6", edge=0.014)
    for i in range(int(6 * red)):
        a = pi * (i / 5.0) * 0.8 + 0.3
        p0 = c + V(1.7 * s * cos(a) * (1 if i % 2 else -1), 0.6 * s * sin(a) - 0.3 * s, 0.22 * s)
        tube(m, [p0, lerp(p0, c + V(0, 0, 0.25 * s), 0.35) + V(0, 0.08 * s, 0.03 * s)], 0.025 * s, 81, "#e5262f")
    ic = c + V(0.45 * s * look, 0, 0.22 * s)
    blob(m, ic, (0.62 * s, 0.62 * s, 0.05 * s), 81, "#7a4a2a", edge=0.01)
    blob(m, ic + V(0, 0, 0.04 * s), (0.3 * s, 0.3 * s, 0.03 * s), 81, "#16161c")
    blob(m, ic + V(0.18 * s, 0.2 * s, 0.07 * s), (0.1 * s, 0.1 * s, 0.02 * s), 81, "#ffffff")
    if lid > 0.01:                      # upper lid comes down (squint)
        blob(m, c + V(0, 1.1 * s - 1.0 * s * lid, 0.18 * s), (1.8 * s, 0.5 * s * lid + 0.05 * s, 0.12 * s), 81, "#f4c39a", edge=0.012)
    for i in range(9):                  # lashes
        a = pi * (0.15 + 0.7 * i / 8)
        p = c + V(1.75 * s * cos(a), (1.1 - 1.0 * lid) * s * sin(a) + 0.02, 0.25 * s)
        tube(m, [p, p + V(0.25 * s * cos(a), 0.3 * s * sin(a), 0)], 0.03 * s, 81, INK)


def bell(m, c, t, ring_=0.0):
    a = 0.5 * sin(25 * t) * ring_
    R = roll(a)
    tube(m, [c + V(0, 0.6, 0), c + V(0, 0.35, 0)], 0.04, 81, "#5a3418")
    blob(m, c + R @ V(0, 0.05, 0), (0.42, 0.38, 0.42), 81, "#f6c337", R, 0.012)
    blob(m, c + R @ V(0, -0.3, 0), (0.5, 0.08, 0.5), 81, "#d9a020", R, 0.012)
    blob(m, c + R @ V(0.12 * sin(25 * t) * ring_, -0.42, 0.1), (0.1,) * 3, 81, "#7a4a2a", edge=0.008)
    if ring_ > 0.05:
        for side in (-1, 1):
            for j in range(3):
                u = (t * 2 + j / 3) % 1
                halo(m, c + V(side * (0.55 + 0.4 * u), 0.0, 0.1), 0.15 + 0.35 * u, "#ffd23a", rot(side * pi / 2), 0.025, 11, -0.8, 0.8)


def mouse(m, base, yaw, t, run=0.0, cry=False, bite=0.0):
    A = rot(yaw)
    bob_ = 0.05 * abs(sin(14 * t)) * run
    b = base + V(0, 0.32 + bob_, 0)
    blob(m, b, (0.32, 0.28, 0.48), 81, "#9aa0aa", A, 0.012)
    hd = b + A @ V(0, 0.12, 0.45 + 0.08 * bite)
    blob(m, hd, (0.24, 0.22, 0.26), 81, "#a9afb8", A, 0.012)
    for sx in (-1, 1):
        blob(m, hd + A @ V(sx * 0.2, 0.22, -0.05), (0.15, 0.15, 0.04), 81, "#f2a0b8", A, 0.01)
    blob(m, hd + A @ V(0, -0.02, 0.27), (0.06, 0.05, 0.05), 81, "#ff6f9a", A, 0.006)
    eyes(m, hd + A @ V(0, 0.08, 0.22), A, 0.9, blink=False)
    if cry:
        for sx in (-1, 1):
            u = (t * 2.4 + 0.5 * (sx > 0)) % 1
            blob(m, hd + A @ V(sx * (0.2 + 0.15 * u), 0.05 - 0.25 * u * u, 0.18), (0.04, 0.055, 0.04), 81, "#7fc8f2", edge=0.006)
    tube(m, [b + A @ V(0, 0, -0.45), b + A @ V(0.2 * sin(8 * t), 0.15, -0.8), b + A @ V(0.1, 0.35, -1.0)], 0.025, 81, "#f2a0b8")
    for sx in (-1, 1):
        for sz in (-1, 1):
            ph = 14 * t + (sx * sz > 0) * pi
            blob(m, base + A @ V(sx * 0.18, 0.05 + 0.05 * max(0, sin(ph)) * run, sz * 0.25 + 0.08 * sin(ph) * run), (0.07, 0.05, 0.09), 81,
                 "#f2a0b8", A, 0.006)


# ---------------------------------------------------------------- worlds
def room(m, o, floor, wall, side):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), floor, edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, -4.8), (13, 7, 0.2), wall, edge=0.0, e=0.4)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 7.5, 7, 2), (0.2, 7, 8), side, edge=0.0, e=0.4)


ISL = K + V(0, 0, -0.45)            # kitchen island
TOP = 1.3
BOARD = K + V(0, TOP + 0.035, -0.5)
ONB = BOARD + V(0.12, 0.25, 0.02)    # the onion on the board (scale 0.6)
TVP = K + V(3.4, 0, -3.3)


def kitchen(m, o):
    room(m, o, "#a8703f", "#c48a3e", "#b27c36")
    # back counter with cabinets and a window
    sbox(m, o + V(-1.2, 0.65, -4.1), (4.2, 0.65, 0.5), "#2a7470", edge=0.012, e=0.3)
    sbox(m, o + V(-1.2, 1.33, -4.1), (4.3, 0.05, 0.55), "#e8e2d4", edge=0.01, e=0.3)
    for i in range(5):
        sbox(m, o + V(-4.6 + 1.7 * i, 0.65, -3.58), (0.75, 0.55, 0.03), "#33827d", edge=0.01, e=0.3)
    for i in range(4):
        sbox(m, o + V(-4.2 + 1.9 * i, 4.6, -4.5), (0.85, 0.6, 0.3), "#2a7470", edge=0.012, e=0.3)
    sbox(m, o + V(-1.2, 3.0, -4.58), (1.1, 0.8, 0.05), "#7fc8f2", edge=0.012, e=0.3)
    for p, q in ((V(-2.3, 2.2, -4.5), V(-0.1, 2.2, -4.5)), (V(-2.3, 3.8, -4.5), V(-0.1, 3.8, -4.5)), (V(-1.2, 2.2, -4.5), V(-1.2, 3.8, -4.5))):
        tube(m, [o + p, o + q], 0.06, 81, "#f2efe6")
    # jars and a pressure cooker on the counter
    for i, col in enumerate(("#e5262f", "#ffd23a", "#2fa84f")):
        c = o + V(-3.6 + 0.5 * i, 1.6, -4.15)
        tube(m, [c + V(0, -0.2, 0), c + V(0, 0.15, 0)], 0.17, 81, col, 0.01)
    tube(m, [o + V(0.6, 1.38, -4.15), o + V(0.6, 1.8, -4.15)], 0.3, 81, "#c9ccd4", 0.012)
    blob(m, o + V(0.6, 1.9, -4.15), (0.12, 0.12, 0.12), 81, INK)
    # island
    sbox(m, ISL + V(0, 0.65, 0), (1.05, 0.65, 0.42), "#2a7470", edge=0.012, e=0.3)
    sbox(m, ISL + V(0, TOP - 0.02, 0), (1.12, 0.04, 0.48), "#e8e2d4", edge=0.01, e=0.3)
    board(m, BOARD)
    # TV corner
    tv(m, TVP)
    sbox(m, o + V(3.4, 4.2, -4.55), (0.5, 0.4, 0.04), "#e23a6a", edge=0.01, e=0.3)
    # plant
    p = o + V(-4.3, 0, -2.4)
    tube(m, [p + V(0, 0.1, 0), p + V(0, 0.8, 0)], 0.4, 81, "#b5562e", 0.012)
    blob(m, p + V(0, 1.5, 0), (0.6, 0.7, 0.5), 81, "#3b8a3a", edge=0.012)


def inside(m, o):
    room(m, o, "#9a4a74", "#c25b8e", "#b44f82")
    # onion layers as big curved stripes on the back wall
    for j in range(6):
        halo(m, o + V(0, -1.0, -4.55), 4.0 + 1.4 * j, "#e290b8" if j % 2 else "#f2c4da", np.eye(3), 0.12, 41, 0.15, pi - 0.15)
    # the wall between the two kinds of bags
    tube(m, [o + V(0, 0.3, -2.0), o + V(0.1, 2.5, -2.0), o + V(-0.05, 4.6, -2.0)], 0.07, 81, "#fbe7f2", 0.01)


def eyeroom(m, o):
    room(m, o, "#3f6fa8", "#4f86c0", "#447ab4")
    for i in range(7):
        blob(m, o + V(-5 + 1.6 * i, 6.6 + 0.3 * sin(i), -4.4), (0.12, 0.12, 0.05), 81, "#ffd23a", edge=0.008)


EYEC = EY + V(0, 3.0, -4.3)
BELL = EY + V(3.0, 4.6, -3.0)


def field(m, o):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), "#6cb33f", edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, -4.8), (13, 7, 0.2), "#7fc8f2", edge=0.0, e=0.4)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 7.5, 7, 2), (0.2, 7, 8), "#78bfe8", edge=0.0, e=0.4)
    blob(m, o + V(3.5, 5.6, -4.5), (0.7, 0.7, 0.05), 81, "#ffd23a", edge=0.012)
    for i in range(5):
        blob(m, o + V(-5 + 2.4 * i, 1.2 + 0.3 * sin(i), -4.3), (1.4, 1.0, 0.5), 81, "#3b8a3a", edge=0.012)
    for i in range(7):                  # rows of soil
        sbox(m, o + V(-4.5 + 1.5 * i, 0.04, -1.0), (0.4, 0.06, 3.5), "#8a5a2a", edge=0.0, e=0.4)


def world(m):
    a = np.linspace(-200, 200, 161)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    kitchen(m, K)
    inside(m, IN)
    eyeroom(m, EY)
    field(m, FD)


# ---------------------------------------------------------------- places
MUMP = K + V(-0.15, 0, -1.3)
PAPAP = K + V(-1.25, 0, 0.6)
HEROP = K + V(1.25, 0, 0.6)
BROP = K + V(0.95, 0, -1.35)
PADK = K + V(2.1, 0, 1.5)
PADTV = TVP + V(-1.0, 0, 1.4)
CPK = K + V(0.3, 0, 1.0)            # hero alone (follow beat), in front of the island
BAGY = IN + V(-1.25, 0, -2.0)
BAGB = IN + V(1.25, 0, -2.0)
INHERO = IN + V(1.35, 0, 1.3)
FON = FD + V(0, 0.35, -0.4)          # onion in the ground (scale 1.2)


# ---------------------------------------------------------------- cameras
def F(p, h, dist, yaw_deg, elev, fov):
    a = V(float(p[0]), float(p[1]) + h, float(p[2]))
    y = np.radians(yaw_deg)
    e = a + V(np.sin(y) * dist, elev, np.cos(y) * dist)
    return e, a, fov


def cam2(name, t0, t1, fr, light="noon", punch=None, creep=0.16, sd=0.16, extra=None):
    e, a, fov = fr
    path = lambda u: e + (a - e) * (creep * u)
    keys = [(t0 - 0.45, e - (a - e) * 0.10, a, fov * 1.12), (t0 + 0.24, path(0.05), a, fov)]
    if punch is not None and t0 + 0.4 < punch < t1 - 0.2:
        u = (punch - t0) / (t1 - t0)
        keys += [(punch - 0.06, path(u), a, fov * (1 - 0.06 * u)), (punch + 0.22, path(u + 0.05), a, fov * 0.86),
                 (t1 + 0.45, path(1.1), a, fov * 0.8)]
    else:
        keys.append((t1 + 0.45, path(1.1), a, fov * 0.9))
    if extra:
        keys = [k for k in keys if k[0] < extra[0][0]] + extra
    keys = [(float(t), tuple(map(float, p)), tuple(map(float, q)), float(f)) for t, p, q, f in keys]
    return Shot(name, t0, keys, light=light, shadow=((float(a[0]), 0, float(a[2])), 14), sd=sd)


OPEN = F(K + V(0, 0, -0.2), 2.0, 9.6, 0, 1.3, 46)
DAY = "noon"
DIM = "dawn"


def build_shots():
    S = []
    add = lambda name, t0, fr, light=DAY, punch=None: S.append((name, t0, fr, light, punch))
    # 1 Mum cuts an onion, the whole house cries / why?
    add("chop", 0.0, OPEN, DAY, Lw(0, 7))
    add("mumcry", Lw(0, 4) - 0.05, F(HEAD(MUMP, mum), -0.75, 5.6, 8, 0.6, 40), DAY, Lw(0, 7))
    add("kyun", Lw(0, 9) - 0.05, F(HEAD(HEROP, hero), -0.35, 5.0, -12, 0.4, 38), DAY, Lw(0, 13))
    # 2 the neighbour walks in, sees everyone crying, garlands the TV
    add("door", L(1) - 0.04, F(K + V(1.0, 0, 0.3), 1.9, 11.5, -12, 1.2, 48), DAY, Lw(1, 2))
    add("dekha", Lw(1, 3) - 0.05, F(HEAD(PADK, pad), -0.4, 5.2, -14, 0.5, 38), DAY, Lw(1, 5))
    add("maala", Lw(1, 6) - 0.05, F(TVP + V(-0.5, 0, 0.6), 1.7, 6.8, -22, 0.6, 44), DAY, Lw(1, 9))
    # 3 her condolence speech / Papa: I'm alive!
    add("speech", L(2) - 0.04, F(HEAD(PADTV, pad), -0.55, 5.6, -24, 0.4, 40), DAY, Lw(2, 2))
    add("zinda", Lw(2, 4) - 0.05, F(HEAD(PAPAP, papa), -0.45, 5.2, 16, 0.5, 38), DAY, Lw(2, 7))
    # 4 you investigate: a whole onion smells of nothing, totally innocent
    add("jaanch", L(3) - 0.04, F(HEROP, 2.0, 6.4, -12, 0.9, 40), DAY, Lw(3, 2))
    add("soongh", Lw(3, 4) - 0.05, F(HEAD(HEROP, hero), -0.3, 4.8, -6, 0.3, 36), DAY, Lw(3, 7))
    add("shareef", Lw(3, 9) - 0.05, F(ONB, 0.05, 2.7, 0, 0.25, 38), DAY, Lw(3, 10))
    # 5 inside: tiny bags, two things kept apart
    add("inside", L(4) - 0.04, F(IN + V(0.45, 0, -0.4), 2.3, 11.0, -4, 1.0, 46), DIM, Lw(4, 5))
    add("bags", Lw(4, 7) - 0.05, F(IN + V(0, 0, -2.0), 2.5, 6.6, 0, 0.3, 46), DIM, Lw(4, 12))
    # 6 the knife: bags burst, the two meet, a gas is born
    add("knife", L(5) - 0.04, F(IN + V(0, 0, -2.0), 3.0, 8.6, 8, 0.6, 46), DIM, Lw(5, 2))
    add("burst", Lw(5, 3) - 0.05, F(IN + V(0, 0, -2.0), 2.5, 6.2, -6, 0.3, 44), DIM, Lw(5, 4))
    add("gas", Lw(5, 9) - 0.05, F(IN + V(0, 2.8, -1.6), 0.0, 7.2, 0, 0.2, 42), DIM, Lw(5, 11))
    # 7 it flies straight to your eye
    add("fly", L(6) - 0.04, F(HEAD(HEROP, hero), -0.3, 5.0, -10, 0.4, 38), DAY, Lw(6, 3))
    add("eye", Lw(6, 4) - 0.05, F(EYEC + V(0, -0.3, 1.0), 0.0, 8.4, 0, 0.3, 48), DIM, Lw(6, 6))
    # 8 eye water + gas = a mild acid; the nerve rings the bell
    add("acid", L(7) - 0.04, F(EYEC + V(0, 0, 0.3), 0.0, 5.4, 10, 0.2, 44), DIM, Lw(7, 6))
    add("nerve", Lw(7, 9) - 0.05, F(BELL + V(-0.6, 0, 0), -0.4, 5.2, -14, 0.2, 42), DIM, Lw(7, 12))
    # 9 the follow joke
    add("page", L(8) - 0.04, F(CPK, 2.3, 7.0, 4, 0.6, 40), DAY, Lw(8, 5))
    add("shok", Lw(8, 11) - 0.05, F(TVP + V(-0.6, 0, 0.4), 1.7, 7.6, -10, 0.8, 44), DAY, Lw(8, 14))
    add("agar", Lw(8, 16) - 0.05, F(CPK, 2.4, 5.4, 6, 0.1, 40), DAY, Lw(8, 19))
    add("stare", Lw(8, 22) - 0.05, F(CPK + V(0.45, 0, -0.2), 1.9, 8.0, 4, -0.1, 42), DAY, None)
    # 10 bell rang: tears on, they wash the gas out
    add("hose", L(9) - 0.04, F(EYEC + V(0, -1.4, 0.8), 0.0, 7.6, 0, 0.4, 48), DIM, Lw(9, 2))
    add("wash", Lw(9, 4) - 0.05, F(HEAD(HEROP, hero), -0.4, 5.2, 10, 0.4, 38), DAY, Lw(9, 9))
    # 11 twist: the onion is not sad, it is fighting
    add("twist", L(10) - 0.04, F(ONB, 0.05, 2.9, 4, 0.25, 38), DAY, Lw(10, 4))
    add("lad", Lw(10, 7) - 0.05, F(ONB, 0.12, 2.5, -14, 0.15, 36), DAY, Lw(10, 10))
    # 12 its weapon against animals that want to eat it
    add("weapon", L(11) - 0.04, F(FON + V(0.5, 0, 0), 0.6, 7.0, 6, 1.0, 46), DAY, Lw(11, 2))
    add("mouse", Lw(11, 4) - 0.05, F(FON + V(0.9, 0, 0.4), 0.4, 6.6, -12, 0.6, 46), DAY, Lw(11, 11))
    # 13 it lost: now it is in every dish, chopped
    add("haar", L(12) - 0.04, F(ONB + V(0.18, 0, 0), 0.32, 3.4, 6, 0.25, 40), DAY, Lw(12, 2))
    add("sabzi", Lw(12, 4) - 0.05, F(K + V(0, 0, -0.3), 1.8, 10.5, 6, 3.0, 48), DAY, Lw(12, 9))
    # 14 tip: sharp thin knife = far fewer drops; fewer tears, not zero
    add("tip", L(13) - 0.04, F(HEAD(MUMP, mum), -0.9, 6.0, 6, 0.5, 40), DAY, Lw(13, 2))
    add("kam", Lw(13, 7) - 0.05, F(BOARD + V(0, 0, -0.3), 0.7, 4.4, 10, 0.7, 42), DAY, Lw(13, 9))
    add("khatam", Lw(13, 12) - 0.05, F(HEAD(MUMP, mum), -0.35, 4.8, -8, 0.3, 38), DAY, Lw(13, 14))
    # 15 the neighbour comes back with samosas: onion inside. Condolence, part two.
    add("samose", L(14) - 0.04, F(K + V(1.0, 0, 0.3), 1.9, 11.5, -12, 1.2, 48), DAY, Lw(14, 4))
    add("andar", Lw(14, 6) - 0.05, F(HEAD(PADK, pad), -0.45, 5.2, -12, 0.4, 38), DAY, Lw(14, 7))
    add("part2", Lw(14, 9) - 0.05, F(K + V(1.0, 0, -0.6), 2.2, 12.5, -16, 1.3, 50), DAY, Lw(14, 11))
    add("back", Le(14, 12) - 0.12, OPEN, DAY, None)
    shots = []
    he, ha, hf = OPEN
    h0 = (he - (ha - he) * 0.10, ha, hf * 1.12)
    h1 = (he + (ha - he) * 0.16 * 0.05, ha, hf)
    for i, (name, t0, fr, light, punch) in enumerate(S):
        t1 = S[i + 1][1] if i + 1 < len(S) else END
        extra = None
        if name == "back":
            extra = [(END - 0.45, *h0), (END + 0.24, *h1)]
        shots.append(cam2(name, t0, t1, fr, light, punch, extra=extra))
    return shots


SHOTS = build_shots()


def SHOT(t):
    best = SHOTS[0].name
    for s in SHOTS:
        if s.start <= t + 1e-6:
            best = s.name
    return best


_STARTS = {}


def n_start(n):
    if n not in _STARTS:
        _STARTS[n] = [s.start for s in SHOTS if s.name == n][0]
    return _STARTS[n]


FL_END = LINES[8][1]          # "karna."


# ---------------------------------------------------------------- acting
def stand(m, t, sp, o, yaw=0.0, expr="neutral", hands=None, talk=0, nod=0.0, turn=0.0, lean=0.0, bob=0.0):
    return P(m, t, sp, o, yaw=yaw, hands=hands, expression=expr, talk=talk, nod=nod, turn=turn, lean=lean, bob=bob, id=sp.name)


def sob(t, k=1.0, ph=0.0):
    return 0.04 * k * abs(sin(7 * t + ph))


def folded(sp, o, yaw=0.0):
    h = hipof(sp, o)
    A = rot(yaw)
    return [h + A @ V(-0.12, 0.75, 0.55), h + A @ V(0.12, 0.75, 0.55)]


def mum_chop(m, t, expr, knife_kind="sharp", speed=7.0, onion_whole=True, cry=True, talk=0):
    h = hipof(mum, MUMP)
    u = abs(sin(speed * t))
    kb = BOARD + V(-0.38, 0.12 + 0.28 * u, 0.12)
    lh = BOARD + V(0.25, 0.22, 0.05)
    hd, _ = stand(m, t, mum, MUMP, 0.0, expr, hands=[kb, lh], nod=0.18, bob=sob(t, 1.0 if cry else 0.0), talk=talk)
    knife(m, kb, roll(-0.25 + 0.25 * u), 0.85, thick=(knife_kind == "dull"))
    onion(m, ONB, 0.6)
    rings(m, BOARD + V(-0.25, 0.04, 0.05), 0.9, 4, 1)
    if cry:
        tears(m, hd, t, big=True)
    return hd


def family(m, t, ex_papa="cry", ex_hero="cry", ex_bro="cry", hero_on=True, papa_on=True, bro_on=True):
    out = {}
    if papa_on:
        h = hipof(papa, PAPAP)
        hd, _ = stand(m, t, papa, PAPAP, 0.35, ex_papa, hands=[h + V(-0.55, 0.45, 0.35), h + V(0.55, 0.8, 0.5)], bob=sob(t, 1, 1), nod=0.12)
        if ex_papa in ("cry", "sad"):
            tears(m, hd, t + 0.3, big=True)
        out["papa"] = hd
    if hero_on:
        hd, _ = stand(m, t, hero, HEROP, -0.35, ex_hero, bob=sob(t, 1, 2), nod=0.1)
        if ex_hero in ("cry", "sad"):
            tears(m, hd, t + 0.6, big=True)
        out["hero"] = hd
    if bro_on:
        hd, _ = stand(m, t, bro, BROP, -0.15, ex_bro, bob=sob(t, 1, 3), nod=0.12)
        if ex_bro in ("cry", "sad"):
            tears(m, hd, t + 0.9)
        out["bro"] = hd
    return out


def stand_eat(m, t, sp, o, yaw, expr, ph):
    """holding a bowl of curry at the chest, the spoon going up beside the face and back"""
    h = hipof(sp, o)
    A = rot(yaw)
    u = 0.5 + 0.5 * sin(4 * t + ph)
    bowl = h + A @ V(-0.2, 0.75, 0.6)
    sp_ = lerp(bowl + A @ V(0.35, 0.15, 0.05), h + A @ V(0.55, 1.45, 0.55), u)
    stand(m, t, sp, o, yaw, expr, hands=[bowl + A @ V(-0.15, -0.05, 0), sp_], nod=0.05 * sin(4 * t + ph))
    blob(m, bowl, (0.26, 0.11, 0.26), 81, "#fbfbf7", A, 0.008)
    blob(m, bowl + V(0, 0.08, 0), (0.22, 0.02, 0.22), 81, "#d8762a")
    rings(m, bowl + V(0, 0.1, 0), 0.6, 3, int(ph * 10))
    tube(m, [sp_, sp_ + A @ V(-0.12, 0.18, 0.05)], 0.02, 81, "#c9ccd4")
    blob(m, sp_ + A @ V(-0.14, 0.21, 0.06), (0.06, 0.03, 0.05), 81, "#c9ccd4")


def kitchen_scene(m, t, n):
    if n in ("chop", "mumcry", "back"):
        mum_chop(m, t, face(t, "cry", [(0.0, 0.5, "content")]) if n == "chop" else "cry")
        family(m, t, face(t, "cry", [(0.0, Lw(0, 6), "worried")]) if n == "chop" else "cry",
               face(t, "cry", [(0.0, Lw(0, 6), "sad")]) if n == "chop" else "cry", bro_on=(n != "mumcry"))
        return
    if n == "kyun":
        hd = family(m, t, "cry", face(t, "cry", [(Lw(0, 13), 90, "confused")]), "cry", papa_on=False, bro_on=False)["hero"]
        qmark(m, hd + V(0.95, 0.3, 0.3), ease(Lw(0, 13) - 0.1, Lw(0, 13) + 0.25, t), s=1.15)
        return
    if n == "door":
        mum_chop(m, t, "cry")
        family(m, t, papa_on=False)
        u = ease(L(1), L(1) + 1.0, t)
        o = PADK + V(lerp(2.2, 0, u), 0, 0)
        run = 1 - ease(L(1) + 0.8, L(1) + 1.0, t)
        h = hipof(pad, o)
        plate_ = False
        hd, _ = P(m, t, pad, o, yaw=lerp(-1.2, -0.4, u), bob=0.05 * abs(sin(12 * t)) * run, expression=face(t, "happy", [(Lw(1, 2), 90, "surprised")]),
                  hands=[h + V(-0.6, 0.4, 0.4), h + V(0.65, 0.4, 0.3)], id="Padosan")
        return
    if n == "dekha":
        h = hipof(pad, PADK)
        k = ease(Lw(1, 4) - 0.1, Lw(1, 4) + 0.2, t)
        stand(m, t, pad, PADK, -0.4, face(t, "surprised", [(Lw(1, 4), 90, "shock")]),
              hands=[lerp(h + V(-0.6, 0.4, 0.4), h + V(-0.35, 1.25, 0.6), k), lerp(h + V(0.6, 0.4, 0.4), h + V(0.35, 1.25, 0.6), k)], lean=-0.1 * k)
        return
    if n in ("maala", "speech"):
        h = hipof(pad, PADTV)
        if n == "maala":
            g = ease(Lw(1, 8), Lw(1, 11) + 0.2, t)
            tv(m, TVP, garland=g, t=t)
            hands = [TVP + V(-0.85, 2.2 - 0.4 * g, 0.1), TVP + V(lerp(-0.6, 0.85, g), 2.25 - 0.3 * sin(pi * g), 0.1)]
            stand(m, t, pad, PADTV, 0.7, face(t, "sad", [(Lw(1, 9), 90, "cry")]), hands=hands, nod=0.1)
            return
        tv(m, TVP, garland=1.0, t=t)
        tk = talk_shape(WORDS, t, line=2) if t < Le(2, 3) + 0.05 else 0
        hd, _ = stand(m, t, pad, PADTV, 0.35, face(t, "sad", [(Lw(2, 2), 90, "cry")]), hands=folded(pad, PADTV, 0.35), talk=tk, nod=0.1)
        tears(m, hd, t)
        return
    if n == "zinda":
        h = hipof(papa, PAPAP)
        tk = talk_shape(WORDS, t, line=2) if t >= Lw(2, 6) - 0.05 else 0
        k = ease(Lw(2, 6) - 0.1, Lw(2, 6) + 0.15, t)
        hd, _ = stand(m, t, papa, PAPAP, 0.35, face(t, "cry", [(Lw(2, 5), Lw(2, 7), "angry"), (Lw(2, 7), 90, "furious")]), talk=tk,
                      hands=[h + V(-0.6, 0.5 + 0.9 * k, 0.4), h + V(0.6, 0.5 + 0.9 * k + 0.1 * sin(12 * t) * k, 0.4)], bob=0.04 * k * abs(sin(10 * t)))
        if t < Lw(2, 5):
            tears(m, hd, t)
        return
    if n in ("jaanch", "soongh"):
        h = hipof(hero, HEROP)
        if n == "jaanch":
            k = ease(L(3), L(3) + 0.5, t)
            oh = lerp(h + V(0.55, 0.4, 0.4), h + V(0.5, 0.95, 0.6), k)
            mg = h + V(-0.5, 0.95 + 0.06 * sin(3 * t), 0.6)
            stand(m, t, hero, HEROP, -0.35, face(t, "thinking", [(Lw(3, 2), 90, "determined")]), hands=[mg, oh], nod=0.15)
            onion(m, oh + V(0.1, 0.18, 0.1), 0.45, rot(-0.35))
            magnifier(m, mg + V(0.05, 0.3, 0.1), rot(-0.35), 0.9)
            return
        k = ease(Lw(3, 4) - 0.2, Lw(3, 5), t)
        oh = lerp(h + V(0.5, 0.95, 0.6), h + V(0.45, 1.35, 0.7), k)
        stand(m, t, hero, HEROP, -0.2, face(t, "determined", [(Lw(3, 6), Lw(3, 7), "thinking"), (Lw(3, 7), 90, "confused")]), hands=[None, oh],
              nod=-0.1 * k)
        onion(m, oh + V(0.12, 0.15, 0.12), 0.42, rot(-0.2))
        if t > Lw(3, 7):
            qmark(m, HEAD(HEROP, hero) + V(-0.9, 0.3, 0.3), ease(Lw(3, 7), Lw(3, 7) + 0.25, t), "#2fa84f", 0.8)
        return
    if n in ("shareef", "twist", "lad", "haar"):
        board(m, BOARD)
        R = rot(0.0)
        if n == "shareef":
            onion(m, ONB, 0.6, R, "innocent", t, look=0.3 * sin(2 * t), halo_=t > Lw(3, 9), blink=(Lw(3, 10) - 0.1 < t < Lw(3, 10)))
        elif n == "twist":
            onion(m, ONB, 0.6, R, face(t, "sad", [(Lw(10, 4), 90, "happy")]) if t < Lw(10, 4) + 0.6 else "happy", t, tear=t < Lw(10, 4),
                  look=-0.4)
        elif n == "lad":
            k = ease(Lw(10, 9) - 0.2, Lw(10, 9) + 0.15, t)
            onion(m, ONB, 0.6, rot(0.15), "angry", t, helmet=k, fists=k, look=0.2)
            if k > 0.5:
                stars(m, ONB + V(0, 0.65, 0), t, 5, 0.35, "#ffd23a")
        else:
            k = ease(L(12) + 0.1, Lw(12, 2), t)
            onion(m, ONB, 0.6, rot(0.1), "sad", t, helmet=1.0, flag=k, look=-0.3, tear=True)
        rings(m, BOARD + V(-0.3, 0.04, 0.05), 0.9, 4, 1)
        knife(m, BOARD + V(-0.45, 0.08, 0.15), rot(0.3), 0.85)
        return
    if n == "fly":
        h = hipof(hero, HEROP)
        hd = HEAD(HEROP, hero)
        k = ease(L(6), Lw(6, 5), t)
        stand(m, t, hero, HEROP, -0.35, face(t, "neutral", [(Lw(6, 5) - 0.1, Lw(6, 7), "squint"), (Lw(6, 7), 90, "cry")]), nod=0.05)
        puffs(m, lerp(hd + V(-1.6, -0.6, 0.6), hd + V(-0.05, 0.08, 0.55), k), 1.0, t, 0.7, R=rot(0.6))
        if t > Lw(6, 7):
            tears(m, hd, t)
        return
    if n in ("page", "agar", "stare"):
        h = hipof(hero, CPK)
        if n == "page":
            hd, _ = stand(m, t, hero, CPK, 0.0, face(t, "happy", [(Lw(8, 5), 90, "excited")]),
                          hands=[h + V(-0.7, 1.0 + 0.15 * abs(sin(4 * t)), 0.5), h + V(0.7, 1.0 + 0.15 * abs(sin(4 * t + 1)), 0.5)])
            for i, (d, s0) in enumerate(((V(-1.0, -0.5, 0.3), Lw(8, 5)), (V(1.0, -0.2, 0.3), Lw(8, 6)), (V(-0.95, 0.45, 0.3), Lw(8, 8)))):
                qmark(m, hd + d + V(0, 0.05 * sin(3 * t + i), 0), ease(s0 - 0.1, s0 + 0.25, t), ["#ffd23a", "#e23a6a", "#2fa84f"][i], 0.75)
            return
        if n == "agar":
            up_ = ease(Lw(8, 16), Lw(8, 16) + 0.35, t)
            shake = 0.3 * sin(13 * t) * ease(Lw(8, 20), Lw(8, 21), t)
            stand(m, t, hero, CPK, 0.0, face(t, "smirk", [(Lw(8, 18), 90, "sly")]), turn=shake, lean=0.2 * up_,
                  hands=[None, h + V(0.55, 0.9 + 0.6 * up_, 0.6)])
            return
        end = FL_END + 0.05
        shake = 0.26 * sin(13 * t) * (1 - ease(end - 0.15, end, t))
        stand(m, t, hero, CPK, 0.0, face(t, "sly", [(end, 90, "neutral"), (end + 0.55, end + 0.65, "blink")]), turn=shake)
        k = ease(end + 0.05, end + 0.45, t)
        if k > 0.01:    # the onion rolls in along the island top and stares too
            c = CPK + V(lerp(2.3, 0.95, k), 0.5, 0.6)
            onion(m, c, 1.2, rot(-0.15) @ roll(-3.0 * (1 - k)), "neutral" if k > 0.9 else None, t, look=-0.2, blink=end + 0.8 < t < end + 0.9)
        return
    if n == "shok":
        tv(m, TVP, garland=1.0, t=t)
        onion(m, TVP + V(-0.35, 1.25, 0.15), 0.45, rot(-0.2), "innocent", t, halo_=True)
        h = hipof(papa, PADTV)
        hd, _ = stand(m, t, papa, TVP + V(-1.35, 0, 0.9), 0.45, face(t, "sad", [(Lw(8, 14), 90, "cry")]), hands=folded(papa, TVP + V(-1.35, 0, 0.9), 0.45),
                      nod=0.2)
        if t > Lw(8, 14):
            tears(m, hd, t)
        return
    if n == "wash":
        hd = HEAD(HEROP, hero)
        stand(m, t, hero, HEROP, -0.35, face(t, "cry", [(Lw(9, 9), 90, "tired")]), nod=0.12, bob=sob(t))
        tears(m, hd, t, 1.2, big=True)
        k = 1 - ease(Lw(9, 7), Lw(9, 11), t)
        for i in range(3):    # little green specks carried down by the tears
            u = (t * 1.4 + i / 3) % 1
            blob(m, hd + V((-1) ** i * (0.55 + 0.3 * u), 0.0 - 0.9 * u, 0.55), (0.06 * k + 0.005,) * 3, 81, "#8fd14f", edge=0.006)
        return
    if n == "sabzi":
        h = hipof(mum, MUMP)
        hd, _ = stand(m, t, mum, MUMP, 0.0, face(t, "excited", [(Lw(12, 9), 90, "laugh")]),
                      hands=[ISL + V(-0.6, TOP + 0.2, -0.1), ISL + V(0.0, TOP + 0.55 + 0.1 * sin(5 * t), 0.0)])
        pot(m, ISL + V(0.3, TOP + 0.27, 0.05), t)
        tube(m, [ISL + V(0.0, TOP + 0.55 + 0.1 * sin(5 * t), 0.0), ISL + V(0.25, TOP + 0.45, 0.05)], 0.03, 81, "#8a5a2a")   # ladle
        stand_eat(m, t, papa, PAPAP, 0.35, face(t, "excited", [(Lw(12, 9), 90, "laugh")]), 0.0)
        stand_eat(m, t, hero, HEROP, -0.35, face(t, "smile", [(Lw(12, 9), 90, "excited")]), 1.3)
        stand_eat(m, t, bro, BROP, -0.15, "laugh", 2.1)
        return
    if n in ("tip", "kam", "khatam"):
        h = hipof(mum, MUMP)
        if n == "tip":
            k = ease(L(13), L(13) + 0.5, t)
            toss = ease(Lw(13, 2), Lw(13, 4), t)
            lh = lerp(h + V(-0.6, 0.6, 0.4), h + V(-0.7, 1.35 + 0.8 * toss, 0.5 - 0.4 * toss), k)
            rh = lerp(h + V(0.6, 0.6, 0.4), h + V(0.7, 1.35, 0.5), k)
            hd, _ = stand(m, t, mum, MUMP, 0.0, face(t, "smirk", [(Lw(13, 2), 90, "determined")]), hands=[lh, rh], nod=0.05 * sin(3 * t))
            knife(m, lh, roll(pi / 2 + 4 * toss), 0.85, thick=True)
            knife(m, rh, roll(pi / 2), 0.85)
            if t > Lw(13, 2):
                stars(m, rh + V(0.05, 0.75, 0.05), t, 4, 0.22)
            return
        if n == "kam":
            mum_chop(m, t, face(t, "content", [(Lw(13, 9), 90, "happy")]), "sharp", 7.0, cry=False)
            drops(m, BOARD + V(0.1, 0.25, 0.05), t, 2, 0.8, "#9fe07a", 0.5)
            return
        hd, _ = stand(m, t, mum, MUMP, 0.0, face(t, "happy", [(Lw(13, 14), 90, "smirk")]),
                      hands=[h + V(-0.65, 0.6 + 0.5 * ease(Lw(13, 14), Lw(13, 15), t), 0.4), h + V(0.65, 0.6 + 0.5 * ease(Lw(13, 14), Lw(13, 15), t), 0.4)],
                      nod=0.05 * sin(3 * t))
        u = ((t - Lw(13, 12)) * 0.6) % 1
        blob(m, hd + V(0.42 + 0.1 * u, 0.0 - 0.4 * u * u, 0.52), (0.06, 0.085, 0.06), 81, "#7fc8f2", edge=0.008)   # one tear only
        return
    if n in ("samose", "andar", "part2"):
        if n == "samose":
            mum_chop(m, t, "content", cry=False)
            family(m, t, "content", "happy", "happy", papa_on=False)
            u = ease(L(14), L(14) + 1.0, t)
            o = PADK + V(lerp(2.2, 0, u), 0, 0)
            run = 1 - ease(L(14) + 0.8, L(14) + 1.0, t)
            h = hipof(pad, o)
            hd, _ = P(m, t, pad, o, yaw=lerp(-1.2, -0.4, u), bob=0.05 * abs(sin(12 * t)) * run, expression=face(t, "happy", [(Lw(14, 4), 90, "excited")]),
                      hands=[h + V(-0.3, 0.75, 0.6), h + V(0.3, 0.75, 0.6)], id="Padosan")
            plate(m, h + V(0, 0.85, 0.7))
            return
        if n == "andar":
            h = hipof(pad, PADK)
            tk = talk_shape(WORDS, t, line=14) if Lw(14, 6) - 0.05 <= t < Le(14, 8) + 0.05 else 0
            stand(m, t, pad, PADK, -0.4, face(t, "happy", [(Lw(14, 6), 90, "smirk")]), talk=tk,
                  hands=[h + V(-0.3, 0.75, 0.6), h + V(0.3, 0.75, 0.6)], nod=0.05 * sin(4 * t))
            plate(m, h + V(0, 0.85, 0.7))
            if t > Lw(14, 7):       # a bitten samosa shows the pink onion inside
                c = h + V(0.0, 1.45, 0.75)
                sbox(m, c, (0.16, 0.13, 0.12), "#e0a03a", roll(0.3), 0.008, e=0.5)
                blob(m, c + V(0.06, 0.05, 0.11), (0.07, 0.05, 0.02), 81, "#e290b8")
            return
        # everyone cries again; garland on the TV; PART 2
        mum_chop(m, t, "cry", cry=True, speed=0.0)
        family(m, t, "cry", "cry", "cry")
        tv(m, TVP, garland=1.0, t=t)
        k = ease(Lw(14, 10), Lw(14, 10) + 0.2, t)
        m.box(K + V(0.4, 3.9, 0.3), V(2.3 * k + 0.01, 0.7 * k + 0.01, 0.08), 50)       # "PART 2"
        h = hipof(pad, PADK)
        hd, _ = stand(m, t, pad, PADK, -0.4, "cry", hands=[h + V(-0.3, 0.75, 0.6), h + V(0.3, 0.75, 0.6)], bob=sob(t))
        plate(m, h + V(0, 0.85, 0.7))
        tears(m, hd, t, big=True)
        return


def inside_scene(m, t, n):
    look = 0.4 * sin(1.5 * t)
    burst = 0.0
    if n in ("burst", "gas"):
        burst = ease(Lw(5, 3) - 0.05, Lw(5, 5), t)
    elif n == "knife":
        burst = ease(Lw(5, 3) - 0.15, Lw(5, 3) + 0.1, t) * 0.3
    for i, (dx, dy) in enumerate(((-0.55, 1.2), (0.45, 1.6), (-0.3, 2.6), (0.55, 3.0), (-0.6, 3.8), (0.3, 4.2))):
        bag(m, BAGY + V(dx, dy, 0.1 * (i % 2)), "#ffd23a", 0.9, burst, t, look)
        bag(m, BAGB + V(-dx, dy, 0.1 * (i % 2)), "#4fa8ff", 0.9, burst, t, -look)
    # the knife
    if n in ("knife", "burst"):
        kd = ease(L(5), Lw(5, 2), t)
        tip = IN + V(0, lerp(8.5, 0.4, kd), -1.8)
        sbox(m, tip + V(0, 2.2, 0), (0.5, 2.2, 0.06), "#dfe5ee", edge=0.012, e=0.35)
        sbox(m, tip + V(0, 4.8, 0), (0.35, 0.5, 0.2), "#6a4220", edge=0.012, e=0.3)
    if n in ("burst", "gas"):
        k = ease(Lw(5, 5), Lw(5, 11), t)
        if n == "burst":
            for i in range(10):       # yellow and blue bits fly to the middle and turn green
                u = ease(Lw(5, 3), Lw(5, 8), t)
                sy = 1 if i % 2 else -1
                p0 = (BAGY if sy < 0 else BAGB) + V(0.4 * sin(i), 1.2 + 0.32 * i, 0.2)
                p1 = IN + V(0.15 * sin(3 * i), 2.6 + 0.12 * cos(2 * i), -1.6)
                col = "#ffd23a" if sy < 0 else "#4fa8ff"
                if u > 0.85:
                    col = "#8fd14f"
                blob(m, lerp(p0, p1, u), (0.09,) * 3, 81, col, edge=0.006)
        puffs(m, IN + V(0, 2.6 + 0.4 * k, -1.4), k, t, 2.2)
    if n == "inside":        # the hero watches with a magnifier
        h = hipof(hero, INHERO)
        mg = h + V(-0.55, 1.05 + 0.05 * sin(3 * t), 0.5)
        stand(m, t, hero, INHERO, -0.7, face(t, "surprised", [(Lw(4, 5), 90, "excited")]), hands=[mg, h + V(0.55, 0.4, 0.35)])
        magnifier(m, mg + V(-0.05, 0.3, 0.1), rot(-0.7), 0.9)


def eye_scene(m, t, n):
    red = 0.0
    lid = 0.0
    if n == "eye":
        k = ease(Lw(6, 4), Lw(6, 7), t)
        puffs(m, lerp(EY + V(-4.0, 4.5, -1.5), EYEC + V(0.2, 0.3, 0.6), k), 1.0, t, 1.6, R=rot(0.4))
        lid = 0.25 * ease(Lw(6, 6), Lw(6, 7), t)
    elif n == "acid":
        puffs(m, EYEC + V(0.2, 0.3, 0.6), 1.0, t, 1.6)
        k = ease(Lw(7, 2), Lw(7, 5), t)
        for i in range(8):        # eye water: blue drops on the surface rise to meet the gas
            a = 2 * pi * i / 8
            blob(m, EYEC + V(1.2 * cos(a) * (1 - 0.6 * k), -0.7 + 0.4 * sin(a) + 1.0 * k, 0.32), (0.12,) * 3, 81, "#7fc8f2", edge=0.008)
        f = ease(Lw(7, 5), Lw(7, 8), t)
        for i in range(10):       # fizz: a mild acid
            u = (t * 1.3 + i / 10) % 1
            blob(m, EYEC + V(0.9 * sin(2.3 * i), -0.3 + 1.4 * u, 0.7), (0.07 * f + 0.005,) * 3, 81, "#ffe36a", edge=0.006)
        red = f
        lid = 0.3 * f
    elif n in ("nerve", "hose"):
        red = 1.0
        lid = 0.4
        puffs(m, EYEC + V(0.2, 0.3, 0.6), 1.0 if n == "nerve" else 1 - ease(Lw(9, 0), Lw(9, 3), t), t, 1.6)
    eyeball(m, EYEC, 1.0, look=0.3 * sin(2 * t), red=red, lid=lid)
    # the nerve: a red wire from the eye to the bell
    pts = [EYEC + V(1.9, 0.4, 0.1)] + [lerp(EYEC + V(1.9, 0.4, 0.1), BELL + V(0, 0.6, 0), u) + V(0, 0.25 * sin(7 * u), 0.15 * sin(9 * u))
                                       for u in np.linspace(0.1, 1, 9)]
    tube(m, pts, 0.06, 81, "#e5262f", 0.008)
    ring_ = 0.0
    if n == "nerve":
        ring_ = ease(Lw(7, 12) - 0.1, Lw(7, 12) + 0.1, t)
        if t > Lw(7, 10):       # a spark runs along the nerve
            u = min(1.0, (t - Lw(7, 10)) / 0.5)
            blob(m, pts[min(int(u * (len(pts) - 1)), len(pts) - 1)], (0.16,) * 3, 81, "#ffd23a", edge=0.008)
    if n == "hose":
        ring_ = 1.0 - ease(Lw(9, 3), Lw(9, 4), t)
        k = ease(L(9), Lw(9, 2) + 0.2, t)
        for sx in (-1, 1):      # tear streams pour from the corners of the eye
            for j in range(9):
                u = (t * 1.6 + j / 9) % 1
                p = EYEC + V(sx * (1.0 + 0.35 * u), -0.7 - 2.3 * u * u, 0.4 + 0.3 * u)
                blob(m, p, (0.14 * k + 0.005, 0.18 * k + 0.005, 0.14 * k + 0.005), 81, "#7fc8f2", edge=0.008)
        blob(m, EY + V(0, 0.02, -2.0), (2.8 * k + 0.01, 0.03, 1.2 * k + 0.01), 81, "#9fd6f6")         # puddle
    bell(m, BELL, t, ring_)


def field_scene(m, t, n):
    c = FON
    for i in range(4):          # leaves on top
        a = -0.5 + 0.33 * i
        tube(m, [c + V(0, 0.4, 0), c + V(0.4 * sin(a), 1.4, 0.1 * cos(a * 3)), c + V(0.6 * sin(a), 1.9, 0.1)], 0.05, 81, "#3b8a3a")
    blob(m, c + V(0, -0.25, 0), (0.75, 0.15, 0.6), 81, "#7a4a2a", edge=0.008)        # soil mound
    if n == "weapon":
        u = ease(L(11), Lw(11, 2), t)
        mo = FD + V(lerp(2.9, 1.4, u), 0, lerp(0.6, 0.3, u))
        bite = ease(Lw(11, 2) - 0.2, Lw(11, 2), t)
        onion(m, c, 1.2, rot(0.25), face(t, "innocent", [(Lw(11, 2) - 0.1, 90, "angry")]), t, look=0.6)
        mouse(m, mo, -pi / 2 - 0.35, t, run=1 - u, bite=bite)
        if t > Lw(11, 2):
            k = ease(Lw(11, 2), Lw(11, 3), t)
            puffs(m, c + V(0.55, 1.0, 0.35), k, t, 0.9)
        return
    u = ease(Lw(11, 6), Lw(11, 11), t)
    mo = FD + V(lerp(1.4, 2.0, u), 0, 0.3 + 0.6 * u)
    onion(m, c, 1.2, rot(0.25), face(t, "angry", [(Lw(11, 8), 90, "happy")]), t, look=0.8, fists=1.0)
    mouse(m, mo, pi / 2 - 0.3, t, run=u, cry=True)
    puffs(m, c + V(0.55 + 0.6 * u, 1.0, 0.35 + 0.3 * u), 1.0 - 0.6 * u, t, 0.9)


ZONE = {}
for z, names in {"kitchen": "chop mumcry kyun door dekha maala speech zinda jaanch soongh shareef fly page shok agar stare wash twist lad haar sabzi tip kam "
                            "khatam samose andar part2 back",
                 "inside": "inside bags knife burst gas",
                 "eye": "eye acid nerve hose",
                 "field": "weapon mouse"}.items():
    for nm in names.split():
        ZONE[nm] = z


def animate(m, t):
    n = getattr(m, "shot", None) or SHOT(t)
    {"kitchen": kitchen_scene, "inside": inside_scene, "eye": eye_scene, "field": field_scene}[ZONE[n]](m, t, n)


CUES = [
    (0.15, "click"), (Lw(0, 7), "thump"), (Lw(0, 13), "chime"),
    (L(1), "step"), (Lw(1, 4), "crack"), (Lw(1, 9), "chime"), (Lw(2, 2), "pass"), (Lw(2, 7), "thump"),
    (Lw(3, 2), "click"), (Lw(3, 7), "pass"), (Lw(3, 9), "chime"),
    (L(4), "pass"), (Lw(4, 5), "click"), (Lw(4, 12), "click"),
    (L(5), "pass"), (Lw(5, 2), "crack"), (Lw(5, 4), "rumble"), (Lw(5, 11), "chime"),
    (L(6), "pass"), (Lw(6, 6), "thump"), (Lw(7, 6), "pass"), (Lw(7, 12), "chime"),
    (Lw(8, 5), "chime"), (Lw(8, 14), "click"), (Lw(8, 20), "pass"), (FL_END + 0.1, "click"),
    (L(9), "rumble"), (Lw(9, 9), "pass"), (Lw(10, 4), "click"), (Lw(10, 9), "crack"),
    (Lw(11, 2), "thump"), (Lw(11, 6), "pass"), (Lw(12, 2), "pass"), (Lw(12, 9), "chime"),
    (Lw(13, 2), "click"), (Lw(13, 9), "click"), (Lw(13, 14), "chime"),
    (L(14), "step"), (Lw(14, 7), "click"), (Lw(14, 11), "thump"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES, signs=("ONION", "PART 2", "OK"))

"""Sachchi Kahaani #32 (Aisa Kyun? #5): Paani mein ungliyan sikud kyun jaati hain? (why do fingers wrinkle in water?)
Animation engine + our bean cast. Built from sk31's scene.py (F(), cam2(), face(), sbox(), eyes(), brain(), shot name from the renderer).
New: bighand() (close-up hand with wrinkling fingertips, one finger can be 'unplugged'), raisin(), sponge(), skin slab with shrinking
blood vessels, tyre(), marbles/bowls, car costume, pushpin, balloon-hero thought."""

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
WORDS = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
LINES = json.loads((HERE / "lines.json").read_text())
END = round(LINES[-1][1] + 0.45, 2)


def Lw(line, k):
    return [w for w in WORDS if w["line"] == line][k]["s"]


def Le(line, k):
    return [w for w in WORDS if w["line"] == line][k]["e"]


def L(i):
    return LINES[i][0]



BA = V(0, 0, 0)            # bathroom
HN = V(60, 0, 0)           # close-up table: the big hand
IN = V(-60, 0, 0)          # inside the skin
BRR = V(0, 0, 60)          # brain room
LB = V(60, 0, 60)          # lab (marbles)
L2 = V(-60, 0, 60)         # second lab
RD = V(0, 0, -60)          # rainy road

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#ff8a1a", hair="spiky", haircol="#1f1716", scarf="#fbfbf7", buttons="", collar="", tall=0.95, fat=0.96)
didi = B("Didi", "#d63a8a", hair="long", haircol="#24140e", bindi=True, earrings=True, buttons="", collar="", tall=0.92, fat=1.02)
sci = B("Scientist", "#fbfbf7", hair="balding", haircol="#8a8f98", glasses=True, tie="#e5262f", buttons="", tall=1.02, fat=1.15)
v1 = B("Vol1", "#2a6fe0", hat="peaked", hatcol="#ffd23a", buttons="", collar="", tall=1.0, fat=0.9)
v2 = B("Vol2", "#3bbf5a", hair="bun", haircol="#5a3418", buttons="", collar="", earrings=True, tall=0.88, fat=1.12)
sci2 = B("Sci2", "#1f8f8a", hat="flat", hatcol="#3a2a22", beard="full", beardcol="#2a1a12", glasses=True, buttons="", tall=1.05, fat=1.0)
CAST = (hero, didi, sci, v1, v2, sci2)

INK = "#24242c"
SKIN = "#fdf1e2"
P = pose
HEAD = lambda o, sp: o + V(0, LEG * sp.tall + 1.67, 0)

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



def mixc(a, b, k):
    a = np.array([int(a[i:i + 2], 16) for i in (1, 3, 5)], float)
    b = np.array([int(b[i:i + 2], 16) for i in (1, 3, 5)], float)
    c = np.clip(a + (b - a) * float(np.clip(k, 0, 1)), 0, 255).astype(int)
    return "#%02x%02x%02x" % tuple(c)



def brain(m, c, heat, t, mood="tired", s=1.0, cool=0.0):
    """cartoon brain on a stand; heat 0..1 = red + sweat, cool = blue air hitting it"""
    col = mixc("#e8b4be", "#f06a5a", heat)
    tube(m, [c + V(0, -1.6 * s, 0), c + V(0, -0.7 * s, 0)], 0.12 * s, 81, "#9aa0aa", 0.01)
    blob(m, c + V(0, -1.62 * s, 0), (0.5 * s, 0.06 * s, 0.4 * s), 81, "#9aa0aa", edge=0.01)
    fold = mixc("#a8607a", "#a82a2a", heat)
    blob(m, c + V(0.0, 0.05 * s, 0), (0.95 * s, 0.62 * s, 0.6 * s), 81, col, edge=0.014)            # main brain (side view)
    for i in range(8):                                                                             # bumpy cloud outline
        a = pi * (0.05 + 0.9 * i / 7)
        blob(m, c + V(0.78 * s * cos(a), 0.05 * s + 0.5 * s * sin(a), 0), (0.3 * s, 0.26 * s, 0.5 * s), 81, col, edge=0.014)
    blob(m, c + V(0.55 * s, -0.45 * s, -0.1 * s), (0.34 * s, 0.2 * s, 0.4 * s), 81, mixc("#d89aa6", "#e05a4a", heat), edge=0.012)   # cerebellum
    for j in range(4):           # wavy folds across the front
        y = (0.55 - 0.26 * j) * s
        w = (0.75 - 0.08 * abs(j - 1.5)) * s
        tube(m, [c + V(x, y + 0.07 * s * sin(9 * x / s + j), 0.62 * s - 0.25 * (x / s) ** 2 * s) for x in np.linspace(-w, w, 14)], 0.035 * s, 81, fold)
    for x in (-0.45, 0.1, 0.5):
        tube(m, [c + V(x * s, 0.62 * s, 0.45 * s), c + V((x + 0.08) * s, 0.4 * s, 0.6 * s)], 0.035 * s, 81, fold)
    fc = c + V(-0.1 * s, -0.12 * s, 0.66 * s)
    eyes(m, fc, np.eye(3), 2.2 * s, look=0.2 * sin(2 * t), blink=(mood == "sleep"))
    a = np.linspace(-1.0, 1.0, 9)
    if mood == "happy":
        mouth = [fc + V(0.14 * s * sin(u), -0.2 * s - 0.06 * s * cos(u), 0.02) for u in a]
    elif mood == "hot":
        mouth = [fc + V(0.14 * s * sin(u), -0.26 * s + 0.04 * s * cos(u) + 0.015 * s * sin(9 * t + 3 * u), 0.02) for u in a]
    else:
        mouth = [fc + V(0.12 * s * sin(u), -0.24 * s, 0.02) for u in a]
    tube(m, mouth, 0.028 * s, 81, INK)
    if heat > 0.3:               # sweat drops and heat wiggles
        for i in range(3):
            u = (t * 1.5 + i / 3) % 1
            blob(m, c + V((-0.7 + 0.7 * i) * s, (0.5 - 0.6 * u) * s, 0.62 * s), (0.06 * s, 0.085 * s, 0.05 * s), 81, "#7fc8f2", edge=0.006)
        for i in range(3):
            x = (-0.5 + 0.5 * i) * s
            tube(m, [c + V(x + 0.07 * s * sin(8 * u + 6 * t), (0.75 + 0.15 * u) * s, 0) for u in np.linspace(0, 3, 10)], 0.025 * s, 81,
                 "#ff8a3a")
    if cool > 0.02:              # blue cool air lines falling on it
        for i in range(5):
            u = (t * 1.2 + i / 5) % 1
            x = (-0.8 + 0.4 * i) * s
            tube(m, [c + V(x + 0.08 * s * sin(6 * v + 4 * t), (2.1 - 1.2 * u - 0.3 * v) * s, 0.4 * s) for v in np.linspace(0, 1, 6)],
                 0.03 * s * cool, 81, "#8fd8ff")



def table(m, c, w=1.4):
    sbox(m, c + V(0, 1.05, 0), (w, 0.05, 0.5), "#e8e2d4", edge=0.01, e=0.3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tube(m, [c + V(sx * (w - 0.1), 0.02, sz * 0.4), c + V(sx * (w - 0.1), 1.02, sz * 0.4)], 0.04, 81, "#9aa0aa")



def clipboard(m, c, R=np.eye(3), s=1.0, tick=0.0):
    sbox(m, c, (0.3 * s, 0.4 * s, 0.02 * s), "#8a5a2a", R, 0.008, e=0.3)
    sbox(m, c + R @ V(0, -0.02 * s, 0.025 * s), (0.25 * s, 0.33 * s, 0.006 * s), "#fbf6e8", R, 0.004, e=0.3)
    for i in range(4):
        tube(m, [c + R @ V(-0.17 * s, (0.2 - 0.11 * i) * s, 0.035 * s), c + R @ V(0.1 * s, (0.2 - 0.11 * i) * s, 0.035 * s)], 0.01 * s, 81, "#9aa0aa")
    if tick > 0.05:
        tube(m, [c + R @ V(0.12 * s, -0.08 * s, 0.04 * s), c + R @ V(0.12 * s + 0.08 * s * tick, -0.17 * s, 0.04 * s)], 0.02 * s, 81, "#e5262f")
        tube(m, [c + R @ V(0.2 * s, -0.08 * s, 0.04 * s), c + R @ V(0.2 * s - 0.08 * s * tick, -0.17 * s, 0.04 * s)], 0.02 * s, 81, "#e5262f")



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




# ---------------------------------------------------------------- props
def bighand(m, c, s=1.0, w=0.0, dead=None, t=0.0, sleeve="#ff8a1a", drops=0.0, R=np.eye(3)):
    """close-up hand, palm to the camera (+z), fingers up. w 0..1 = wrinkled fingertips (raisin). dead = finger index (0..3)
    whose nerve cable is unplugged: it stays smooth."""
    sk = SKIN
    sbox(m, c, (0.42 * s, 0.42 * s, 0.13 * s), sk, R, 0.014, e=0.35)                          # palm
    tube(m, [c + R @ V(0.08 * s, -0.4 * s, -0.02 * s), c + R @ V(0.25 * s, -1.9 * s, -0.3 * s)], 0.3 * s, 81, sleeve, 0.014)
    blob(m, c + R @ V(0.03 * s, -0.48 * s, 0), (0.36 * s, 0.12 * s, 0.17 * s), 81, mixc(sleeve, "#ffffff", 0.25), R, 0.01)  # cuff
    L_ = (0.74, 0.86, 0.8, 0.62)
    for i, x in enumerate((-0.31, -0.105, 0.105, 0.31)):
        b = c + R @ V(x * s, 0.36 * s, 0)
        tip = b + R @ V(0.04 * x * s, L_[i] * s, 0)
        ww = 0.0 if i == dead else w
        col = mixc(sk, "#efd2dc", ww)
        tube(m, [b, lerp(b, tip, 0.5) + R @ V(0, 0, 0.01 * s), tip], 0.1 * s, 81, col, 0.012)
        blob(m, tip, (0.1 * s, 0.1 * s, 0.1 * s), 81, col, R, 0.012)
        if ww > 0.04:          # wrinkle arcs across the fingertip pad
            for j in range(5):
                y = (0.42 + 0.11 * j) * L_[i] / 0.8
                if y > L_[i] + 0.02:
                    continue
                pts = []
                for u in np.linspace(-0.8, 0.8, 9):
                    pts.append(b + R @ V(0.04 * x * s * y / L_[i] + 0.095 * s * u,
                                         y * s + 0.025 * s * ww * sin(7 * u + 2 * j + i),
                                         0.095 * s * np.sqrt(max(0.0, 1 - u * u)) + 0.008 * s))
                tube(m, pts, 0.011 * s * (0.4 + 0.6 * ww), 81, "#8a5a6a")
        if i == dead:          # yellow nerve cable from the finger, unplugged
            cb = lerp(b, tip, 0.35) + R @ V(0, 0, 0.11 * s)
            blob(m, cb, (0.06 * s, 0.06 * s, 0.03 * s), 81, "#ffd23a", R, 0.006)
            tube(m, [lerp(b, tip, 0.55) + R @ V(-0.045 * s, 0, 0.1 * s), lerp(b, tip, 0.92) + R @ V(-0.045 * s, 0, 0.09 * s)], 0.022 * s, 81, "#ffffff")
            pl = cb + R @ V(0.15 * s, -0.75 * s, 0.25 * s)
            tube(m, [cb, cb + R @ V(0.1 * s, -0.35 * s, 0.22 * s), pl], 0.035 * s, 81, "#ffd23a", 0.008)
            sbox(m, pl + R @ V(0, -0.06 * s, 0), (0.07 * s, 0.09 * s, 0.07 * s), "#3a3d44", R, 0.006, e=0.3)
            for sx in (-1, 1):
                tube(m, [pl + R @ V(sx * 0.025 * s, -0.15 * s, 0), pl + R @ V(sx * 0.025 * s, -0.25 * s, 0)], 0.012 * s, 81, "#c9ccd4")
            so = pl + R @ V(0.05 * s, -0.6 * s, 0.05 * s)                                         # the socket it came out of
            sbox(m, so, (0.11 * s, 0.11 * s, 0.05 * s), "#fbfbf7", R, 0.006, e=0.3)
            tube(m, [so + R @ V(0, -0.1 * s, 0), so + R @ V(0.2 * s, -1.2 * s, -0.2 * s)], 0.035 * s, 81, "#ffd23a", 0.008)
    th = c + R @ V(0.4 * s, -0.08 * s, 0.02 * s)
    tube(m, [th, th + R @ V(0.22 * s, 0.18 * s, 0.03 * s), th + R @ V(0.3 * s, 0.38 * s, 0.04 * s)], 0.1 * s, 81, sk, 0.012)
    if drops > 0.02:
        for j in range(5):
            u = (t * 1.3 + j / 5) % 1
            blob(m, c + R @ V((-0.35 + 0.17 * j) * s, (1.0 - 1.4 * u) * s, 0.16 * s), (0.04 * s, 0.055 * s, 0.04 * s), 81, "#7fc8f2", R, 0.006)


def raisin(m, c, s=1.0, eyes_on=False, blink=False, look=0.0, R=np.eye(3), roll_=0.0):
    Rr = R @ roll(roll_)
    blob(m, c, (0.34 * s, 0.25 * s, 0.26 * s), 81, "#7a4226", Rr, 0.014)
    for j in range(5):
        a = np.linspace(-1.0, 1.0, 8)
        tube(m, [c + Rr @ V(0.3 * s * u, (-0.15 + 0.08 * j) * s + 0.03 * s * sin(5 * u + j), 0.22 * s * np.sqrt(max(0, 1 - u * u)) + 0.02 * s)
                 for u in a], 0.016 * s, 81, "#3e1e10")
    if eyes_on:
        eyes(m, c + R @ V(0, 0.08 * s, 0.25 * s), R, 1.6 * s, look=look, blink=blink)


def sponge(m, c, k=0.0, R=np.eye(3), eyes_on=False):
    s = 1.0 + 0.55 * k
    col = mixc("#ffd23a", "#f0b81a", k)
    sbox(m, c + V(0, 0.22 * s, 0), (0.42 * s, 0.22 * s, 0.28 * s), col, R, 0.012, e=0.4)
    for i in range(6):
        x = (-0.28 + 0.11 * i) * s
        y = (0.12 + 0.18 * ((i * 7) % 3) / 2) * s
        blob(m, c + R @ V(x, y + 0.04 * s, 0.28 * s), (0.035 * s, 0.03 * s, 0.01 * s), 81, "#c98a10", R)
    if eyes_on:
        eyes(m, c + R @ V(0, 0.32 * s, 0.29 * s), R, 1.2)


def bowl(m, c, s=1.0, water=True, col="#e8eef4"):
    blob(m, c + V(0, 0.12 * s, 0), (0.55 * s, 0.16 * s, 0.42 * s), 81, col, edge=0.012)
    if water:
        blob(m, c + V(0, 0.24 * s, 0), (0.47 * s, 0.03 * s, 0.35 * s), 81, "#6fc8f0", edge=0.006)


MCOL = ("#e5262f", "#2a6fe0", "#2fa84f", "#ffd23a", "#ff7a1a", "#a64fd0")


def marbles(m, c, n, s=1.0, seed=0):
    for i in range(int(n)):
        a = 2.4 * i + seed
        r = 0.08 + 0.05 * (i % 3)
        blob(m, c + V(r * cos(a) * s, 0.06 * s + 0.035 * (i // 5) * s, r * 0.7 * sin(a) * s), (0.055 * s,) * 3, 81, MCOL[(i + seed) % 6], edge=0.006)


def tyre(m, c, R=np.eye(3), t=0.0, spin=0.0, s=1.0, tread=True):
    halo(m, c, 0.62 * s, "#2a2a30", R, 0.27 * s, 33)
    sbox(m, c, (0.36 * s, 0.36 * s, 0.1 * s), "#b9bec8", R, 0.01, e=0.5)
    blob(m, c + R @ V(0, 0, 0.11 * s), (0.1 * s, 0.1 * s, 0.03 * s), 81, "#6a6f78", R)
    for j in range(5):
        a = spin * t + 2 * pi * j / 5
        tube(m, [c + R @ V(0.1 * s * cos(a), 0.1 * s * sin(a), 0.12 * s), c + R @ V(0.3 * s * cos(a), 0.3 * s * sin(a), 0.12 * s)], 0.03 * s, 81,
             "#8a8f98")
    if tread:
        for j in range(18):
            a = spin * t + 2 * pi * j / 18
            for sz in (-1, 1):
                p = c + R @ V(0.89 * s * cos(a), 0.89 * s * sin(a), sz * 0.09 * s)
                Rt = R @ roll(a + sz * 0.5)
                sbox(m, p, (0.035 * s, 0.07 * s, 0.07 * s), "#3c3c44", Rt, 0.004, e=0.4)


def pushpin(m, head, d=V(-1, 0, 0), s=1.0, col="#e5262f"):
    d = unit(d)
    blob(m, head, (0.13 * s,) * 3, 81, col, edge=0.01)
    blob(m, head + d * 0.13 * s, (0.09 * s,) * 3, 81, col, edge=0.008)
    tube(m, [head + d * 0.2 * s, head + d * 0.75 * s], 0.02 * s, 81, "#d8dce4", 0.004)


def balloon(m, c, k, t, pop=0.0):
    """Didi's thought: you as a swollen balloon"""
    if k < 0.02:
        return
    if pop > 0.5:
        stars(m, c, t, 7, 0.8 * k, "#ffd23a")
        for i in range(6):
            a = 2 * pi * i / 6
            blob(m, c + V(0.9 * cos(a), 0.9 * sin(a), 0.1), (0.12, 0.07, 0.03), 81, "#ff8a1a", rot(a), 0.006)
        return
    r = 0.62 * k * (1 + 0.04 * sin(9 * t))
    blob(m, c, (r, r * 1.08, r * 0.9), 81, "#ff8a1a", edge=0.014)
    eyes(m, c + V(0, 0.12 * r, 0.85 * r), np.eye(3), 1.5 * k, look=0.3)
    a = np.linspace(-0.8, 0.8, 7)
    tube(m, [c + V(0.18 * r * sin(u), -0.25 * r - 0.06 * r * cos(u), 0.88 * r) for u in a], 0.02, 81, INK)
    for j in range(5):
        x = (-0.4 + 0.2 * j) * r
        tube(m, [c + V(x, 0.95 * r, 0.1), c + V(x * 1.3, 1.2 * r, 0.1)], 0.05 * k, 81, "#1f1716")
    tube(m, [c + V(0, -1.05 * r, 0), c + V(0.1, -1.6 * r, 0), c + V(-0.05, -2.0 * r, 0)], 0.012, 81, INK)


def thought(m, frm, to, k):
    if k < 0.02:
        return
    for i, u in enumerate((0.25, 0.5)):
        blob(m, lerp(frm, to, u), ((0.07 + 0.04 * i) * k,) * 3, 81, "#fbfbf7", edge=0.008)


def bucket(m, c, mug=True):
    tube(m, [c + V(0, 0.02, 0), c + V(0, 0.75, 0)], 0.42, 81, "#2a6fe0", 0.012)
    blob(m, c + V(0, 0.73, 0), (0.37, 0.025, 0.37), 81, "#6fc8f0")
    halo(m, c + V(0, 0.76, 0), 0.43, "#1f55b8", rot(0) @ tilt(pi / 2), 0.03, 25)
    if mug:
        mc = c + V(0.75, 0.0, 0.25)
        tube(m, [mc + V(0, 0.02, 0), mc + V(0, 0.32, 0)], 0.15, 81, "#e5262f", 0.01)
        halo(m, mc + V(0.18, 0.17, 0), 0.09, "#e5262f", np.eye(3), 0.025, 13)


def mug_in_hand(m, hand, tip=0.0, t=0.0):
    R = roll(-1.6 * tip)
    tube(m, [hand + R @ V(0, -0.15, 0.05), hand + R @ V(0, 0.15, 0.05)], 0.15, 81, "#e5262f", 0.01)
    if tip > 0.5:
        for j in range(6):
            u = (t * 2.0 + j / 6) % 1
            blob(m, hand + R @ V(0, 0.2, 0.05) + V(-0.15 * u, -0.9 * u, 0.0), (0.05, 0.08, 0.05), 81, "#7fc8f2", edge=0.006)


def stick(m, hand, k=1.0):
    if k < 0.02:
        return
    tube(m, [hand + V(0, -1.3, 0.05), hand + V(0, 0.05, 0), hand + V(-0.18, 0.2, 0), hand + V(-0.3, 0.08, 0)], 0.045, 81, "#8a4a24", 0.008)


def stopwatch(m, c, t, run=True, R=np.eye(3), s=1.0):
    blob(m, c, (0.2 * s, 0.2 * s, 0.06 * s), 81, "#fbfbf7", R, 0.01)
    halo(m, c, 0.2 * s, "#e5262f", R, 0.03 * s, 25)
    blob(m, c + R @ V(0, 0.25 * s, 0), (0.05 * s, 0.05 * s, 0.05 * s), 81, "#e5262f", R)
    a = (6 * t if run else 1.0)
    tube(m, [c + R @ V(0, 0, 0.065 * s), c + R @ V(0.15 * s * sin(a), 0.15 * s * cos(a), 0.065 * s)], 0.015 * s, 81, INK)


def rain(m, o, t, w=6.0, n=36, h=6.0, zc=0.0):
    for i in range(n):
        x = ((i * 0.618) % 1 - 0.5) * 2 * w
        z = ((i * 0.377) % 1 - 0.5) * 3.0 + zc
        u = (t * 1.6 + (i * 0.731) % 1) % 1
        p = o + V(x, h * (1 - u), z)
        tube(m, [p, p + V(-0.03, -0.35, 0)], 0.018, 81, "#a8dcff")


def car_costume(m, hip, t, yaw=0.0):
    A = rot(yaw)
    c = hip + V(0, -0.05, 0)
    sbox(m, c, (0.95, 0.32, 0.62), "#e5262f", A, 0.014, e=0.3)
    sbox(m, c + A @ V(0, 0.36, 0.42), (0.6, 0.18, 0.03), "#9fe0ff", A @ tilt(-0.5), 0.01, e=0.3)
    for sx in (-1, 1):
        blob(m, c + A @ V(sx * 0.6, 0.05, 0.63), (0.12, 0.1, 0.04), 81, "#ffe36a", A, 0.008)
        for sz in (-1, 1):
            tyre(m, c + A @ V(sx * 1.0, -0.32, sz * 0.38), A @ rot(pi / 2), t, -4.0, 0.36)
    halo(m, c + A @ V(0, 0.45, 0.25), 0.3, "#24242c", A @ tilt(1.1), 0.04, 21)        # steering wheel


# ---------------------------------------------------------------- sets
def room(m, o, floor, wall, side, zb=-4.8):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), floor, edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, zb), (13, 7, 0.2), wall, edge=0.0, e=0.4)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 7.5, 7, 2), (0.2, 7, 8), side, edge=0.0, e=0.4)


DOORX = 2.4


def bathroom(m, o):
    room(m, o, "#8a5232", "#3c7e86", "#44848a")
    for i in range(12):                     # tile lines
        tube(m, [o + V(-7, 0.6 * i + 0.3, -4.58), o + V(7, 0.6 * i + 0.3, -4.58)], 0.012, 81, "#7cc0c2")
    for i in range(22):
        tube(m, [o + V(-6.3 + 0.6 * i, 0.0, -4.58), o + V(-6.3 + 0.6 * i, 7.0, -4.58)], 0.012, 81, "#7cc0c2")
    # tap and pipe
    tube(m, [o + V(-1.1, 1.4, -4.55), o + V(-1.1, 1.4, -4.2), o + V(-1.1, 1.22, -4.1)], 0.06, 81, "#c9ccd4", 0.008)
    blob(m, o + V(-1.1, 1.52, -4.45), (0.1, 0.05, 0.1), 81, "#e5262f")
    bucket(m, o + V(-1.1, 0, -3.6), mug=False)
    # door frame on the back wall + pink door ajar
    sbox(m, o + V(DOORX, 1.9, -4.62), (0.75, 1.95, 0.05), "#3a2418", edge=0.0, e=0.4)
    sbox(m, o + V(DOORX + 0.62, 1.9, -4.3), (0.08, 1.85, 0.4), "#e07aa0", rot(0.9), 0.01, e=0.3)
    # shelf with bottles, towel, small window
    sbox(m, o + V(-3.2, 2.6, -4.45), (0.9, 0.05, 0.2), "#fbfbf7", edge=0.008, e=0.3)
    for i, col in enumerate(("#ffd23a", "#e23a6a", "#2fa84f", "#7a4fd0")):
        tube(m, [o + V(-3.85 + 0.42 * i, 2.66, -4.42), o + V(-3.85 + 0.42 * i, 2.95 + 0.1 * (i % 2), -4.42)], 0.1, 81, col, 0.008)
    tube(m, [o + V(-4.8, 3.2, -4.5), o + V(-3.6, 3.2, -4.5)], 0.03, 81, "#c9ccd4")
    sbox(m, o + V(-4.2, 2.7, -4.45), (0.5, 0.5, 0.04), "#ffb43a", edge=0.008, e=0.3)
    sbox(m, o + V(0.6, 4.4, -4.6), (0.7, 0.45, 0.05), "#bfe8ff", edge=0.01, e=0.3)
    blob(m, o + V(0, 0.03, 0.4), (1.6, 0.02, 1.0), 81, "#d89848")          # bath mat


def handset(m, o):
    sbox(m, o + V(0, -0.02, 0), (10, 0.04, 10), "#8a5232", edge=0.0, e=0.4)
    sbox(m, o + V(0, 5, -3.2), (10, 5, 0.2), "#3c7e86", edge=0.0, e=0.4)
    for i in range(9):
        tube(m, [o + V(-6, 0.6 * i + 0.3, -2.98), o + V(6, 0.6 * i + 0.3, -2.98)], 0.012, 81, "#7cc0c2")
    for i in range(20):
        tube(m, [o + V(-5.7 + 0.6 * i, 0.0, -2.98), o + V(-5.7 + 0.6 * i, 6.0, -2.98)], 0.012, 81, "#7cc0c2")
    sbox(m, o + V(0, 0.85, -0.2), (2.4, 0.06, 1.1), "#d89848", edge=0.01, e=0.3)          # counter top
    sbox(m, o + V(0, 0.4, -0.2), (2.3, 0.4, 1.0), "#b07040", edge=0.01, e=0.3)


def inside(m, o):
    room(m, o, "#8a4a50", "#b86a78", "#a85e6c")
    for j in range(4):
        halo(m, o + V(0, -1.0, -4.55), 4.8 + 1.2 * j, "#d48a98" if j % 2 else "#e6aab4", np.eye(3), 0.1, 41, 0.15, pi - 0.15)


def brainroom(m, o):
    room(m, o, "#8a5060", "#a86a88", "#9c6080")
    for j in range(5):
        halo(m, o + V(0, -1.0, -4.55), 4.5 + 1.3 * j, "#c88aa8" if j % 2 else "#d8a4bc", np.eye(3), 0.1, 41, 0.15, pi - 0.15)


def lab(m, o, wall="#c8a870", side="#bc9c68"):
    room(m, o, "#7a6250", wall, side)
    for i in range(3):
        sbox(m, o + V(-3.5 + 3.5 * i, 4.2, -4.55), (0.9, 0.5, 0.05), "#fbfbf7", edge=0.01, e=0.3)
        for j in range(3):
            tube(m, [o + V(-4.1 + 3.5 * i, 4.4 - 0.2 * j, -4.48), o + V(-2.9 + 3.5 * i - 0.3 * j, 4.4 - 0.2 * j, -4.48)], 0.02, 81, "#9aa0aa")
    sbox(m, o + V(0, 1.02, -0.6), (2.2, 0.05, 0.6), "#e8e2d4", edge=0.01, e=0.3)          # long lab table, top 1.07
    for sx in (-1, 1):
        for sz in (-1, 1):
            tube(m, [o + V(sx * 2.05, 0.02, -0.6 + sz * 0.45), o + V(sx * 2.05, 1.0, -0.6 + sz * 0.45)], 0.05, 81, "#9aa0aa")


def road(m, o):
    sbox(m, o + V(0, -0.02, 0), (16, 0.04, 16), "#4a5464", edge=0.0, e=0.4)
    for i in range(5):
        sbox(m, o + V(-6 + 3 * i, 0.01, 1.2), (0.6, 0.02, 0.08), "#e8e2d4", edge=0.0, e=0.4)
    for i, (col, hgt) in enumerate((("#e07a3a", 5.0), ("#ffd23a", 6.5), ("#3bbf9a", 5.5), ("#e23a6a", 7.0), ("#2a6fe0", 6.0))):
        sbox(m, o + V(-6 + 3 * i, hgt / 2, -5.5), (1.45, hgt / 2, 1.0), col, edge=0.014, e=0.3)
        for j in range(2):
            sbox(m, o + V(-6.5 + 3 * i + 1.0 * j, hgt - 1.3, -4.48), (0.3, 0.35, 0.03), "#bfe8ff", edge=0.008, e=0.3)
    for i in range(6):
        blob(m, o + V(-4 + 1.7 * i, 0.02, 0.4 + 0.6 * sin(i)), (0.5, 0.01, 0.25), 81, "#7a9ab8")      # puddles


def world(m):
    a = np.linspace(-200, 200, 161)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    bathroom(m, BA)
    handset(m, HN)
    inside(m, IN)
    brainroom(m, BRR)
    lab(m, LB)
    lab(m, L2, "#8aa4c0", "#7e98b4")
    road(m, RD)


def slab(m, c, k=0.0, w=0.0, t=0.0, s=1.0):
    """skin cut open: k 0..1 blood vessels narrow, w 0..1 the top skin folds into wrinkles; a water layer on top"""
    sbox(m, c, (2.3 * s, 0.9 * s, 0.6 * s), "#f2a898", edge=0.014, e=0.35)
    top = c + V(0, 0.9 * s, 0)
    for i in range(23):                     # top skin layer: smooth -> wavy
        x = (-2.2 + 0.2 * i) * s
        y = 0.06 * s + 0.11 * s * w * (0.5 + 0.5 * sin(1.6 * i))
        blob(m, top + V(x, y * 0.5, 0), (0.2 * s, 0.1 * s + y * 0.5, 0.6 * s), 81, "#f8c8b8", edge=0.012)
    for i in range(5):                      # water drops above
        u = (t * 0.8 + i / 5) % 1
        blob(m, top + V((-1.8 + 0.9 * i) * s, (1.0 - 0.6 * u) * s, 0.2 * s), (0.08 * s, 0.11 * s, 0.08 * s), 81, "#7fc8f2", edge=0.008)
    for j, y in enumerate((0.35, -0.05, -0.45)):    # blood vessels along the front face
        r = (0.14 - 0.075 * k) * s
        pa = [c + V(x * s, y * s + 0.06 * s * sin(2 * x + j), 0.64 * s) for x in np.linspace(-2.25, 2.25, 14)]
        tube(m, pa, r, 81, "#d8262e", 0.012)
        for q in range(4):                  # blood cells flowing
            u = (t * (0.35 - 0.2 * k) + q / 4 + 0.3 * j) % 1
            x = -2.2 + 4.4 * u
            blob(m, c + V(x * s, y * s + 0.06 * s * sin(2 * x + j), 0.64 * s + r * 0.8), (0.06 * s, 0.06 * s, 0.02 * s), 81, "#ff6a6a")


# ---------------------------------------------------------------- places
HB = BA + V(0, 0, -0.8)              # hero in the bathroom
BUK = BA + V(-1.25, 0, -0.75)        # bucket next to him
DDP = BA + V(2.25, 0, -0.5)          # Didi at the door
HAND = HN + V(-0.25, 1.75, 0.0)      # the big hand
TB = HB + V(0, 0, 0.95)              # small test table in front of the hero
BRP = BRR + V(0, 2.4, -1.8)
SLB = IN + V(0, 1.6, -1.0)
V1P = LB + V(-1.2, 0, -1.4)
V2P = LB + V(1.2, 0, -1.4)
SCIP = LB + V(2.3, 0, -0.1)
S2P = L2 + V(0, 0, -0.8)
CARP = RD + V(0, 0, -0.2)
TYP = RD + V(-1.0, 0.9, 0.3)


def sh(sp, o):
    return HEAD(o, sp)


# ---------------------------------------------------------------- cameras
OPEN = F(HB + V(-0.5, 0, 0), 1.7, 8.6, 6, 0.9, 46)
DAY = "noon"
PINK = "dawn"
FL_END = Le(7, 24)


def build_shots():
    S = []
    add = lambda name, t0, fr, light=DAY, punch=None: S.append((name, t0, fr, light, punch))
    # 1 bathed for long... fingers shrank like raisins. Why?
    add("open", 0.0, OPEN, DAY, Lw(0, 2))
    add("hand", Lw(0, 4) - 0.12, F(HAND + V(0.2, 0.15, 0), -0.05, 5.2, 0, 0.25, 40), DAY, Lw(0, 7))
    add("kyun", Lw(0, 9) - 0.08, F(sh(hero, HB), -0.45, 5.6, -8, 0.3, 38), DAY, Lw(0, 9) + 0.35)
    # 2 fingers 80 years old, the rest of you 12
    add("assi", L(1) - 0.04, F(HB, 1.9, 6.8, 10, 0.6, 42), DAY, Lw(1, 1))
    add("baarah", Lw(1, 4) - 0.06, F(HB, 2.2, 6.2, -6, 0.3, 40), DAY, Lw(1, 6))
    # 3 Didi laughed: water went inside. Now you'll swell and burst!
    add("didi", L(2) - 0.04, F(BA + V(1.2, 0, -0.65), 1.9, 10.2, 4, 0.8, 44), DAY, Lw(2, 1))
    add("didiq", Lw(2, 2) - 0.05, F(sh(didi, DDP), -0.5, 5.4, -10, 0.3, 40), DAY, Lw(2, 4))
    add("balloon", Lw(2, 6) - 0.06, F(DDP + V(-0.6, 0, 0), 3.0, 6.6, -6, 0.2, 44), DAY, Lw(2, 8))
    # 4 Didi calmly took out a pin. This was your last bath... maybe.
    add("pin", L(3) - 0.04, F(sh(didi, DDP), -0.55, 5.8, -14, 0.3, 40), DAY, Lw(3, 4))
    add("aakhri", Lw(3, 6) - 0.05, F(BA + V(1.0, 0, -0.65), 1.9, 9.6, 4, 0.7, 44), DAY, Lw(3, 8))
    add("shayad", Lw(3, 11) - 0.1, F(sh(didi, DDP), -0.35, 4.8, -8, 0.2, 36), DAY, None)
    # 5 you tested it: one hand in water, a sponge next to it
    add("test", L(4) - 0.04, F(HB + V(0, 0, 0.4), 1.6, 7.4, 4, 1.2, 44), DAY, Lw(4, 1))
    add("dip", Lw(4, 3) - 0.05, F(TB + V(0, 1.2, 0), 0.65, 5.6, 8, 0.7, 42), DAY, Lw(4, 11))
    # 6 the sponge swelled up fat. The fingers? shrank instead.
    add("sponge", L(5) - 0.04, F(HN + V(0.9, 0.95, -0.2), 0.3, 3.4, -4, 0.5, 40), DAY, Lw(5, 2))
    add("fingers", Lw(5, 5) - 0.05, F(HAND + V(0.1, 0.15, 0), -0.05, 4.9, 6, 0.25, 40), DAY, Lw(5, 7))
    # 7 so water didn't go in. Didi put the pin back... a bit sad.
    add("matlab", L(6) - 0.04, F(sh(hero, HB), -0.5, 5.8, -6, 0.3, 40), DAY, Lw(6, 3))
    add("udaas", Lw(6, 5) - 0.05, F(sh(didi, DDP), -0.55, 5.6, -10, 0.3, 40), DAY, Lw(6, 10))
    # 8 the follow joke
    add("page", L(7) - 0.04, F(HB, 2.3, 7.0, 4, 0.6, 40), DAY, Lw(7, 5))
    add("behen", Lw(7, 11) - 0.05, F(DDP, 2.2, 7.0, -8, 0.4, 42), DAY, Lw(7, 13))
    add("agar", Lw(7, 18) - 0.05, F(HB, 2.4, 5.4, 6, 0.1, 40), DAY, Lw(7, 21))
    add("stare", Lw(7, 24) - 0.05, F(HB + V(0.45, 0, -0.2), 1.9, 8.0, 4, -0.1, 42), DAY, None)
    # 9 now the real thing: your brain did it on purpose
    add("suno", L(8) - 0.04, F(sh(hero, HB), -0.4, 5.0, -6, 0.3, 38), DAY, Lw(8, 2))
    add("brain", Lw(8, 4) - 0.05, F(BRP + V(0, 0.1, 0), 0.0, 7.6, 0, 0.4, 46), PINK, Lw(8, 8))
    # 10 under the skin thin blood pipes shrink... and folds form on top
    add("skin", L(9) - 0.04, F(SLB, 0.4, 7.2, 0, 0.6, 46), PINK, Lw(9, 7))
    add("folds", Lw(9, 10) - 0.05, F(SLB + V(0.4, 1.0, 0), 0.0, 4.2, -8, 0.6, 42), PINK, Lw(9, 12))
    # 11 proof: a finger with a broken nerve stays smooth even in water
    add("saboot", L(10) - 0.04, F(sh(hero, HB), -0.35, 5.0, 6, 0.3, 38), DAY, None)
    add("nerve", Lw(10, 1) - 0.05, F(HAND + V(0.1, 0.25, 0), 0.0, 6.0, -6, 0.3, 42), DAY, Lw(10, 4))
    add("chikni", Lw(10, 11) - 0.1, F(HAND + V(0.11, 1.05, 0), 0.0, 3.5, -4, 0.2, 38), DAY, Lw(10, 12))
    # 12 but why? scientists' guess: grip like rain tyres
    add("why", L(11) - 0.04, F(sh(sci, SCIP), -0.5, 5.6, -16, 0.3, 40), DAY, Lw(11, 2))
    add("tyre", Lw(11, 5) - 0.1, F(TYP + V(0.6, 0.0, 0), 0.2, 8.0, 4, 0.5, 44), PINK, Lw(11, 7))
    # 13 in one test people picked up wet marbles. With wrinkled fingers 12 percent faster!
    add("lab", L(12) - 0.04, F(LB + V(0.6, 0, -0.9), 1.9, 12.6, 4, 1.6, 46), DAY, None)
    add("kanche", Lw(12, 5) - 0.05, F(V2P, 1.8, 5.4, -10, 0.9, 42), DAY, None)
    add("tez", Lw(12, 9) - 0.05, F(V1P, 2.2, 6.4, 8, 0.5, 42), DAY, Lw(12, 14))
    # 14 dry marbles? no difference
    add("sookhe", L(13) - 0.04, F(LB + V(0.6, 0, -0.9), 1.8, 13.4, -2, 1.2, 46), DAY, None)
    # 15 Didi: sure? not sure. Another test found no benefit.
    add("pakka", L(14) - 0.04, F(sh(didi, DDP), -0.45, 5.0, -8, 0.3, 38), DAY, Lw(14, 1))
    add("sci2", Lw(14, 2) - 0.05, F(sh(sci2, S2P), -0.6, 5.8, 10, 0.3, 40), DAY, Lw(14, 4))
    add("herosad", Lw(14, 8) - 0.05, F(sh(hero, HB), -0.45, 5.2, -6, 0.3, 38), DAY, Lw(14, 10))
    # 16 so you are a car with rain tyres. And Didi's pin... still in her pocket.
    add("gaadi", L(15) - 0.04, F(CARP, 1.9, 7.6, 8, 0.8, 44), PINK, Lw(15, 3))
    add("tyres", Lw(15, 5) - 0.05, F(sh(hero, CARP), -0.9, 5.6, -10, 0.5, 42), PINK, Lw(15, 7))
    add("jeb", Lw(15, 10) - 0.05, F(sh(didi, DDP), -0.8, 5.6, -8, 0.3, 40), DAY, Lw(15, 13))
    add("back", END - 0.5, OPEN, DAY, None)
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


# ---------------------------------------------------------------- acting
def stand(m, t, sp, o, yaw=0.0, expr="neutral", hands=None, talk=0, nod=0.0, turn=0.0, lean=0.0, bob=0.0, bank=0.0):
    return P(m, t, sp, o, yaw=yaw, hands=hands, expression=expr, talk=talk, nod=nod, turn=turn, lean=lean, bob=bob, bank=bank, id=sp.name)


def didi_at(m, t, expr, hands=None, talk=0, yaw=-0.55, lean=0.0, turn=0.0, nod=0.0, bob=0.0):
    return stand(m, t, didi, DDP, yaw, expr, hands, talk, nod, turn, lean, bob)


def wrinkle_k(t):
    """how wrinkled the hero's fingers are over the film"""
    return 1.0


def bath_scene(m, t, n):
    h = hipof(hero, HB)
    hd0 = HEAD(HB, hero)
    if n not in ("test",):
        bucket(m, BUK, mug=n not in ("open", "back"))
    if n in ("open", "back"):
        if n == "back":
            stand(m, t, hero, HB, 0.15, "content", hands=[h + V(-0.65, 0.5, 0.4), h + V(0.6, 0.5, 0.45)])
            return
        tip = ease(0.25, 0.75, t) * (1 - ease(1.25, 1.5, t))
        look = ease(1.35, 1.6, t)
        mh = lerp(hd0 + V(-0.35, 0.65, 0.15), h + V(-0.7, 0.5, 0.4), look)
        ex = face(t, "content", [(1.35, 90, "surprised")])
        stand(m, t, hero, HB, 0.15, ex, hands=[mh, lerp(h + V(0.6, 0.5, 0.45), hd0 + V(0.35, -0.85, 0.65), look)], nod=0.2 * look)
        if look < 0.5:
            mug_in_hand(m, mh, tip, t)
        return
    if n == "kyun":
        hd, _ = stand(m, t, hero, HB, 0.0, face(t, "surprised", [(Lw(0, 9) + 0.25, 90, "confused")]),
                      hands=[h + V(-0.55, 1.0, 0.55), h + V(0.55, 1.0, 0.55)])
        qmark(m, hd + V(0.78, 0.4, 0.3), ease(Lw(0, 9) + 0.1, Lw(0, 9) + 0.4, t), s=0.85)
        qmark(m, hd + V(-0.78, 0.25, 0.3), ease(Lw(0, 9) + 0.3, Lw(0, 9) + 0.6, t), "#2fa84f", 0.7)
        return
    if n == "assi":
        k = ease(L(1), L(1) + 0.3, t)
        sh_ = h + V(0.65, 0.35 + 0.05 * sin(6 * t), 0.4)
        stand(m, t, hero, HB, 0.2, face(t, "tired", [(Lw(1, 2), 90, "worried")]), hands=[h + V(-0.5, 0.3, 0.4), sh_],
              lean=0.35 * k, bank=0.04 * sin(5 * t), nod=0.15 * k)
        stick(m, sh_, k)
        return
    if n == "baarah":
        k = ease(Lw(1, 4) - 0.05, Lw(1, 4) + 0.25, t)
        j = ease(Lw(1, 6) - 0.1, Lw(1, 6) + 0.2, t)
        stand(m, t, hero, HB, 0.0, face(t, "happy", [(Lw(1, 6), 90, "excited")]),
              hands=[h + V(-0.7, 0.5 + 1.6 * j, 0.3), h + V(0.7, 0.5 + 1.6 * j, 0.3)], bob=0.25 * abs(sin(7 * t)) * j)
        if k < 0.98:
            stick(m, h + V(0.65 + 2.0 * k, 0.35 + 1.5 * k, 0.4), 1.0)
        return
    if n in ("didi", "didiq", "balloon"):
        tk = talk_shape(WORDS, t, line=2) if t >= Lw(2, 2) - 0.05 else 0
        ex = face(t, "laugh", [(Lw(2, 2), 90, "smirk")])
        if n == "balloon":
            ex = "sly"
        dh = hipof(didi, DDP)
        hd, _ = didi_at(m, t, ex, talk=tk, hands=[dh + V(-0.55, 0.6 + 0.2 * abs(sin(9 * t)) * (t < Lw(2, 2)), 0.45),
                                                   dh + V(0.55, 0.6, 0.45)], bob=0.04 * abs(sin(10 * t)) * (t < Lw(2, 2)))
        if t < Lw(2, 2):
            tears(m, hd, t)
        if n == "didi":
            stand(m, t, hero, HB, 0.45, face(t, "confused", [(Lw(2, 1), 90, "worried")]), hands=[h + V(-0.55, 0.5, 0.45), h + V(0.55, 1.0, 0.6)])
        if n == "balloon":
            k = ease(Lw(2, 6) - 0.05, Lw(2, 7), t)
            bc = hd + V(-1.55, 0.35, 0.1)
            thought(m, hd + V(-0.45, 0.4, 0.2), bc, k)
            balloon(m, bc, 0.6 + 0.6 * k, t, pop=float(t > Lw(2, 8) + 0.15))
        return
    if n in ("pin", "shayad", "udaas", "pakka", "jeb", "behen"):
        dh = hipof(didi, DDP)
        if n == "pin":
            k = ease(Lw(3, 3), Lw(3, 5), t)
            hp = lerp(dh + V(0.55, 0.2, 0.3), hd_of(didi, DDP) + V(0.55, -0.35, 0.55), k)
            didi_at(m, t, face(t, "content", [(Lw(3, 4), 90, "smirk")]), hands=[dh + V(-0.55, 0.5, 0.45), hp])
            if k > 0.05:
                pushpin(m, hp + V(0, 0.06, 0.08), V(-0.2, 1, 0.1), 0.85 * k + 0.15)
            return
        if n == "shayad":
            hp = hd_of(didi, DDP) + V(0.55, -0.35, 0.55)
            didi_at(m, t, face(t, "sly", []), hands=[dh + V(-0.55, 0.5, 0.45), hp], turn=0.05 * sin(3 * t))
            pushpin(m, hp + V(0, 0.06, 0.08), V(-0.2, 1, 0.1), 1.0)
            return
        if n == "udaas":
            k = ease(Lw(6, 7), Lw(6, 9), t)
            hp = lerp(hd_of(didi, DDP) + V(0.55, -0.35, 0.55), dh + V(0.5, 0.05, 0.35), k)
            didi_at(m, t, face(t, "content", [(Lw(6, 6), Lw(6, 10), "worried"), (Lw(6, 10), 90, "sad")]),
                    hands=[dh + V(-0.55, 0.5, 0.45), hp], nod=0.15 * ease(Lw(6, 10), Lw(6, 11), t))
            if k < 0.97:
                pushpin(m, hp + V(0, 0.06, 0.08), V(-0.2, 1, 0.1), 1.0)
            return
        if n == "behen":
            hp = hd_of(didi, DDP) + V(0.6, -0.25, 0.55)
            k = ease(Lw(7, 12), Lw(7, 13), t)
            didi_at(m, t, face(t, "smirk", [(Lw(7, 13), 90, "sly")]), hands=[dh + V(-0.55, 0.5, 0.45), lerp(dh + V(0.5, 0.2, 0.35), hp, k)])
            if k > 0.05:
                pushpin(m, lerp(dh + V(0.5, 0.2, 0.35), hp, k) + V(0, 0.06, 0.08), V(-0.2, 1, 0.1), 0.4 + 1.0 * k)
            stand(m, t, hero, HB, 0.5, "scared", hands=[h + V(-0.55, 0.9, 0.5), h + V(0.55, 0.9, 0.5)], bank=0.03 * sin(20 * t))
            return
        if n == "pakka":
            tk = talk_shape(WORDS, t, line=14) if t < Lw(14, 2) else 0
            didi_at(m, t, face(t, "thinking", [(Lw(14, 1), 90, "smirk")]), talk=tk, hands=[dh + V(-0.55, 0.5, 0.45), dh + V(0.4, 1.1, 0.55)],
                    lean=0.12)
            return
        # jeb: a pocket on her dress, the red pin head pops up out of it; hands empty
        k = ease(Lw(15, 12), Lw(15, 13), t)
        Ry = rot(-0.55)
        pk = dh + Ry @ V(0.25, 0.5, 0.7 * didi.fat)
        didi_at(m, t, face(t, "content", [(Lw(15, 13), 90, "sly")]), hands=[dh + V(-0.6, 0.35, 0.3), dh + V(0.6, 0.35, 0.3)])
        sbox(m, pk, (0.2, 0.17, 0.04), "#a82a68", Ry, 0.008, e=0.3)
        tube(m, [pk + Ry @ V(-0.2, 0.17, 0.045), pk + Ry @ V(0.2, 0.17, 0.045)], 0.02, 81, "#7a1a48")
        pin_h = pk + Ry @ V(0.04, 0.2 + 0.09 * k, 0.05)
        tube(m, [pin_h, pin_h + Ry @ V(0, -0.3, 0)], 0.02, 81, "#d8dce4")
        blob(m, pin_h, (0.09,) * 3, 81, "#e5262f", edge=0.008)
        return
    if n == "herosad":
        k = ease(Lw(14, 9), Lw(14, 11), t)
        stand(m, t, hero, HB, 0.0, face(t, "worried", [(Lw(14, 10), 90, "sad")]), hands=[h + V(-0.5, 0.4, 0.4), h + V(0.5, 0.4, 0.4)],
              nod=0.2 * k)
        return
    if n in ("aakhri",):
        k = ease(Lw(3, 6), Lw(3, 8), t)
        stand(m, t, hero, HB, 0.35, face(t, "worried", [(Lw(3, 8), 90, "scared")]), hands=[h + V(-0.55, 1.1, 0.55), h + V(0.55, 1.1, 0.55)],
              bank=0.03 * sin(25 * t) * k, lean=-0.1 * k)
        dp = lerp(DDP, DDP + V(-0.35, 0, 0.0), k)
        dh = hipof(didi, dp)
        hp = dh + V(-0.85, 0.75, 0.45)
        stand(m, t, didi, dp, -0.6, face(t, "smirk", [(Lw(3, 9), 90, "sly")]), hands=[dh + V(0.55, 0.5, 0.45), hp])
        pushpin(m, hp + V(0.05, 0.05, 0.08), V(-1, 0.35, 0.1), 1.1)
        return
    if n in ("test",):
        table(m, TB, 0.8)
        bowl(m, TB + V(-0.35, 1.1, 0.05), 0.75)
        sponge(m, TB + V(0.4, 1.1, 0.05), 0.0)
        k = ease(Lw(4, 3), Lw(4, 4) + 0.2, t)
        stand(m, t, hero, HB, 0.0, face(t, "determined", [(Lw(4, 3), 90, "thinking")]),
              hands=[lerp(h + V(-0.6, 0.5, 0.4), TB + V(-0.35, 1.25, -0.05), k), h + V(0.6, 0.6, 0.45)], nod=0.15)
        return
    if n == "dip":
        table(m, TB, 0.8)
        bowl(m, TB + V(-0.35, 1.1, 0.05), 0.75)
        k = ease(Lw(4, 10), Lw(4, 11), t)
        sponge(m, TB + V(0.4, 1.1, 0.05) + V(0, 0.4 * (1 - k), 0), 0.0)
        stand(m, t, hero, HB, 0.0, "thinking", hands=[TB + V(-0.35, 1.22, -0.05), lerp(h + V(0.55, 1.0, 0.6), TB + V(0.4, 1.6, -0.05), 1 - k)], nod=0.3)
        return
    if n in ("matlab", "suno", "saboot", "page", "agar", "stare"):
        if n == "matlab":
            k = ease(Lw(6, 3), Lw(6, 4), t)
            hd, _ = stand(m, t, hero, HB, 0.0, face(t, "thinking", [(Lw(6, 3), 90, "excited")]),
                          hands=[h + V(-0.6, 0.5, 0.4), lerp(h + V(0.55, 1.2, 0.6), h + V(0.75, 2.3, 0.3), k)])
            if k > 0.5:
                stars(m, hd + V(0, 0.8, 0), t, 4, 0.35)
            return
        if n == "suno":
            k = ease(L(8), L(8) + 0.35, t)
            hd, _ = stand(m, t, hero, HB, -0.1, face(t, "sly", [(Lw(8, 2), 90, "excited")]), hands=[h + V(-0.6, 0.5, 0.4), h + V(0.65, 0.7 + 0.7 * k, 0.5)],
                          lean=0.12 * k)
            return
        if n == "saboot":
            k = ease(L(10), L(10) + 0.3, t)
            hd, _ = stand(m, t, hero, HB, 0.1, face(t, "determined", [(L(10) + 0.3, 90, "excited")]),
                          hands=[h + V(-0.6, 0.5, 0.4), h + V(0.7, 0.8 + 1.2 * k, 0.5)], nod=-0.05)
            return
        if n == "page":
            hd, _ = stand(m, t, hero, HB, 0.0, face(t, "happy", [(Lw(7, 5), 90, "excited")]),
                          hands=[h + V(-0.7, 1.0 + 0.15 * abs(sin(4 * t)), 0.5), h + V(0.7, 1.0 + 0.15 * abs(sin(4 * t + 1)), 0.5)])
            for i, (d, s0) in enumerate(((V(-1.0, -0.5, 0.3), Lw(7, 5)), (V(1.0, -0.2, 0.3), Lw(7, 6)), (V(-0.95, 0.45, 0.3), Lw(7, 8)))):
                qmark(m, hd + d + V(0, 0.05 * sin(3 * t + i), 0), ease(s0 - 0.1, s0 + 0.25, t), ["#ffd23a", "#e23a6a", "#2fa84f"][i], 0.75)
            return
        if n == "agar":
            up_ = ease(Lw(7, 18), Lw(7, 18) + 0.35, t)
            shake = 0.3 * sin(13 * t) * ease(Lw(7, 22), Lw(7, 23), t)
            stand(m, t, hero, HB, 0.0, face(t, "smirk", [(Lw(7, 20), 90, "sly")]), turn=shake, lean=0.2 * up_,
                  hands=[None, h + V(0.55, 0.9 + 0.6 * up_, 0.6)])
            return
        end = FL_END + 0.05
        shake = 0.26 * sin(13 * t) * (1 - ease(end - 0.15, end, t))
        stand(m, t, hero, HB, 0.0, face(t, "sly", [(end, 90, "neutral"), (end + 0.6, end + 0.7, "blink")]), turn=shake)
        k = ease(end + 0.02, end + 0.45, t)
        if k > 0.01:    # the raisin rolls in at his feet and stares too
            raisin(m, HB + V(lerp(2.4, 0.95, k), 0.45, 0.8), 1.5, True, blink=end + 0.9 < t < end + 1.0, look=-0.2, roll_=-8 * (1 - k))
        return


def hd_of(sp, o):
    return HEAD(o, sp)


def hand_scene(m, t, n):
    if n == "hand":
        w = ease(Lw(0, 5) - 0.1, Lw(0, 7) + 0.1, t)
        bighand(m, HAND, 1.0, w, t=t, drops=1.0)
        k = ease(Lw(0, 5) - 0.1, Lw(0, 5) + 0.25, t)
        if k > 0.02:
            raisin(m, HAND + V(0.85, 0.75, 0.3), 0.75 * k, True, look=-0.6)
        return
    if n == "sponge":
        sbox(m, HN + V(0.9, 0.9, -0.2), (0.0, 0.0, 0.0), "#000000") if False else None
        bowl(m, HN + V(0.9, 0.9, -0.2), 1.1)
        k = ease(L(5) + 0.1, Lw(5, 3), t)
        sponge(m, HN + V(0.9, 1.05, -0.2), k, eyes_on=True)
        return
    if n == "fingers":
        bighand(m, HAND, 1.0, ease(Lw(5, 6), Lw(5, 7) + 0.15, t) * 0.7 + 0.3, t=t, drops=1.0)
        return
    if n in ("nerve", "chikni"):
        w = ease(Lw(10, 7), Lw(10, 9), t) if n == "nerve" else 1.0
        bighand(m, HAND, 1.0, 0.25 + 0.75 * w, dead=2, t=t, drops=1.0)
        if n == "chikni" and t > Lw(10, 11):
            stars(m, HAND + V(0.13, 1.1, 0.2), t, 5, 0.24, "#ffffff")
        return


def inside_scene(m, t, n):
    if n == "skin":
        k = ease(Lw(9, 6), Lw(9, 8), t)
        slab(m, SLB, k, 0.0, t)
        return
    slab(m, SLB, 1.0, ease(Lw(9, 11), Lw(9, 13), t), t)


def brain_scene(m, t, n):
    k = ease(Lw(8, 8), Lw(8, 9), t)
    brain(m, BRP, 0.0, t, "happy", 1.0)
    # the nerve cable from the brain down to the hand, pulses running on "jaan boojhke"
    a = BRP + V(0.6, -0.55, 0.3)
    pts = [a, a + V(0.9, -0.6, 0.3), a + V(1.2, -1.6, 0.4), a + V(1.0, -3.0, 0.4)]
    tube(m, pts, 0.06, 81, "#ffd23a", 0.008)
    if k > 0.02:
        for q in range(3):
            u = (t * 1.6 + q / 3) % 1
            seg = min(int(u * 3), 2)
            v = u * 3 - seg
            blob(m, lerp(pts[seg], pts[seg + 1], v), (0.14, 0.14, 0.14), 81, "#fff3a0", edge=0.008)
    # a little smug wink: the brain's 'smirk' via a raised brow
    tube(m, [BRP + V(-0.45, 0.42 + 0.06 * k, 0.72), BRP + V(-0.2, 0.47 + 0.1 * k, 0.72)], 0.035, 81, INK)


def lab_scene(m, t, n):
    if n in ("why",):
        h = hipof(sci, SCIP)
        hd, _ = stand(m, t, sci, SCIP, -0.4, face(t, "thinking", [(Lw(11, 2), 90, "excited")]),
                      hands=[h + V(-0.55, 0.6, 0.45), HEAD(SCIP, sci) + V(0.62, 0.15 + 0.05 * sin(9 * t), 0.2)])
        qmark(m, hd + V(-0.78, 0.35, 0.3), ease(L(11), L(11) + 0.3, t), "#2a6fe0", 0.8)
        return
    # marbles race: wet bowls on the left of each volunteer, empty bowls on the right
    soak = n in ("lab", "kanche", "tez")
    T0 = L(12) if soak else L(13)
    rate1 = 3.0 if soak else 2.2
    rate2 = 2.2
    for sp, p, rate, wet in ((v1, V1P, rate1, soak), (v2, V2P, rate2, False)):
        h = hipof(sp, p)
        src = p + V(-0.55, 1.07, 0.85)
        dst = p + V(0.55, 1.07, 0.85)
        bowl(m, src, 0.8, water=soak)
        bowl(m, dst, 0.8, water=False)
        moved = min(10, max(0, (t - T0) * rate))
        marbles(m, src + V(0, 0.15, 0), 10 - int(moved), 0.9, seed=1 if sp is v1 else 3)
        marbles(m, dst + V(0, 0.15, 0), int(moved), 0.9, seed=2 if sp is v1 else 4)
        u = (t - T0) * rate % 1
        hand = lerp(src, dst, 0.5 - 0.5 * cos(pi * u)) + V(0, 0.35 + 0.25 * sin(pi * u), -0.05)
        win = soak and sp is v1 and t > Lw(12, 14) - 0.1
        if win:
            hd, _ = stand(m, t, sp, p, 0.0, "excited", hands=[h + V(-0.7, 2.1, 0.2), h + V(0.7, 2.1, 0.2)], bob=0.2 * abs(sin(8 * t)))
            stars(m, hd + V(0, 0.85, 0), t, 5, 0.45)
            continue
        ex = "determined" if t > T0 else "content"
        hd, _ = stand(m, t, sp, p, 0.0, ex, hands=[hand, h + V(-0.6 if sp is v1 else 0.6, 0.5, 0.45)], nod=0.3)
        if wet:          # soaked hands: drops falling from them
            for j in range(2):
                uu = (t * 2 + j / 2) % 1
                blob(m, hand + V(0.05 * j, -0.6 * uu, 0.05), (0.04, 0.06, 0.04), 81, "#7fc8f2", edge=0.006)
    h = hipof(sci, SCIP)
    shrug = n == "sookhe" and t > Lw(13, 2)
    if shrug:
        k = ease(Lw(13, 2), Lw(13, 3), t)
        stand(m, t, sci, SCIP, -0.5, face(t, "neutral", [(Lw(13, 3), 90, "content")]), hands=[h + V(-0.75, 0.6 + 0.55 * k, 0.5), h + V(0.75, 0.6 + 0.55 * k, 0.5)])
    else:
        sw = h + V(-0.4, 1.15, 0.55)
        stand(m, t, sci, SCIP, -0.5, face(t, "thinking", [(Lw(12, 12), 90, "surprised")]) if soak else "thinking",
              hands=[sw + V(0, -0.1, -0.05), h + V(0.55, 0.6, 0.45)])
        stopwatch(m, sw + V(0, 0.08, 0.06), t, True, rot(-0.4), 1.0)


def lab2_scene(m, t, n):
    h = hipof(sci2, S2P)
    cb = h + V(0.35, 0.75, 0.55)
    shake = 0.25 * sin(10 * t) * ease(Lw(14, 8), Lw(14, 9), t)
    stand(m, t, sci2, S2P, -0.2, face(t, "thinking", [(Lw(14, 4), 90, "neutral"), (Lw(14, 9), 90, "sad")]), turn=shake,
          hands=[cb + V(-0.2, -0.1, 0), cb + V(0.15, 0.1, 0.05)])
    clipboard(m, cb + V(0, 0.05, 0.05), rot(-0.3) @ tilt(-0.3), 1.2, ease(Lw(14, 9) - 0.1, Lw(14, 10), t))


def road_scene(m, t, n):
    rain(m, RD, t, 6.0, 44, 6.0, 0.3)
    if n == "tyre":
        tyre(m, TYP, rot(0.2), t, -3.0, 0.8)
        bighand(m, TYP + V(1.3, 0.5, 0.0), 0.7, 1.0, t=t, drops=1.0, sleeve="#ff8a1a")
        return
    h = hipof(hero, CARP)
    sw = h + V(0, 0.45, 0.55)
    stand(m, t, hero, CARP, 0.0, face(t, "happy", [(Lw(15, 3), 90, "excited")]),
          hands=[sw + V(-0.3, 0.05 * sin(6 * t), 0), sw + V(0.3, -0.05 * sin(6 * t), 0)], bob=0.04 * abs(sin(9 * t)))
    car_costume(m, h, t)
    for i in range(3):        # splash behind
        u = (t * 2 + i / 3) % 1
        blob(m, CARP + V(-1.3 - 0.8 * u, 0.15 + 0.3 * sin(pi * u), -0.3), (0.12, 0.08, 0.12), 81, "#a8dcff", edge=0.006)


ZONE = {}
for z, names in {"bath": "open kyun assi baarah didi didiq balloon pin aakhri shayad test dip matlab udaas page behen agar stare suno saboot "
                         "pakka jeb back herosad",
                 "hand": "hand sponge fingers nerve chikni",
                 "inside": "skin folds",
                 "brain": "brain",
                 "lab": "why lab kanche tez sookhe",
                 "lab2": "sci2",
                 "road": "tyre gaadi tyres"}.items():
    for nm in names.split():
        ZONE[nm] = z


def animate(m, t):
    n = getattr(m, "shot", None) or SHOT(t)
    {"bath": bath_scene, "hand": hand_scene, "inside": inside_scene, "brain": brain_scene, "lab": lab_scene, "lab2": lab2_scene,
     "road": road_scene}[ZONE[n]](m, t, n)


CUES = [
    (0.15, "click"), (Lw(0, 2), "pass"), (Lw(0, 7), "chime"), (Lw(0, 9), "click"),
    (L(1), "pass"), (Lw(1, 6), "chime"),
    (L(2), "click"), (Lw(2, 6), "pass"), (Lw(2, 8) + 0.15, "thump"),
    (Lw(3, 4), "click"), (Lw(3, 8), "rumble"), (Lw(3, 11), "chime"),
    (L(4), "click"), (Lw(4, 11), "pass"),
    (Lw(5, 2), "pass"), (Lw(5, 7), "chime"),
    (Lw(6, 3), "chime"), (Lw(6, 9), "click"),
    (Lw(7, 5), "chime"), (Lw(7, 13), "click"), (Lw(7, 22), "pass"), (FL_END + 0.1, "click"),
    (L(8), "rumble"), (Lw(8, 8), "chime"),
    (Lw(9, 7), "pass"), (Lw(9, 12), "chime"),
    (L(10), "click"), (Lw(10, 4), "crack"), (Lw(10, 12), "chime"),
    (L(11), "pass"), (Lw(11, 7), "rumble"),
    (L(12), "pass"), (Lw(12, 14), "chime"),
    (Lw(13, 3), "click"),
    (L(14), "click"), (Lw(14, 9), "thump"),
    (L(15), "rumble"), (Lw(15, 7), "chime"), (Lw(15, 13), "click"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES, signs=("OK",))

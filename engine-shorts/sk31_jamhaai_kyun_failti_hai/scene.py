"""Sachchi Kahaani #31 (Aisa Kyun? #4): Jamhaai dekhte hi jamhaai kyun aati hai?
Animation engine + our bean cast. Built from sk30's scene.py (F(), cam2(), face(), sbox(), eyes(), shot name from the renderer).
New: the "yawn" face (bean.glsl mood 19), sitting on a sofa (sit()), dog(), oxygen tank + clear mask, brain with an AC."""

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


K = V(0, 0, 0)            # living room (night)
FR = V(60, 0, 0)          # the friend's room
LB = V(-60, 0, 0)         # the lab
BR = V(0, 0, 60)          # inside the head: brain room

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#7a4fd0", hair="sidepart", haircol="#1f1716", buttons="", collar="", tall=0.96, fat=0.95)
papa = B("Papa", "#d8342c", hair="bald", glasses=True, mustache="handlebar", beardcol="#1f1716", buttons="#fbfbf7", tall=1.04, fat=1.25)
mum = B("Mum", "#1f9f8a", hair="bun", haircol="#2a1a12", bindi=True, earrings=True, buttons="", collar="", tall=0.92, fat=1.06)
didi = B("Didi", "#f2c21c", hair="braid", haircol="#1f1716", sash="#e23a6a", earrings=True, buttons="", collar="", tall=0.9, fat=0.93)
dost = B("Dost", "#2a6fe0", hat="peaked", hatcol="#ff7a1a", buttons="", collar="", tall=1.0, fat=0.9)
sci = B("Scientist", "#fbfbf7", hair="spiky", haircol="#7a7f88", glasses=True, tie="#2a5fd0", buttons="", tall=1.0, fat=1.0)
v1 = B("Vol1", "#ff7a1a", hat="flat", hatcol="#24306a", buttons="", collar="", tall=0.95, fat=1.12)
v2 = B("Vol2", "#3bbf5a", hair="curly", haircol="#3a2414", buttons="", collar="", tall=0.88, fat=0.98)
CAST = (hero, papa, mum, didi, dost, sci, v1, v2)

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


def zzz(m, c, t, k=1.0, col="#bfe6ff"):
    """three Z letters drifting up (sleep)"""
    if k < 0.05:
        return
    for i in range(3):
        u = (t * 0.5 + i / 3) % 1
        s = (0.09 + 0.06 * i) * k
        p = c + V(0.25 * i + 0.1 * sin(3 * t + i), 0.35 * i + 0.3 * u, 0)
        tube(m, [p + V(-s, s, 0), p + V(s, s, 0), p + V(-s, -s, 0), p + V(s, -s, 0)], 0.03 * k, 81, col, 0.006)


def puffs(m, c, k, t, s=1.0, col="#bfe6ff", n=5):
    if k < 0.02:
        return
    for i in range(n):
        a = 2 * pi * i / n + 0.6 * sin(2 * t + i)
        blob(m, c + V(0.28 * s * k * cos(a), 0.18 * s * k * sin(a), 0.05 * s * sin(a + 1)), (0.24 * s * k,) * 3, 81, col, edge=0.01)


def mixc(a, b, k):
    a = np.array([int(a[i:i + 2], 16) for i in (1, 3, 5)], float)
    b = np.array([int(b[i:i + 2], 16) for i in (1, 3, 5)], float)
    c = np.clip(a + (b - a) * float(np.clip(k, 0, 1)), 0, 255).astype(int)
    return "#%02x%02x%02x" % tuple(c)


def yw(t, t0, dur=1.0):
    """yawn envelope 0..1 around t0"""
    return ease(t0 - 0.2, t0 + 0.08, t) * (1 - ease(t0 + dur - 0.1, t0 + dur + 0.15, t))


def yface(t, t0, base, dur=1.0, pre="tired"):
    """(expression, talk) for a yawn at t0"""
    k = yw(t, t0, dur)
    if k > 0.55:
        return "yawn", 0
    if k > 0.05:
        return pre, 3
    return base, 0


# ---------------------------------------------------------------- props
def sofa(m, c):
    sbox(m, c + V(0, 0.32, 0), (2.35, 0.24, 0.45), "#a8452e", edge=0.012, e=0.3)          # seat base
    for i in range(4):
        sbox(m, c + V(-1.35 + 0.9 * i, 0.62, 0.02), (0.43, 0.08, 0.42), "#c45a3a", edge=0.01, e=0.35)   # cushions
    sbox(m, c + V(0, 0.95, -0.42), (2.35, 0.62, 0.16), "#a8452e", edge=0.012, e=0.3)       # back
    for sx in (-1, 1):
        sbox(m, c + V(sx * 2.45, 0.6, 0), (0.18, 0.42, 0.48), "#963c28", edge=0.012, e=0.3)
    for i, col in enumerate(("#ffd23a", "#3bbf9a")):
        sbox(m, c + V(-2.05 + 4.1 * i, 0.95, -0.18), (0.22, 0.22, 0.08), col, rot(0.3 - 0.6 * i), 0.008, e=0.5)


def tvset(m, c, R, t, on=True):
    sbox(m, c + R @ V(0, 0.45, 0), (0.9, 0.45, 0.35), "#5a3a22", R, 0.012, e=0.3)
    sc = c + R @ V(0, 1.6, -0.05)
    sbox(m, sc, (0.85, 0.5, 0.05), "#24242c", R, 0.012, e=0.3)
    if on:
        col = mixc("#4fa8ff", "#8fd8ff", 0.5 + 0.5 * sin(5 * t))
        sbox(m, sc + R @ V(0, 0, 0.04), (0.76, 0.42, 0.02), col, R, 0.0, e=0.3)


def lamp(m, c, on=1.0):
    tube(m, [c + V(0, 0.02, 0), c + V(0, 1.9, 0)], 0.04, 81, "#3a3d44")
    blob(m, c + V(0, 0.03, 0), (0.25, 0.03, 0.25), 81, "#3a3d44")
    blob(m, c + V(0, 2.1, 0), (0.32, 0.25, 0.32), 81, mixc("#6a5a3a", "#ffe08a", on), edge=0.01)


def switch(m, c, on=1.0):
    """wall switch facing +z; on=1 lever up"""
    sbox(m, c, (0.16, 0.24, 0.03), "#fbfbf7", edge=0.008, e=0.3)
    tube(m, [c + V(0, 0, 0.03), c + V(0, 0.12 * (2 * on - 1), 0.1)], 0.035, 81, "#e5262f" if on < 0.5 else "#2fa84f", 0.006)


def dog(m, base, yaw, t, mood="neutral", blink=False, look=0.0, s=1.0, wag=1.0, lie=0.0):
    """sitting brown dog, front = +z after yaw. mood: neutral / yawn / sleep / happy"""
    A = rot(yaw)
    b = base + A @ V(0, (0.42 - 0.2 * lie) * s, -0.1 * s)
    blob(m, b, (0.32 * s, 0.4 * s - 0.15 * lie * s, 0.42 * s), 81, "#b8783a", A @ tilt(-0.25 + 0.25 * lie), 0.012)
    blob(m, b + A @ V(0, -0.05 * s, 0.25 * s), (0.2 * s, 0.25 * s, 0.12 * s), 81, "#f2dcb6", A, 0.008)     # chest
    hd = b + A @ V(0, (0.5 - 0.35 * lie) * s, (0.28 + 0.2 * lie) * s)
    blob(m, hd, (0.3 * s, 0.27 * s, 0.28 * s), 81, "#c4843f", A, 0.012)
    sn = hd + A @ V(0, -0.08 * s, 0.25 * s)
    blob(m, sn, (0.16 * s, 0.12 * s, 0.14 * s), 81, "#f2dcb6", A, 0.008)
    blob(m, sn + A @ V(0, 0.05 * s, 0.13 * s), (0.06 * s, 0.045 * s, 0.04 * s), 81, "#24242c", A)
    for sx in (-1, 1):
        ear = hd + A @ V(sx * 0.27 * s, 0.05 * s, -0.02 * s)
        blob(m, ear + A @ V(sx * 0.04 * s, -0.12 * s, 0), (0.08 * s, 0.2 * s, 0.05 * s), 81, "#7a4a22", A @ roll(-sx * 0.25), 0.008)
    eyes(m, hd + A @ V(0, 0.08 * s, 0.25 * s), A, 1.3 * s, look=look, blink=blink or mood == "sleep")
    if mood == "yawn":
        mo = sn + A @ V(0, -0.13 * s, 0.06 * s)
        blob(m, mo, (0.1 * s, 0.13 * s, 0.05 * s), 81, "#5c1218", A, 0.008)
        blob(m, mo + A @ V(0, -0.07 * s, 0.03 * s), (0.06 * s, 0.04 * s, 0.03 * s), 81, "#ee7a7a", A)
    elif mood == "happy":
        blob(m, sn + A @ V(0, -0.12 * s, 0.07 * s), (0.05 * s, 0.06 * s, 0.03 * s), 81, "#ee7a7a", A)   # tongue
    for sx in (-1, 1):
        blob(m, base + A @ V(sx * 0.14 * s, 0.06 * s, 0.25 * s + 0.25 * lie * s), (0.07 * s, 0.06 * s, 0.11 * s), 81, "#c4843f", A, 0.006)
        blob(m, base + A @ V(sx * 0.26 * s, 0.12 * s, -0.25 * s), (0.12 * s, 0.12 * s, 0.18 * s), 81, "#b8783a", A, 0.008)
    tl = base + A @ V(0, 0.2 * s, -0.5 * s)
    tube(m, [tl, tl + A @ V(0.2 * s * sin(9 * t) * wag, 0.25 * s, -0.12 * s)], 0.045 * s, 81, "#b8783a", 0.006)
    if mood == "sleep":
        zzz(m, hd + V(0.35 * s, 0.4 * s, 0), t, 0.8 * s)
    return hd


def phone(m, c, R=np.eye(3), s=1.0, lit=True):
    sbox(m, c, (0.13 * s, 0.24 * s, 0.02 * s), "#24242c", R, 0.006, e=0.3)
    if lit:
        sbox(m, c + R @ V(0, 0, 0.022 * s), (0.11 * s, 0.21 * s, 0.004 * s), "#7fd0ff", R, 0.0, e=0.3)


def tank(m, c):
    tube(m, [c + V(0, 0.05, 0), c + V(0, 1.15, 0)], 0.2, 81, "#2fa84f", 0.012)
    blob(m, c + V(0, 1.15, 0), (0.2, 0.12, 0.2), 81, "#2fa84f", edge=0.012)
    tube(m, [c + V(0, 1.25, 0), c + V(0, 1.42, 0)], 0.05, 81, "#c9ccd4", 0.008)
    blob(m, c + V(0, 1.45, 0), (0.09, 0.05, 0.09), 81, "#e5262f", edge=0.006)
    sbox(m, c + V(0, 0.65, 0.2), (0.12, 0.14, 0.01), "#fbfbf7", edge=0.004, e=0.3)       # white label


def mask(m, head, H, tank_top=None, k=1.0):
    """clear oxygen mask over the mouth (the mouth stays visible inside), straps and hose to the tank"""
    if k < 0.02:
        return
    c = head + H @ V(0, -0.29, 0.58 + 0.04 * (1 - k))
    halo(m, c, 0.2, "#9fe0ff", H, 0.028, 25)
    halo(m, c + H @ V(0, 0, -0.02), 0.13, "#d8f4ff", H, 0.018, 21)
    for sx in (-1, 1):
        tube(m, [c + H @ V(sx * 0.2, 0.02, -0.02), head + H @ V(sx * 0.6, -0.12, 0.05)], 0.018, 81, "#3a7ad0")
    if tank_top is not None:
        mid = lerp(c, tank_top, 0.5) + V(0, -0.5, 0.1)
        tube(m, [c + H @ V(0, -0.2, 0), mid, tank_top], 0.03, 81, "#9fe0ff", 0.006)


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


def ac(m, c, on=0.0, t=0.0):
    sbox(m, c, (1.2, 0.32, 0.25), "#f4f6f8", edge=0.012, e=0.3)
    sbox(m, c + V(0, -0.22, 0.12), (1.05, 0.05, 0.08), "#c9ccd4", edge=0.006, e=0.3)
    blob(m, c + V(0.95, 0.12, 0.26), (0.05,) * 3, 81, "#2fa84f" if on > 0.5 else "#e5262f")
    for i in range(4):
        tube(m, [c + V(-1.0, 0.05 - 0.07 * i, 0.26), c + V(0.8, 0.05 - 0.07 * i, 0.26)], 0.008, 81, "#c9ccd4")


def bubble(m, c, k, t):
    """thought bubble with a tiny yawning face in it"""
    if k < 0.02:
        return
    blob(m, c, (0.55 * k, 0.45 * k, 0.12 * k), 81, "#fbfbf7", edge=0.012)
    for i, (dx, dy, r) in enumerate(((-0.45, -0.55, 0.1), (-0.65, -0.8, 0.06))):
        blob(m, c + V(dx * k, dy * k, 0), (r * k,) * 3, 81, "#fbfbf7", edge=0.008)
    f = c + V(0, 0, 0.12 * k)
    blob(m, f, (0.25 * k, 0.25 * k, 0.05 * k), 81, "#ffd9b0", edge=0.008)
    for sx in (-1, 1):
        a = np.linspace(0.3, pi - 0.3, 7)
        tube(m, [f + V(sx * 0.09 * k + 0.05 * k * cos(u), 0.06 * k - 0.03 * k * sin(u), 0.05 * k) for u in a], 0.012 * k, 81, INK)
    op = 0.6 + 0.4 * abs(sin(2 * t))
    blob(m, f + V(0, -0.1 * k, 0.05 * k), (0.06 * k, 0.09 * k * op, 0.01 * k), 81, "#5c1218")


def rings(m, a, b, t, k=1.0, col="#ffd23a"):
    """sound rings travelling from a to b"""
    d = unit(b - a)
    R = np.column_stack([unit(np.cross(V(0, 1, 0), d)), V(0, 1, 0), d]) if abs(d[1]) < 0.9 else np.eye(3)
    for j in range(3):
        u = (t * 1.1 + j / 3) % 1
        halo(m, lerp(a, b, u), (0.12 + 0.25 * u) * k, col, R @ rot(pi / 2), 0.03 * k, 15, -0.9, 0.9)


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


# ---------------------------------------------------------------- worlds
def room(m, o, floor, wall, side):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), floor, edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, -4.8), (13, 7, 0.2), wall, edge=0.0, e=0.4)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 7.5, 7, 2), (0.2, 7, 8), side, edge=0.0, e=0.4)


SOFA = K + V(0, 0, -1.75)
SEATX = {"Papa": -1.35, "Mum": -0.45, "Didi": 0.45, "Hero": 1.35}
DOGP = K + V(2.45, 0, -0.75)
TVR = rot(pi + 0.55)
TVP = K + V(-2.6, 0, 1.4)
LAMP = K + V(-3.3, 0, -2.6)
SWP = K + V(-2.75, 2.3, -4.55)


def living(m, o):
    room(m, o, "#7a5232", "#a0703c", "#94663a")
    sofa(m, SOFA)
    # rug, side table, window with night sky, photo frames
    blob(m, o + V(0, 0.02, 0.2), (3.0, 0.02, 1.6), 81, "#c4843f")
    blob(m, o + V(0, 0.035, 0.2), (2.4, 0.02, 1.2), 81, "#e0a050")
    sbox(m, o + V(2.4, 3.2, -4.58), (1.0, 0.8, 0.05), "#1a2a5a", edge=0.012, e=0.3)
    blob(m, o + V(2.7, 3.5, -4.52), (0.18, 0.18, 0.02), 81, "#fbf2c0")
    for i in range(4):
        blob(m, o + V(1.8 + 0.3 * i, 2.8 + 0.25 * sin(3 * i), -4.52), (0.03,) * 3, 81, "#fbf2c0")
    for p, q in ((V(1.4, 3.2, -4.5), V(3.4, 3.2, -4.5)), (V(2.4, 2.4, -4.5), V(2.4, 4.0, -4.5))):
        tube(m, [o + p, o + q], 0.06, 81, "#e8e2d4")
    for i, col in enumerate(("#ffd23a", "#e23a6a")):
        sbox(m, o + V(-1.2 + 1.1 * i, 3.4, -4.58), (0.35, 0.28, 0.04), col, edge=0.01, e=0.3)
    lamp(m, LAMP)
    sbox(m, o + V(3.6, 0.4, -2.2), (0.4, 0.4, 0.4), "#5a3a22", edge=0.01, e=0.3)
    p = o + V(4.2, 0, -3.4)
    tube(m, [p + V(0, 0.1, 0), p + V(0, 0.8, 0)], 0.4, 81, "#b5562e", 0.012)
    blob(m, p + V(0, 1.5, 0), (0.6, 0.7, 0.5), 81, "#3b8a3a", edge=0.012)


def friendroom(m, o):
    room(m, o, "#8a5a3a", "#e07a3a", "#d06a2a")
    sbox(m, o + V(-1.8, 3.2, -4.58), (0.6, 0.8, 0.04), "#2a5fd0", edge=0.01, e=0.3)
    sbox(m, o + V(1.6, 3.6, -4.58), (0.7, 0.5, 0.04), "#ffd23a", edge=0.01, e=0.3)
    sbox(m, o + V(2.5, 0.35, -3.0), (1.4, 0.35, 0.9), "#3b4a8a", edge=0.012, e=0.3)     # bed
    blob(m, o + V(2.0, 0.8, -3.3), (0.5, 0.18, 0.35), 81, "#fbfbf7", edge=0.01)


def lab(m, o):
    room(m, o, "#7a6a5a", "#c8b48a", "#bca880")
    for i in range(3):
        sbox(m, o + V(-3.5 + 3.5 * i, 4.2, -4.55), (0.9, 0.5, 0.05), "#fbfbf7", edge=0.01, e=0.3)
        for j in range(3):
            tube(m, [o + V(-4.1 + 3.5 * i, 4.4 - 0.2 * j, -4.48), o + V(-2.9 + 3.5 * i - 0.3 * j, 4.4 - 0.2 * j, -4.48)], 0.02, 81, "#9aa0aa")
    table(m, o + V(-3.6, 0, -3.2), 1.0)
    for i, col in enumerate(("#e5262f", "#2fa84f", "#2a5fd0")):
        c = o + V(-4.2 + 0.5 * i, 1.3, -3.2)
        tube(m, [c + V(0, -0.2, 0), c + V(0, 0.15, 0)], 0.12, 81, col, 0.01)


def brainroom(m, o):
    room(m, o, "#8a5060", "#b87088", "#ac6680")
    for j in range(5):
        halo(m, o + V(0, -1.0, -4.55), 4.5 + 1.3 * j, "#d89ab0" if j % 2 else "#e6b4c4", np.eye(3), 0.1, 41, 0.15, pi - 0.15)


def world(m):
    a = np.linspace(-200, 200, 161)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    living(m, K)
    friendroom(m, FR)
    lab(m, LB)
    brainroom(m, BR)


# ---------------------------------------------------------------- places
CPK = K + V(0.4, 0, 0.9)             # hero standing alone in the living room
DOSTP = FR + V(0, 0, 0)
SCIP = LB + V(-1.6, 0, -0.6)
V1P = LB + V(0.1, 0, -0.9)
V2P = LB + V(1.6, 0, -0.9)
TK1 = LB + V(0.75, 0, -1.5)
TK2 = LB + V(2.3, 0, -1.5)
DOGS = [LB + V(0.0 + 1.05 * i, 0, -0.5 - 0.25 * (i % 2)) for i in range(3)]
BRP = BR + V(0, 2.4, -1.8)
ACP = BR + V(0, 5.0, -4.4)
HTANK = K + V(2.25, 0, -1.0)         # tank beside the hero's seat


def seat_head(sp):
    x = SEATX[sp.name]
    return V(x, 0.82 + 1.67, -1.55 + 0.05) + K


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


OPEN = F(K + V(0.45, 0, -1.4), 1.75, 13.8, 0, 1.3, 46)
NIGHT = "dusk"
DAY = "noon"
PINK = "dawn"
SH = lambda sp: seat_head(sp)
FL_END = LINES[8][1]          # "karna."


def build_shots():
    S = []
    add = lambda name, t0, fr, light=NIGHT, punch=None: S.append((name, t0, fr, light, punch))
    # 1 one yawned... the whole house yawned / why?
    add("open", 0.0, OPEN, NIGHT, Lw(0, 2))
    add("chain", Lw(0, 5) - 0.4, F(K + V(0.7, 0, -1.5), 2.1, 9.8, 6, 0.7, 44), NIGHT, None)
    add("kyun", Lw(0, 10) - 0.05, F(SH(hero), -0.35, 6.3, -10, 0.4, 38), NIGHT, Lw(0, 14))
    # 2 night, TV: Papa... Mummy... Didi... you... and the dog
    add("tv", L(1) - 0.04, F(K + V(-0.8, 0, -1.0), 1.7, 10.5, -28, 1.4, 46), NIGHT, Lw(1, 2))
    add("papa2", Lw(1, 3) - 0.08, F(SH(papa), -0.35, 5.0, 10, 0.4, 38), NIGHT, Lw(1, 5))
    add("mumdidi", Lw(1, 7) - 0.08, F(K + V(0, 0, -1.5), 2.4, 6.6, 4, 0.5, 42), NIGHT, Lw(1, 8))
    add("herodog", Lw(1, 9) - 0.12, F(K + V(1.9, 0, -1.1), 1.6, 6.8, -6, 0.6, 44), NIGHT, Lw(1, 11))
    # 3 Papa took the whole family down with one yawn. Without touching anyone.
    add("domino", L(2) - 0.04, F(K + V(0.45, 0, -1.4), 1.7, 13.0, 8, 1.6, 46), NIGHT, Lw(2, 7))
    add("bina", Lw(2, 9) - 0.05, F(SH(papa), -0.45, 5.6, 10, 0.4, 40), NIGHT, Lw(2, 10))
    # 4 you tried to hold it: jaw stuck, eyes watering... lost
    add("rok", L(3) - 0.04, F(SH(hero), -0.5, 5.6, -8, 0.4, 40), NIGHT, Lw(3, 3))
    add("atka", Lw(3, 5) - 0.05, F(SH(hero), -0.25, 4.4, -4, 0.3, 36), NIGHT, Lw(3, 7))
    add("haar", Lw(3, 10) - 0.05, F(SH(hero), -0.6, 6.2, 12, 0.6, 42), NIGHT, Lw(3, 10))
    # 5 friend laughs on a video call: low oxygen! wear a mask!
    add("call", L(4) - 0.04, F(SH(hero), -0.6, 5.6, -14, 0.4, 40), NIGHT, Lw(4, 1))
    add("dost", Lw(4, 4) - 0.05, F(HEAD(DOSTP, dost), -0.5, 5.4, 6, 0.4, 40), DAY, Lw(4, 9))
    # 6 you put on an oxygen mask... and yawned inside it
    add("mask", L(5) - 0.04, F(K + V(1.5, 0, -1.3), 1.9, 7.0, -12, 0.8, 42), NIGHT, Lw(5, 3))
    add("andar", Lw(5, 5) - 0.05, F(SH(hero), -0.3, 4.4, -6, 0.3, 36), NIGHT, Lw(5, 10))
    # 7 an experiment: people breathed pure oxygen; they yawned just as much
    add("lab", L(6) - 0.04, F(LB + V(-0.1, 0, -1.0), 1.9, 12.8, 4, 1.4, 46), DAY, Lw(6, 1))
    add("volun", Lw(6, 5) - 0.05, F(LB + V(0.85, 0, -0.9), 2.3, 8.2, 0, 0.5, 42), DAY, Lw(6, 11))
    add("clip", Lw(6, 12) - 0.05, F(HEAD(SCIP, sci), -0.5, 5.2, 18, 0.4, 40), DAY, Lw(6, 14))
    # 8 so not oxygen... then what?
    add("nahi", L(7) - 0.04, F(HEAD(CPK, hero), -0.6, 6.8, 4, 0.4, 40), NIGHT, Lw(7, 5))
    # 9 the follow joke
    add("page", L(8) - 0.04, F(CPK, 2.3, 7.0, 4, 0.6, 40), NIGHT, Lw(8, 5))
    add("offsw", Lw(8, 11) - 0.05, F(K + V(-1.75, 0, -1.6), 2.4, 8.4, -6, 0.6, 44), NIGHT, Lw(8, 17))
    add("agar", Lw(8, 19) - 0.05, F(CPK, 2.4, 5.4, 6, 0.1, 40), NIGHT, Lw(8, 22))
    add("stare", Lw(8, 24) - 0.05, F(CPK + V(0.45, 0, -0.2), 1.9, 8.0, 4, -0.1, 42), NIGHT, None)
    # 10 the twist: scientists' best guess, a yawn is the brain's AC
    add("twist", L(9) - 0.04, F(HEAD(CPK, hero), -0.4, 5.0, -6, 0.3, 38), NIGHT, Lw(9, 2))
    add("brain", Lw(9, 3) - 0.05, F(BRP + V(0, 0.4, 0), 0.0, 8.0, 0, 0.4, 46), PINK, Lw(9, 11))
    # 11 a long cool breath, the jaw stretches... the hot brain cools a little
    add("saans", L(10) - 0.04, F(HEAD(CPK, hero), -0.5, 5.4, 8, 0.3, 40), NIGHT, Lw(10, 2))
    add("jabda", Lw(10, 4) - 0.05, F(HEAD(CPK, hero), -0.2, 4.4, -6, 0.3, 36), NIGHT, Lw(10, 5))
    add("thanda", Lw(10, 6) - 0.05, F(BRP, 0.1, 6.8, -8, 0.3, 44), PINK, Lw(10, 10))
    # 12 to catch it, seeing is enough. Hearing too. Thinking too.
    add("dekh", L(11) - 0.04, F(K + V(0.0, 0, 0.5), 2.2, 11.5, -8, 0.9, 46), NIGHT, Lw(11, 5))
    add("sun", Lw(11, 8) - 0.12, F(HEAD(CPK, hero) + V(-0.6, 0, -0.6), -0.6, 7.2, -10, 0.4, 42), NIGHT, Lw(11, 9))
    add("soch", Lw(11, 10) - 0.12, F(HEAD(CPK, hero) + V(0.3, 0, 0), -0.3, 6.0, -8, 0.4, 40), NIGHT, Lw(11, 11))
    # 13 in an experiment most dogs caught a human's yawn. Poor dog.
    add("doglab", L(12) - 0.04, F(LB + V(-0.4, 0, -0.7), 1.5, 11.5, 14, 1.4, 46), DAY, None)
    add("sciyawn", Lw(12, 3) - 0.1, F(HEAD(SCIP, sci), -0.5, 5.6, 22, 0.4, 40), DAY, Lw(12, 4))
    add("dogs", Lw(12, 7) - 0.05, F(DOGS[1] + V(0, 0.5, 0), 0.0, 5.6, 6, 0.8, 44), DAY, Lw(12, 9))
    add("bechara", Lw(12, 12) - 0.05, F(DOGS[1] + V(0, 0.8, 0), 0.0, 3.6, 4, 0.4, 40), DAY, Lw(12, 13))
    # 14 nobody knows for sure yet
    add("shrug", L(13) - 0.04, F(HEAD(SCIP, sci), -0.6, 5.6, 14, 0.4, 40), DAY, Lw(13, 5))
    # 15 watching this... you yawned too, right? Yes, you. And now... Papa is opening his mouth again
    add("you", L(14) - 0.04, F(HEAD(CPK, hero), -0.45, 5.2, -4, 0.3, 38), NIGHT, Lw(14, 4))
    add("haan", Lw(14, 8) - 0.05, F(HEAD(CPK, hero), -0.25, 5.3, 4, 0.2, 34), NIGHT, Lw(14, 9))
    add("papaend", Lw(14, 11) - 0.05, F(SH(papa), -0.4, 5.8, 6, 0.4, 40), NIGHT, Lw(14, 15))
    add("back", END - 0.5, OPEN, NIGHT, None)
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


def sit(m, t, sp, expr="neutral", yaw=0.0, hands=None, talk=0, nod=0.0, turn=0.0, bank=0.0, stretch=0.0, lean=0.0):
    """sitting on the sofa; stretch 0..1 = both arms up (big yawn)"""
    x = SEATX[sp.name]
    hip = K + V(x, 0.82, -1.55)
    o = hip - V(0, LEG * sp.tall, 0)
    feet = [(K + V(x + 0.2 * d, 0.0, -0.55), None) for d in (-1, 1)]
    if hands is None:
        rest = [hip + V(0.55 * d, 0.05, 0.45) for d in (-1, 1)]
        up = [hip + V(0.75 * d, 2.35, 0.1) for d in (-1, 1)]
        hands = [lerp(r, u, stretch) for r, u in zip(rest, up)]
    return P(m, t, sp, o, yaw=yaw, hands=hands, expression=expr, talk=talk, nod=nod - 0.12 * stretch, turn=turn, bank=bank, lean=lean - 0.1,
             feet=feet, id=sp.name)


YT = {}        # yawn times per shot: who yawns when (set in family())


def family(m, t, yawns=None, base=None, asleep=None, skip=(), stretch=True, dogmood=None, hero_on=True):
    """everyone on the sofa. yawns = {name: t0}, asleep = {name: t_fall}"""
    yawns = yawns or {}
    base = base or {}
    asleep = asleep or {}
    out = {}
    order = (papa, mum, didi, hero) if hero_on else (papa, mum, didi)
    for sp in order:
        if sp.name in skip:
            continue
        b = base.get(sp.name, "content")
        nod = 0.0
        bank = 0.0
        ex, tk = b, 0
        st = 0.0
        if sp.name in yawns:
            t0 = yawns[sp.name]
            ex, tk = yface(t, t0, b, 1.1)
            st = yw(t, t0, 1.1) if stretch else 0.0
        if sp.name in asleep:
            k = ease(asleep[sp.name], asleep[sp.name] + 0.35, t)
            if k > 0.01:
                side = {"Papa": 0, "Mum": -1, "Didi": -1, "Hero": -1}[sp.name]
                nod = 0.35 * k
                bank = 0.3 * k * side
                if k > 0.5:
                    ex, tk = "blink", 0
                st = 0.0
        hd, H = sit(m, t, sp, ex, yaw=0.0, talk=tk, nod=nod, bank=bank, stretch=st)
        if sp.name in asleep and t > asleep[sp.name] + 0.4:
            zzz(m, hd + V(0.5, 0.55, 0.2), t, 0.7)
        out[sp.name] = (hd, H)
    if dogmood is not False:
        mood = "neutral"
        if "Dog" in yawns and yw(t, yawns["Dog"], 1.0) > 0.4:
            mood = "yawn"
        if "Dog" in asleep and t > asleep["Dog"]:
            mood = "sleep"
        if dogmood:
            mood = dogmood
        out["Dog"] = dog(m, DOGP, -0.25, t, mood, look=0.3 * sin(t), lie=ease(asleep.get("Dog", 999), asleep.get("Dog", 999) + 0.4, t))
    return out


def living_scene(m, t, n):
    tv_on = True
    if n != "offsw":
        tvset(m, TVP, TVR, t, tv_on)
    if n in ("open", "chain", "back"):
        ys = {"Papa": Lw(0, 2), "Mum": Lw(0, 5), "Didi": Lw(0, 6) + 0.15, "Hero": Lw(0, 7) + 0.35, "Dog": Lw(0, 9)}
        if n == "back":
            ys = {}
        family(m, t, ys, dogmood=None, skip=("Papa",) if n == "chain" else ())
        return
    if n == "kyun":
        hd, H = sit(m, t, hero, *yface(t, Lw(0, 10), face(t, "tired", [(Lw(0, 14), 90, "confused")]), 1.15),
                    stretch=yw(t, Lw(0, 10), 1.15))
        if t > Lw(0, 14) - 0.1:
            qmark(m, hd + V(0.78, 0.45, 0.3), ease(Lw(0, 14) - 0.1, Lw(0, 14) + 0.25, t), s=1.0)
            qmark(m, hd + V(-0.78, 0.3, 0.3), ease(Lw(0, 15), Lw(0, 15) + 0.25, t), "#2fa84f", 0.8)
        return
    if n in ("tv", "papa2", "mumdidi", "herodog"):
        ys = {"Papa": Lw(1, 5), "Mum": Lw(1, 7), "Didi": Lw(1, 8), "Hero": Lw(1, 9), "Dog": Lw(1, 11)}
        base = {"Papa": "content", "Mum": "happy", "Didi": "smirk", "Hero": "content"}
        skip = ()
        if n == "papa2":
            skip = ("Mum", "Didi", "Hero")
        if n == "mumdidi":
            skip = ("Papa", "Hero")
        if n == "herodog":
            skip = ("Papa", "Mum", "Didi")
        family(m, t, ys, base, skip=skip, dogmood=False if n in ("papa2", "mumdidi") else None)
        return
    if n == "domino":
        ys = {"Papa": Lw(2, 3)}
        fall = {"Mum": Lw(2, 5), "Didi": Lw(2, 6) - 0.1, "Hero": Lw(2, 6) + 0.25, "Dog": Lw(2, 7)}
        out = family(m, t, ys, {"Papa": "smirk", "Mum": "surprised", "Didi": "worried", "Hero": "scared"}, fall)
        return
    if n == "bina":
        h = K + V(SEATX["Papa"], 0.82, -1.55)
        k = ease(Lw(2, 9), Lw(2, 10), t)
        hands = [lerp(h + V(-0.55, 0.05, 0.45), h + V(-0.8, 1.2, 0.45), k), lerp(h + V(0.55, 0.05, 0.45), h + V(0.8, 1.2 + 0.05 * sin(8 * t), 0.45), k)]
        sit(m, t, papa, face(t, "smirk", [(Lw(2, 10), 90, "sly")]), hands=hands, nod=-0.05)
        return
    if n in ("rok", "atka", "haar"):
        x = SEATX["Hero"]
        h = K + V(x, 0.82, -1.55)
        hd0 = SH(hero)
        if n == "rok":
            k = ease(L(3), L(3) + 0.4, t)
            hands = [lerp(h + V(-0.55, 0.05, 0.45), hd0 + V(-0.62, -0.25, 0.25), k), lerp(h + V(0.55, 0.05, 0.45), hd0 + V(0.62, -0.25, 0.25), k)]
            sit(m, t, hero, face(t, "worried", [(Lw(3, 3), 90, "scared")]), hands=hands, bank=0.04 * sin(14 * t) * k)
            return
        if n == "atka":
            k = ease(Lw(3, 5) - 0.15, Lw(3, 5) + 0.1, t)
            sh = 0.05 * sin(30 * t) * k
            hd, H = sit(m, t, hero, "yawn" if k > 0.5 else "tired", talk=0 if k > 0.5 else 3, turn=sh,
                        hands=[hd0 + V(-0.62, -0.3, 0.25), hd0 + V(0.62, -0.3, 0.25)])
            if k > 0.5:
                stars(m, hd + V(0, 0.75, 0), t, 4, 0.35, "#ffd23a")
            if t > Lw(3, 7):
                tears(m, hd, t, 1.0, big=True)
            return
        st = ease(Lw(3, 10) - 0.1, Lw(3, 10) + 0.3, t)
        hd, H = sit(m, t, hero, "yawn" if t < Lw(3, 11) + 0.35 else "tired", stretch=st * (1 - ease(Lw(3, 11) + 0.3, Lw(3, 11) + 0.6, t)),
                    nod=0.1 * ease(Lw(3, 11) + 0.3, Lw(3, 11) + 0.6, t))
        return
    if n == "call":
        h = K + V(SEATX["Hero"], 0.82, -1.55)
        ph = h + V(-0.62, 0.85, 0.7)
        hd, H = sit(m, t, hero, face(t, "tired", [(Lw(4, 4), 90, "confused")]), hands=[ph + V(-0.08, -0.12, -0.02), h + V(0.55, 0.05, 0.45)])
        phone(m, ph + V(0, 0.08, 0.04), rot(0.3) @ tilt(-0.25), 1.6)
        return
    if n in ("mask", "andar"):
        hd0 = SH(hero)
        tk_top = HTANK + V(0, 1.45, 0)
        tank(m, HTANK)
        if n == "mask":
            k = ease(L(5) + 0.2, Lw(5, 4), t)
            hands = [lerp(K + V(0.8, 0.9, -1.1), hd0 + V(-0.3, -0.35, 0.55), k), lerp(K + V(1.9, 0.9, -1.1), hd0 + V(0.3, -0.35, 0.55), k)]
            hd, H = sit(m, t, hero, face(t, "determined", [(Lw(5, 4), 90, "content")]), hands=hands)
            mask(m, hd, H, tk_top, k)
            return
        ex, tk = yface(t, Lw(5, 10), face(t, "content", [(Lw(5, 6), 90, "worried")]), 1.0)
        hd, H = sit(m, t, hero, ex, talk=tk, stretch=yw(t, Lw(5, 10), 1.0))
        mask(m, hd, H, tk_top, 1.0)
        return
    if n == "nahi":
        h = hipof(hero, CPK)
        k = ease(L(7), L(7) + 0.4, t)
        u = ease(L(7) + 0.3, L(7) + 0.9, t)
        hd, H = stand(m, t, hero, CPK, 0.0, face(t, "angry", [(Lw(7, 3), 90, "confused")]),
                      hands=[h + V(-0.6, 0.5, 0.4), lerp(HEAD(CPK, hero) + V(0.4, -0.4, 0.5), h + V(1.3, 2.0, 0.2), u)], turn=0.35 * sin(9 * t) * (1 - ease(Lw(7, 2), Lw(7, 3), t)))
        # the mask flies away
        mc = lerp(HEAD(CPK, hero) + V(0.3, -0.3, 0.6), HEAD(CPK, hero) + V(2.6, 0.9, -0.5), u)
        halo(m, mc, 0.2, "#9fe0ff", rot(4 * u) @ tilt(0.4), 0.028, 25)
        if t > Lw(7, 5) - 0.1:
            qmark(m, HEAD(CPK, hero) + V(0.78, 0.45, 0.3), ease(Lw(7, 5) - 0.1, Lw(7, 5) + 0.25, t), "#ffd23a", 0.85)
            qmark(m, HEAD(CPK, hero) + V(-0.78, 0.3, 0.3), ease(Lw(7, 5), Lw(7, 5) + 0.25, t), "#2fa84f", 0.75)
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
            up_ = ease(Lw(8, 19), Lw(8, 19) + 0.35, t)
            shake = 0.3 * sin(13 * t) * ease(Lw(8, 23), Lw(8, 24), t)
            stand(m, t, hero, CPK, 0.0, face(t, "smirk", [(Lw(8, 21), 90, "sly")]), turn=shake, lean=0.2 * up_,
                  hands=[None, h + V(0.55, 0.9 + 0.6 * up_, 0.6)])
            return
        end = FL_END + 0.05
        shake = 0.26 * sin(13 * t) * (1 - ease(end - 0.15, end, t))
        stand(m, t, hero, CPK, 0.0, face(t, "sly", [(end, 90, "neutral"), (end + 0.55, end + 0.65, "blink")]), turn=shake)
        k = ease(end + 0.02, end + 0.4, t)
        if k > 0.01:    # the dog walks in at his feet and stares too
            dog(m, CPK + V(lerp(2.6, 1.05, k), 0, 0.45), -0.15 if k > 0.9 else -1.3, t, "neutral", look=-0.1, s=1.15,
                blink=end + 0.85 < t < end + 0.95, wag=0.3)
        return
    if n == "offsw":
        k = ease(Lw(8, 17) - 0.1, Lw(8, 17) + 0.1, t)
        switch(m, SWP, 1 - k)
        lamp(m, LAMP, 1 - k)
        ys = {"Papa": Lw(8, 12) + 0.45}
        family(m, t, ys, {"Papa": "content"}, {}, stretch=False, dogmood=False, hero_on=False, skip=("Didi", "Mum"))
        return
    if n in ("twist", "saans", "jabda", "you", "haan"):
        h = hipof(hero, CPK)
        hd0 = HEAD(CPK, hero)
        if n == "twist":
            k = ease(L(9), L(9) + 0.35, t)
            hd, _ = stand(m, t, hero, CPK, -0.1, face(t, "sly", [(Lw(9, 2), 90, "excited")]), hands=[h + V(-0.6, 0.5, 0.4), h + V(0.65, 0.7 + 0.7 * k, 0.5)])
            stars(m, hd + V(0, 0.75, 0), t, 4, 0.35)
            return
        if n == "saans":
            ex, tk = yface(t, Lw(10, 1), "content", 1.6)
            hd, H = stand(m, t, hero, CPK, 0.1, ex, talk=tk, nod=-0.12 * yw(t, Lw(10, 1), 1.6))
            k = ease(L(10), Lw(10, 3), t)
            for i in range(4):     # cool blue air spirals into the mouth
                u = (t * 1.3 + i / 4) % 1
                a = 6 * u + i
                c = hd + H @ V(0, -0.3, 0.6) + V((1.4 * (1 - u)) * cos(a), (0.6 * (1 - u)) * sin(a) + 0.4 * (1 - u), 0.5 * (1 - u))
                blob(m, c, (0.09 * k + 0.005,) * 3, 81, "#8fd8ff", edge=0.006)
            return
        if n == "jabda":
            st = ease(Lw(10, 4) - 0.1, Lw(10, 5), t)
            hd, H = stand(m, t, hero, CPK, -0.05, "yawn" if t < Lw(10, 6) + 0.3 else "content",
                          hands=[lerp(h + V(-0.6, 0.5, 0.4), h + V(-0.75, 2.6, 0.1), st), lerp(h + V(0.6, 0.5, 0.4), h + V(0.75, 2.6, 0.1), st)],
                          nod=-0.15 * st)
            for sx in (-1, 1):     # stretch marks beside the jaw
                tube(m, [hd + V(sx * 0.75, -0.35, 0.3), hd + V(sx * 0.95, -0.25 - 0.1 * abs(sin(6 * t)), 0.3)], 0.03, 81, "#ffd23a")
            return
        if n == "you":
            lean_ = ease(Lw(14, 3), Lw(14, 4), t)
            stand(m, t, hero, CPK, 0.0, face(t, "smirk", [(Lw(14, 4), 90, "sly")]), lean=0.22 * lean_,
                  hands=[h + V(-0.6, 0.5, 0.4), h + V(0.55, 1.0 + 0.4 * lean_, 0.7)])
            return
        ex, tk = yface(t, Lw(14, 9) + 0.25, "smirk", 0.9, pre="smirk")
        stand(m, t, hero, CPK, 0.0, ex, talk=tk, lean=0.15, nod=0.06 * sin(5 * t))
        return
    if n in ("dekh", "sun", "soch"):
        h = hipof(hero, CPK)
        if n == "dekh":
            pp = K + V(-1.25, 0, 0.5)
            ex, tk = yface(t, L(11) + 0.3, "content", 1.2)
            stand(m, t, papa, pp, 0.5, ex, talk=tk, hands=[hipof(papa, pp) + V(-0.75, 2.2 * yw(t, L(11) + 0.3, 1.2) + 0.4, 0.2), None])
            ex2, tk2 = yface(t, Lw(11, 5), face(t, "neutral", [(L(11) + 0.5, Lw(11, 5) - 0.2, "surprised")]), 1.1)
            stand(m, t, hero, CPK + V(0.6, 0, -0.1), -0.5, ex2, talk=tk2, nod=-0.1 * yw(t, Lw(11, 5), 1.1))
            return
        if n == "sun":
            pp = CPK + V(-1.3, 0, -2.8)
            exp, tkp = yface(t, Lw(11, 8) - 0.2, "content", 1.2)
            phd, _ = stand(m, t, papa, pp, 0.5, exp, talk=tkp, nod=-0.1 * yw(t, Lw(11, 8) - 0.2, 1.2))
            rings(m, phd + V(0.5, -0.3, 0.6), HEAD(CPK, hero) + V(-0.7, 0.0, 0.1), t, 1.6, "#ffe36a")
            ex, tk = yface(t, Lw(11, 9) + 0.1, "thinking", 0.7)
            stand(m, t, hero, CPK, -0.3, ex, talk=tk, hands=[HEAD(CPK, hero) + V(-0.68, 0.05, 0.25), None], turn=-0.15)
            return
        k = ease(Lw(11, 10) - 0.1, Lw(11, 10) + 0.25, t)
        ex, tk = yface(t, Lw(11, 11) - 0.05, "thinking", 0.6)
        hd, _ = stand(m, t, hero, CPK, 0.0, ex, talk=tk, hands=[h + V(-0.6, 0.6, 0.45), h + V(0.65, 0.9, 0.5)])
        bubble(m, hd + V(1.15, 0.55, 0.2), k, t)
        return
    if n == "papaend":
        k = ease(Lw(14, 11), Lw(14, 11) + 0.4, t)
        ex, tk = yface(t, Lw(14, 14) + 0.05, "sly", 1.6, pre="sly")
        sit(m, t, papa, ex, talk=tk, nod=-0.05 * k, stretch=yw(t, Lw(14, 14) + 0.05, 1.6))
        return


def friend_scene(m, t, n):
    h = hipof(dost, DOSTP)
    tk = talk_shape(WORDS, t, line=4) if t >= Lw(4, 5) - 0.05 else 0
    ex = face(t, "laugh", [(Lw(4, 5), Lw(4, 9), "smirk"), (Lw(4, 9), 90, "excited")])
    if tk:
        ex = "smirk" if t < Lw(4, 9) else "excited"
    ph = h + V(0.45, 1.1, 0.6)
    hd, _ = stand(m, t, dost, DOSTP, 0.0, ex, talk=tk, hands=[h + V(-0.62, 0.55 + 0.25 * abs(sin(9 * t)) * (t < Lw(4, 5)), 0.4), ph],
                  bob=0.04 * abs(sin(10 * t)) * (t < Lw(4, 5)))
    phone(m, ph + V(0, 0.15, 0.05), rot(-0.3) @ tilt(-0.2), 1.5)
    if t < Lw(4, 5):
        tears(m, hd, t)        # laughing tears


def lab_scene(m, t, n):
    if n in ("lab", "volun", "clip"):
        for sp, p, tk_ in ((v1, V1P, TK1), (v2, V2P, TK2)):
            tank(m, tk_)
            t0 = Lw(6, 11) + (0.0 if sp is v1 else 0.25)
            ex, tk = yface(t, t0, "content", 1.1)
            hd, H = stand(m, t, sp, p, 0.0, ex, talk=tk, nod=-0.1 * yw(t, t0, 1.1))
            mask(m, hd, H, tk_ + V(0, 1.45, 0), 1.0)
        h = hipof(sci, SCIP)
        tick = ease(Lw(6, 12), Lw(6, 13), t) if n == "clip" else 0.0
        cb = h + V(0.3, 0.75, 0.55)
        stand(m, t, sci, SCIP, 0.5, face(t, "thinking", [(Lw(6, 11) + 0.1, Lw(6, 12), "surprised"), (Lw(6, 12), 90, "confused")]),
              hands=[cb + V(-0.2, -0.1, 0), cb + V(0.15 + 0.05 * sin(9 * t) * (n == "clip"), 0.1, 0.05)])
        clipboard(m, cb + V(0, 0.05, 0.05), rot(0.5) @ tilt(-0.3), 1.0, tick)
        return
    if n in ("doglab", "sciyawn", "dogs", "bechara"):
        h = hipof(sci, SCIP)
        ty = Lw(12, 4) - 0.05
        ex, tk = yface(t, ty, "content", 1.3)
        if n in ("doglab", "sciyawn"):
            k = yw(t, ty, 1.3)
            stand(m, t, sci, SCIP, 0.7, ex, talk=tk, nod=-0.12 * k,
                  hands=[h + V(-0.55, 0.6 + 1.7 * k, 0.45 - 0.3 * k), h + V(0.55, 0.6 + 1.7 * k, 0.45 - 0.3 * k)])
            if k < 0.1:
                clipboard(m, h + V(-0.45, 0.75, 0.6), rot(0.7) @ tilt(-0.3), 0.9)
        for i, dp in enumerate(DOGS):
            t0 = Lw(12, 9) + 0.25 * i
            mood = "yawn" if yw(t, t0, 1.0) > 0.4 else "neutral"
            if n == "bechara":
                mood = "sleep" if t > Lw(12, 13) else ("yawn" if t < Lw(12, 12) + 0.3 else "neutral")
                if i != 1:
                    continue
            dog(m, dp, -0.35, t, mood, look=-0.6, lie=ease(Lw(12, 13), Lw(12, 13) + 0.4, t) if n == "bechara" else 0.0)
        return
    if n == "shrug":
        h = hipof(sci, SCIP)
        k = ease(L(13) + 0.1, Lw(13, 2), t)
        hd, _ = stand(m, t, sci, SCIP, 0.4, face(t, "confused", [(Lw(13, 5), 90, "worried")]),
                      hands=[h + V(-0.75, 0.6 + 0.55 * k, 0.5), h + V(0.75, 0.6 + 0.55 * k, 0.5)], nod=0.05 * sin(4 * t))
        for i, (d, s0) in enumerate(((V(-0.72, 0.35, 0.3), Lw(13, 1)), (V(0.72, 0.5, 0.3), Lw(13, 4)))):
            qmark(m, hd + d, ease(s0 - 0.1, s0 + 0.25, t), ["#e5262f", "#2a5fd0"][i], 0.75)


def brain_scene(m, t, n):
    if n == "brain":
        on = ease(Lw(9, 11) - 0.1, Lw(9, 11) + 0.2, t)
        ac(m, ACP, on, t)
        brain(m, BRP, 1.0 - 0.3 * on, t, "hot" if on < 0.5 else "happy", 1.0, cool=on)
        return
    k = ease(Lw(10, 7), Lw(10, 10) + 0.2, t)
    ac(m, ACP, 1.0, t)
    brain(m, BRP, 0.8 * (1 - k), t, "hot" if k < 0.6 else "happy", 1.0, cool=1.0)
    if k > 0.7:
        stars(m, BRP + V(0, 1.0, 0.3), t, 5, 0.7, "#bfe6ff")


ZONE = {}
for z, names in {"living": "open chain kyun tv papa2 mumdidi herodog domino bina rok atka haar call mask andar nahi page offsw agar stare "
                           "twist saans jabda dekh sun soch you haan papaend back",
                 "friend": "dost",
                 "lab": "lab volun clip doglab sciyawn dogs bechara shrug",
                 "brain": "brain thanda"}.items():
    for nm in names.split():
        ZONE[nm] = z


def animate(m, t):
    n = getattr(m, "shot", None) or SHOT(t)
    {"living": living_scene, "friend": friend_scene, "lab": lab_scene, "brain": brain_scene}[ZONE[n]](m, t, n)


CUES = [
    (0.15, "click"), (Lw(0, 2), "pass"), (Lw(0, 6), "pass"), (Lw(0, 14), "chime"),
    (L(1), "click"), (Lw(1, 5), "pass"), (Lw(1, 8), "pass"), (Lw(1, 11), "chime"),
    (Lw(2, 3), "rumble"), (Lw(2, 5), "thump"), (Lw(2, 7), "thump"), (Lw(2, 10), "chime"),
    (Lw(3, 3), "click"), (Lw(3, 6), "crack"), (Lw(3, 10), "pass"),
    (L(4), "click"), (Lw(4, 4), "chime"), (Lw(4, 9), "click"),
    (Lw(5, 3), "click"), (Lw(5, 10), "thump"),
    (L(6), "pass"), (Lw(6, 11), "pass"), (Lw(6, 13), "click"),
    (L(7), "pass"), (Lw(7, 5), "chime"),
    (Lw(8, 5), "chime"), (Lw(8, 17), "click"), (Lw(8, 23), "pass"), (FL_END + 0.1, "click"),
    (L(9), "rumble"), (Lw(9, 11), "chime"), (Lw(10, 2), "pass"), (Lw(10, 10), "chime"),
    (Lw(11, 5), "pass"), (Lw(11, 8), "click"), (Lw(11, 10), "chime"),
    (L(12), "pass"), (Lw(12, 9), "pass"), (Lw(12, 13), "thump"),
    (Lw(13, 2), "click"), (L(14), "pass"), (Lw(14, 8), "chime"), (Lw(14, 15), "rumble"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES, signs=("OK",))

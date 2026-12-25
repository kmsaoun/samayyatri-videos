"""Sachchi Kahaani #24: Patang Ka Pul (a boy's kite carries the first line over the Niagara gorge, 1848).
Animation engine + our bean cast. Built from sk23's scene.py (F(), cam2(), face(), sbox())."""

import json
from math import pi, sin, cos
from pathlib import Path

import numpy as np

from engine.animation import turn, gesture
from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube, put
from engine.core import V, ease, lerp, rot, roll, tilt, sat, unit, roundmesh
from engine.environments import lantern, terrain, pine, house
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words_full.json").read_text(encoding="utf-8"))
LINES = json.loads((HERE / "lines.json").read_text())
END = round(LINES[-1][1] + 0.4, 2)


def Lw(line, k):
    return [w for w in WORDS if w["line"] == line][k]["s"]


def Le(line, k):
    return [w for w in WORDS if w["line"] == line][k]["e"]


def L(i):
    return LINES[i][0]


TOP = 5.0                       # cliff top height
GOR = V(0, 0, 0)                # the Niagara gorge (river runs along Z between x=-3 and x=3)
FER = V(90, 0, 0)               # the ferry landing, other country
BAL = V(0, 0, 90)               # balcony explainer
CHN = V(-90, 0, 0)              # China drone gorge

# ---------------------------------------------------------------- cast (bean)
hero = B("Boy", "#2f9fd8", hat="trapper", hatcol="#d8342c", hatband="#f5e3c4", scarf="#f2c21c", belt="#5a3418",
         collar="", tall=0.84, buttons="")
eng = B("Engineer", "#2f6b4f", hat="top", hatcol="#1d1b22", hatband="#c9a227", glasses=True, beard="goatee",
        beardcol="#8a8580", tall=1.05, buttons="#c9a227")
doubt = B("Doubter", "#e8892a", hat="flat", hatcol="#6b4a2a", stubble=True, fat=1.22, buttons="")
rival = B("Cannon", "#7d3fb5", hat="bowler", hatcol="#16161c", mustache="handlebar", beardcol="#2a1d16", sash="#d8342c",
          tall=1.08, fat=1.12, buttons="")
crowd = [B("C1", "#f2d21c", hair="bun", haircol="#2a1d16", glasses=True, fat=1.1, buttons=""),
         B("C2", "#f4f6f8", hair="curly", haircol="#8a4a24", tall=1.02, buttons=""),
         B("C3", "#c8342c", hat="peaked", hatcol="#24346a", tall=0.88, buttons="")]
CAST = (hero, eng, doubt, rival, *crowd)

INK = "#24242c"
STRING = "#3a2a1a"
KITE_R, KITE_Y = "#e5262f", "#f6c337"


# ---------------------------------------------------------------- props
def sbox(m, pos, size, col, R=np.eye(3), edge=0.012, e=0.22):
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(22, 16)
    b = np.sign(q) * np.abs(q) ** e
    nn = unit(np.sign(q) * np.abs(q) ** (2 - e) / size) @ R.T
    put(m, (b * size) @ R.T + pos, 81, col, edge, n=nn)


def kite(m, c, t, s=1.0, eyes=False, look=0.0, yaw=0.0):
    """diamond kite facing +Z (turned by yaw), tail hanging down. Returns the bridle point."""
    R = rot(yaw) @ roll(0.12 * sin(1.7 * t))
    sbox(m, c, (0.42 * s, 0.42 * s, 0.018 * s), KITE_R, R @ roll(pi / 4), 0.016, e=0.5)
    blob(m, c + R @ V(0, 0, 0.022 * s), (0.022 * s, 0.55 * s, 0.006), 81, KITE_Y, R)
    blob(m, c + R @ V(0, 0.08 * s, 0.022 * s), (0.42 * s, 0.022 * s, 0.006), 81, KITE_Y, R)
    pts = []
    for i in range(7):
        y = -0.6 * s - 0.22 * s * i
        pts.append(c + R @ V(0.09 * s * sin(3 * t + 0.8 * i) * (i / 6), y, -0.02))
    tube(m, [c + R @ V(0, -0.58 * s, 0)] + pts, 0.012 * s, 81, STRING)
    for i in (2, 4, 6):
        blob(m, pts[i], (0.08 * s, 0.035 * s, 0.02 * s), 81, KITE_Y if i % 4 else "#2b4aa6", R, 0.006)
    if eyes:
        for x in (-0.12, 0.12):
            e = c + R @ V(x * s, 0.1 * s, 0.03 * s)
            blob(m, e, (0.085 * s, 0.1 * s, 0.02 * s), 81, "#fdfcf6", R, 0.008)
            blob(m, e + R @ V(0.03 * s * look, -0.01, 0.02 * s), (0.04 * s, 0.045 * s, 0.01 * s), 81, "#16161c", R)
    return c + R @ V(0, -0.1 * s, 0.05 * s)


def string(m, a, b, sag=0.5, r=0.018, col=STRING, n=14):
    pts = []
    for i in range(n + 1):
        u = i / n
        pts.append(lerp(a, b, u) - V(0, sag * 4 * u * (1 - u), 0))
    tube(m, pts, r, 81, col)


def cannon(m, p, elev=0.45, recoil=0.0, yaw=0.0):
    """cannon on two wheels at p (ground), barrel points +X turned by yaw. Returns the muzzle."""
    R = rot(yaw)
    d = R @ V(cos(elev), sin(elev), 0)
    br = p + R @ V(-0.35 - 0.25 * recoil, 0.62, 0)
    mz = br + d * 1.5
    tube(m, [br, mz], 0.19, 81, "#2e3036", 0.016)
    blob(m, br, (0.24, 0.24, 0.24), 81, "#2e3036", edge=0.014)
    blob(m, mz, (0.06, 0.22, 0.22), 81, "#1a1b1f", R)
    for z in (-0.34, 0.34):
        blob(m, p + R @ V(-0.3 - 0.25 * recoil, 0.42, z), (0.42, 0.42, 0.06), 81, "#7a4a1e", R, 0.016)
        blob(m, p + R @ V(-0.3 - 0.25 * recoil, 0.42, z * 1.12), (0.1, 0.1, 0.06), 81, "#c9a227", R)
    sbox(m, p + R @ V(-0.9 - 0.25 * recoil, 0.25, 0), (0.6, 0.08, 0.12), "#7a4a1e", R @ roll(0.35), 0.012)
    return mz, d


def teacup(m, p, s=1.0):
    blob(m, p, (0.13 * s, 0.11 * s, 0.13 * s), 81, "#fdfcf6", edge=0.01)
    blob(m, p + V(0, 0.085 * s, 0), (0.11 * s, 0.015, 0.11 * s), 81, "#a0622a")
    blob(m, p + V(0.15 * s, 0.0, 0), (0.05 * s, 0.06 * s, 0.02 * s), 81, "#fdfcf6", edge=0.008)


def drone(m, c, t):
    sbox(m, c, (0.32, 0.09, 0.32), "#3a3d44", edge=0.012)
    for a in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4):
        tip = c + V(0.55 * cos(a), 0.05, 0.55 * sin(a))
        tube(m, [c, tip], 0.035, 81, "#2a2c31")
        blob(m, tip + V(0, 0.07, 0), (0.28, 0.012, 0.28), 81, "#b9bec8", edge=0.006)
    blob(m, c + V(0, -0.02, 0.33), (0.05, 0.04, 0.02), 81, "#ff3b30" if int(t * 4) % 2 else "#ffd23a")
    return c + V(0, -0.1, 0)


def sack(m, p, s=1.0):
    blob(m, p + V(0, 0.32 * s, 0), (0.3 * s, 0.34 * s, 0.28 * s), 81, "#b98a4a", edge=0.014)
    blob(m, p + V(0, 0.68 * s, 0), (0.1 * s, 0.06 * s, 0.1 * s), 81, "#8a5a2a", edge=0.01)
    return p + V(0, 0.74 * s, 0)


def splash(m, p, t, t0):
    if t < t0:
        return
    age = t - t0
    for i in range(10):
        a = 2 * pi * i / 10
        h = 1.6 * sin(min(pi, age * 3.2)) * (0.7 + 0.3 * sin(3 * i))
        blob(m, p + V(0.5 * age * cos(a), max(0.0, h * (1 - 0.15 * i % 3)), 0.5 * age * sin(a)),
             (0.18, 0.28 + 0.2 * (1 - sat(age)), 0.18), 81, "#eaf6ff", edge=0.008)


# ---------------------------------------------------------------- worlds
BOY = GOR + V(-4.1, TOP, 0.6)            # boy at the edge of the near cliff
KITE0 = GOR + V(-1.9, TOP + 4.8, -2.6)    # kite over the gorge
FAR = GOR + V(4.6, TOP, -6.5)            # far-side tree where it catches
ENGP = GOR + V(-6.4, TOP, 2.6)
DBP = GOR + V(-7.8, TOP, -0.6)
CANP = GOR + V(-4.9, TOP, 6.8)           # cannon wheels
RIVP = GOR + V(-6.6, TOP, 6.4)
CRW = [GOR + V(-8.2, TOP, 7.6), GOR + V(-7.6, TOP, 5.2), GOR + V(-8.4, TOP, 6.6)]
ENGF = GOR + V(4.9, TOP, -5.6)           # engineer on the far side catching the string
DECKZ = -1.0


def gorge(m):
    o = GOR
    for sx in (-1, 1):
        m.box(o + V(sx * 18, TOP / 2, 0), V(30, TOP, 90), 25, c=0.35 + 0.2 * sx)
        m.box(o + V(sx * 18, TOP + 0.06, 0), V(30, 0.12, 90), 24)
        for i in range(9):                                        # rocky lips
            m.ball(o + V(sx * 3.15, TOP * (0.25 + 0.08 * i % 0.7), -30 + 7 * i), (0.5, 0.9, 1.6), 25, n=16, m=10)
    m.box(o + V(0, 0.25, 0), V(6.4, 0.5, 90), 49)
    rng = np.random.default_rng(4)
    for i in range(22):                                           # ice on the rocks and banks
        x = rng.choice((-2.7, 2.7)) + rng.uniform(-0.2, 0.2)
        m.ball(o + V(x, 0.55, rng.uniform(-40, 30)), (0.4, 0.25, rng.uniform(0.6, 1.4)), 24, n=16, m=10)
    for i in range(16):
        x = rng.uniform(-30, -9)
        z = rng.uniform(-36, -8)
        pine(m, o + V(x, TOP, z), rng.uniform(4, 8), i)
        pine(m, o + V(-x, TOP, z + rng.uniform(-3, 3)), rng.uniform(4, 8), i + 20)
    pine(m, FAR + V(0.6, 0, -0.6), 4.5, 3)
    house(m, o + V(-14, TOP, -12), w=6, h=5, c=0.3)
    house(m, o + V(15, TOP, -16), w=6, h=5.5, c=0.7)


def ferry(m):
    o = FER
    m.box(o + V(0, 0.01, -2), V(40, 0.02, 30), 24)
    m.box(o + V(0, 0.12, -8.5), V(40, 0.2, 9), 49)
    for i in range(14):
        m.ball(o + V(-12 + 2 * i, 0.25, -8 + 2.5 * sin(i)), (0.9, 0.12, 0.7), 24, n=16, m=10)
    m.box(o + V(0, 0.45, -4.6), V(5, 0.3, 2.0), 44)                # dock
    sbox(m, o + V(1.2, 0.55, -7.4), (1.9, 0.38, 0.75), "#9a3a2a", edge=0.016)   # the ferry boat, stuck in ice
    sbox(m, o + V(1.0, 1.15, -7.4), (0.7, 0.3, 0.5), "#f1e6cc", edge=0.012)
    m.box(o + V(-2.4, 2.1, -3.6), V(0.12, 3.0, 0.12), 44)
    m.box(o + V(-2.4, 3.3, -3.55), V(0.08, 0.7, 2.6), 37, R=rot(pi / 2))   # NO FERRY board
    house(m, o + V(-8, 0, -1), w=6, h=6, c=0.4)
    house(m, o + V(8, 0, 1), w=6, h=5.5, c=0.8)
    for i in range(6):
        pine(m, o + V(-14 + 5.5 * i, 0, -15), 6 + i % 3, i + 50)
    m.box(o + V(0.9, 1.1, -0.9), V(1.2, 0.9, 0.06), 44)            # tally board
    sbox(m, o + V(-0.6, 0.3, 0.6), (0.4, 0.3, 0.35), "#8a5a2a", edge=0.012)   # crate


def balcony(m):
    o = BAL
    m.box(o + V(0, 0.01, 0), V(30, 0.02, 20), 24)
    m.box(o + V(0, 5, -2.2), V(14, 10, 0.3), 31, c=0.4)            # cream wall
    m.box(o + V(0, 3.0, -1.2), V(3.0, 0.16, 1.9), 44)              # balcony floor
    m.box(o + V(0, 3.5, -0.3), V(3.0, 0.9, 0.08), 32, c=0.3)       # balcony rail
    m.box(o + V(0, 4.4, -2.0), V(1.2, 1.9, 0.05), 34)              # door
    for x in (-4.5, 4.5):
        m.box(o + V(x, 4.8, -2.0), V(1.2, 1.3, 0.05), 34)
    pine(m, o + V(-6, 0, -0.5), 5, 7)


def china(m):
    o = CHN
    for sx in (-1, 1):
        m.box(o + V(sx * 26, 6, 0), V(30, 12, 90), 25, c=0.5)
        m.box(o + V(sx * 26, 12.06, 0), V(30, 0.12, 90), 24)
    m.box(o + V(0, 0.25, 0), V(22, 0.5, 90), 49)
    for sx in (-1, 1):                                            # bridge towers
        for z in (-0.9, 0.9):
            m.box(o + V(sx * 11.6, 17.5, z - 3), V(0.7, 11, 0.7), 38)
        m.box(o + V(sx * 11.6, 22.8, -3), V(0.8, 0.6, 2.6), 38)
    m.box(o + V(-10.2, 14.0, 1.5), V(3.4, 1.3, 0.12), 51)          # 1400 m board
    rng = np.random.default_rng(9)
    for i in range(14):
        pine(m, o + V(rng.uniform(-40, -12), 12, rng.uniform(-30, -8)), rng.uniform(5, 9), i + 70)
        pine(m, o + V(rng.uniform(12, 40), 12, rng.uniform(-30, -8)), rng.uniform(5, 9), i + 90)


def world(m):
    a = np.linspace(-140, 140, 113)
    terrain(m, a, a, lambda x, z: 0 * x)
    gorge(m)
    ferry(m)
    balcony(m)
    china(m)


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
    return Shot(name, t0, keys, light=light, shadow=((float(a[0]), 0, float(a[2])), 18), sd=sd)


FL0 = Lw(8, 0)
FL_END = Le(8, 18)                     # "karna."
BEAT_END = L(9)
OPEN = F(BOY + V(1.6, 0, -1.4), 2.6, 11.0, -22, 1.8, 48)


def build_shots():
    S = []
    add = lambda name, t0, fr, light="noon", punch=None: S.append((name, t0, fr, light, punch))
    add("open", 0.0, OPEN, punch=Lw(0, 2))
    add("kiteup", Lw(0, 6) - 0.05, F(KITE0, -0.6, 6.4, 10, -1.6, 46), punch=Lw(0, 7))
    add("bridgeq", Lw(0, 10) - 0.05, F(GOR + V(-2.4, TOP, -1.5), 1.4, 16, 12, 2.0, 52), punch=Lw(0, 11))
    add("gorge", L(1), F(GOR + V(0, 2.5, -6), 1.0, 22, 4, 6.0, 52), punch=Lw(1, 5))
    add("water", Lw(1, 7) - 0.05, F(GOR + V(0, 0.6, -4), 0.8, 6.2, 8, 1.0, 46), punch=Lw(1, 8))
    add("engineer", L(2), F(ENGP, 2.4, 6.6, 14, 0.2, 40), punch=Lw(2, 4))
    add("prize", Lw(2, 9) - 0.05, F(ENGP, 2.9, 7.4, 4, 0.3, 42), punch=Lw(2, 10))
    add("doubter", L(3), F(DBP, 2.4, 6.2, 18, 0.2, 40), punch=Lw(3, 4))
    add("teakite", Lw(3, 5) - 0.05, F(DBP + V(0.9, 0, 0.5), 3.2, 7.0, 8, 0.2, 42), punch=Lw(3, 6))
    add("cannonin", L(4), F(RIVP + V(0.4, 0, 0.6), 1.9, 9.2, 26, 0.3, 44), punch=Lw(4, 2))
    add("boast", Lw(4, 4) - 0.05, F(RIVP, 2.4, 6.0, 20, 0.2, 40), punch=Lw(4, 5))
    add("crowd", L(5), F(GOR + V(-7.3, TOP, 5.4), 2.2, 11.8, 8, 0.6, 46), punch=Lw(5, 2))
    add("fly", L(6), F(BOY + V(0.9, 0, -1.2), 3.2, 10.0, -26, 0.0, 46), "dusk", Lw(6, 3))
    add("snap", Lw(6, 4) - 0.05, F(BOY + V(0.5, 0, -0.6), 2.4, 7.6, 16, 0.4, 44), "night", Lw(6, 10))
    add("ferry", L(7), F(FER + V(-1.3, 0, -3.8), 2.4, 12.0, 8, 0.8, 46), punch=Lw(7, 1))
    add("stuck", Lw(7, 2) - 0.05, F(FER + V(-0.3, 0, 0.4), 1.7, 6.4, 8, 0.4, 42), punch=Lw(7, 7))
    add("allreal", FL0, F(BOY, 2.3, 7.2, 14, 0.3, 42), punch=Lw(8, 4))
    add("kitepul", Lw(8, 7) - 0.06, F(BOY + V(1.6, 0, 0.8), 1.3, 4.6, 8, 0.0, 40), punch=Lw(8, 9))
    add("agar", Lw(8, 11) - 0.05, F(BOY, 2.3, 5.6, 16, 0.1, 40), punch=Lw(8, 15))
    add("stare", Lw(8, 16) - 0.04, F(BOY + V(0.55, 0, 0.3), 2.4, 7.2, 12, 0.0, 42), punch=Lw(8, 17))
    add("again", L(9), F(BOY + V(0.9, 0, -1.2), 3.2, 10.0, -26, 0.0, 46), punch=Lw(9, 3))
    add("taut", Lw(9, 8) - 0.05, F(BOY + V(0.6, 0, -0.4), 2.6, 7.0, 10, 0.3, 44), punch=Lw(9, 9))
    add("caught", Lw(9, 10) - 0.25, F(FAR + V(-0.2, 0, 0.6), 2.8, 10.0, -14, 0.6, 46), punch=Lw(9, 10))
    add("fire", L(10), F(CANP + V(-0.7, 0, -0.1), 1.8, 8.0, 28, 0.4, 44), punch=Lw(10, 3))
    add("sink", Lw(10, 4) - 0.05, F(GOR + V(0.4, 0.6, 5.0), 1.6, 9.0, -14, 3.0, 48), punch=Lw(10, 6))
    add("cry", Lw(10, 8) - 0.05, F(RIVP, 2.4, 6.0, 18, 0.2, 40), punch=Lw(10, 9))
    add("ruko", L(11), F(BOY, 2.3, 5.8, 12, 0.2, 40), punch=Lw(11, 1))
    add("balcony", Lw(11, 6) - 0.05, F(BAL + V(0, 0, -0.5), 3.3, 10.8, 6, 0.6, 46), punch=Lw(11, 9))
    add("pull", Lw(11, 11) - 0.05, F(BAL + V(0, 2.0, -0.4), 2.0, 7.4, 14, 0.4, 44), punch=Lw(11, 13))
    add("chain", L(12), F(GOR + V(-1.0, TOP, DECKZ), 0.9, 7.0, -8, 1.2, 44), punch=Lw(12, 2))
    add("chain2", Lw(12, 4) - 0.05, F(GOR + V(0.6, TOP, DECKZ), 0.9, 6.0, 14, 0.6, 42), punch=Lw(12, 6))
    add("chain3", Lw(12, 7) - 0.05, F(GOR + V(0, TOP, DECKZ), 0.8, 9.5, -4, 1.6, 46), punch=Lw(12, 11))
    add("deck", Lw(12, 12) - 0.05, F(GOR + V(-3.0, TOP, DECKZ + 1.2), 1.6, 12.0, 30, 2.0, 48), punch=Lw(12, 13))
    add("drone", L(13), F(CHN + V(0.0, 24.0, -3), 0.0, 6.5, 10, -1.6, 46), punch=Lw(13, 3))
    add("long", Lw(13, 11) - 0.05, F(CHN + V(-1.5, 17.0, -3), 0.0, 44.0, 4, 2.0, 54), punch=Lw(13, 12))
    add("callback", L(14), F(BOY + V(0.4, 0, 0), 2.9, 7.4, 14, 0.2, 42), punch=Lw(14, 4))
    add("battery", Lw(14, 6) - 0.05, F(BOY + V(1.6, 3.2, -1.6), 0.6, 6.0, 12, 0.0, 44), punch=Lw(14, 9))
    add("back", Le(14, 11) + 0.02, F(BOY + V(0.6, 0, -0.8), 2.4, 9.4, 26, 0.4, 46), punch=None)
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
ZONE = {}
for z, names in {"fer": "ferry stuck", "bal": "balcony pull", "chn": "drone long"}.items():
    for n in names.split():
        ZONE[n] = z


def SHOT(t):
    best = SHOTS[0].name
    for s in SHOTS:
        if s.start <= t + 1e-6:
            best = s.name
    return best


def face(t, base, beats=()):
    for a, b, f in beats:
        if a <= t < b:
            return f
    for a, b, f in beats:
        if a - 0.09 <= t < a:
            return "blink"
    return base


P = pose


def kite_pos(t, k=1.0):
    return KITE0 + V(0.5 * sin(0.9 * t), 0.35 * sin(1.3 * t) + 0.0, 0.3 * sin(0.7 * t))


def boy_fly(m, t, expr, kite_at=None, yaw=-0.05, look=0.0, eyes=False, tug=True, ks=1.0):
    """boy at the cliff edge holding the kite string; kite over the gorge."""
    kp = kite_at if kite_at is not None else kite_pos(t)
    tg = 0.12 * sin(3.1 * t) if tug else 0.0
    hand = BOY + V(0.45, 2.25 + tg, -0.25)
    P(m, t, hero, BOY, yaw=yaw, nod=-0.12, hands=[BOY + V(-0.35, 1.7, 0.25), hand], expression=expr, id="boy")
    br = kite(m, kp, t, ks, eyes=eyes, look=look)
    string(m, hand + V(0.05, 0.05, 0), br, sag=0.7)
    return hand


# ---------------------------------------------------------------- acting

def gorge_scene(m, t, n):
    # river foam always moves
    for i in range(14):
        z = ((t * 3.2 + 6.1 * i) % 60) - 40
        blob(m, GOR + V(-2.2 + 0.33 * (i * 7 % 13), 0.55, z), (0.45, 0.1, 0.9), 81, "#eef7fb")
    if n in ("open", "kiteup", "bridgeq", "back"):
        tt = 0.0 if n == "back" else t
        boy_fly(m, tt if n == "back" else t, face(t, "determined", [(Lw(0, 6), Lw(0, 10), "smile"), (Lw(0, 10), 90, "excited")])
                if n != "back" else "determined")
        if n == "bridgeq":   # a ghost line of the bridge that isn't there yet
            k = ease(Lw(0, 10), Lw(0, 12), t)
            for i in range(9):
                if i / 9 < k:
                    blob(m, GOR + V(-3 + 0.75 * i, TOP - 0.2, DECKZ), (0.16, 0.06, 0.5), 81, "#9ad1f0")
        return
    if n in ("gorge", "water"):
        boy_fly(m, t, "content")
        if n == "water":
            for i in range(4):
                blob(m, GOR + V(-1.2 + 0.9 * i, 0.9 + 0.3 * abs(sin(5 * t + i)), -3.2 + 0.5 * i), (0.25, 0.2, 0.25), 81, "#ffffff")
        return
    if n in ("engineer", "prize"):
        rope = ENGP + V(0.6, 1.25, 0.45)
        blob(m, rope, (0.32, 0.32, 0.1), 81, "#b98a4a", edge=0.012)        # coil of rope
        blob(m, rope, (0.15, 0.15, 0.11), 81, "#7a5530")
        if n == "engineer":
            P(m, t, eng, ENGP, yaw=0.8, turn=turn(t, L(2), L(2) + 0.6, 0.4, -0.2), nod=0.05,
              hands=[ENGP + V(-0.4, 1.4, 0.4), rope + V(0.1, 0.1, 0)],
              expression=face(t, "worried", [(Lw(2, 5), 90, "thinking")]), id="eng")
        else:
            up_ = ease(Lw(2, 9) - 0.1, Lw(2, 10), t)
            bc = ENGP + V(0, 1.3 + 0.55 * up_, 0.75)
            m.box(bc, V(1.4, 0.7, 0.06), 50)
            P(m, t, eng, ENGP, yaw=0.1, hands=[bc + V(-0.55, -0.25, 0), bc + V(0.55, -0.25, 0)],
              expression=face(t, "neutral", [(Lw(2, 10), 90, "happy")]), id="eng")
        return
    if n in ("doubter", "teakite"):
        if n == "doubter":
            cup = DBP + V(0.55, 1.65 + 0.05 * sin(5 * t), 0.5)
            teacup(m, cup)
            P(m, t, doubt, DBP, yaw=0.45, turn=0.1 * sin(3 * t), nod=0.1 * sin(12 * t), lean=-0.1,
              hands=[DBP + V(-0.7, 1.5 + 0.3 * abs(sin(9 * t)), 0.4), cup + V(0.08, -0.05, 0)], talk=talk_shape(WORDS, t, line=3),
              expression=face(t, "laugh", [(Lw(3, 2), Lw(3, 5), "smirk")]), id="doubt")
        else:
            # the joke picture: a teacup flying in under a kite
            k = ease(Lw(3, 5), Lw(3, 7), t)
            kp = DBP + V(3.2 - 1.8 * k, 4.6 + 0.2 * sin(4 * t), 0.4)
            br = kite(m, kp, t, 0.9)
            cup = kp + V(0, -1.6, 0)
            string(m, br, cup + V(0, 0.15, 0), sag=0.05, r=0.012)
            teacup(m, cup, 1.2)
            P(m, t, doubt, DBP, yaw=0.3, nod=0.15 * sin(12 * t), lean=-0.15, hands=[DBP + V(-0.7, 1.4, 0.4), DBP + V(0.7, 1.5, 0.4)],
              talk=talk_shape(WORDS, t, line=3), expression="laugh", id="doubt")
            P(m, t, crowd[1], DBP + V(-1.3, 0, -0.8), yaw=0.4, nod=0.12 * sin(11 * t), expression="laugh", id="C2")
        return
    if n in ("cannonin", "boast", "crowd"):
        wk = ease(L(4) - 0.2, Lw(4, 3), t) if n == "cannonin" else 1.0
        cp = CANP + V(0, 0, 2.2 * (1 - wk))
        rp = RIVP + V(0, 0, 2.2 * (1 - wk))
        cannon(m, cp)
        talk = talk_shape(WORDS, t, line=4) if n == "boast" else 0
        hand = cp + V(-0.75, 1.0, 0.25) if n != "boast" else rp + V(0.6, 2.2 + 0.2 * sin(6 * t), 0.5)
        P(m, t, rival, rp, yaw=0.5 if n != "boast" else 0.2, turn=0.12 * sin(4 * t) if n == "boast" else 0,
          lean=0.12 * (1 - wk) if n == "cannonin" else -0.06, hands=[cp + V(-0.75, 0.9, -0.2), hand], talk=talk,
          bob=0.08 * abs(sin(7 * t)) * (1 - wk),
          expression=face(t, "smirk", [(Lw(4, 5), 90, "laugh")]) if n == "boast" else "smirk", id="rival")
        if n == "crowd":
            for i, c in enumerate(crowd):
                ch = abs(sin(8 * t + i))
                P(m, t, c, CRW[i], yaw=-0.6 + 0.3 * i, bob=0.1 * ch,
                  hands=[CRW[i] + V(-0.45, 2.2 + 0.4 * ch, 0.3), CRW[i] + V(0.45, 2.2 + 0.4 * (1 - ch), 0.3)],
                  expression=["excited", "happy", "laugh"][i], id=c.name)
            P(m, t, doubt, DBP + V(1.4, 0, 3.8), yaw=-0.4, nod=0.1 * sin(9 * t), expression="happy", id="doubt")
            P(m, t, hero, BOY + V(0.3, 0, 1.6), yaw=-0.5, nod=0.12, expression=face(t, "worried", [(Lw(5, 2), 90, "sad")]), id="boy")
        return
    if n in ("fly", "snap"):
        if n == "fly":
            rise = ease(L(6), Lw(6, 3) + 0.3, t)
            kp = lerp(BOY + V(1.2, 3.0, -1.0), KITE0, rise)
            boy_fly(m, t, face(t, "determined", [(Lw(6, 3), 90, "excited")]), kite_at=kp)
        else:
            cut = Lw(6, 10) - 0.05
            if t < cut:
                boy_fly(m, t, face(t, "tired", [(Lw(6, 7), 90, "worried")]))
            else:
                fall = ease(cut, cut + 0.9, t)
                kp = kite_pos(t) + V(0.6 * fall, -9.5 * fall * fall, 0)
                kite(m, kp, t, 1.0)
                hand = BOY + V(0.45, 2.0, -0.25)
                string(m, hand, hand + V(0.7, -0.6, -0.4), sag=0.05)
                P(m, t, hero, BOY, yaw=0.55, lean=-0.1, hands=[BOY + V(-0.6, 2.4, 0.3), hand],
                  expression=face(t, "shock", [(cut + 0.6, 90, "cry")]), id="boy")
            m.air.snow(m.eye, t, count=220, span=14)
        return
    if n in ("allreal", "kitepul", "agar", "stare"):
        if n == "kitepul":
            hop = 0.15 * abs(sin(7 * (t - Lw(8, 7)))) * (t < Lw(8, 9) + 0.7)
            kite(m, BOY + V(1.6, 1.3 + hop, 0.8), t, 1.1, yaw=0.15)
            return
        if n == "allreal":
            kite(m, BOY + V(1.3, 1.2, 0.5), t, 1.0, yaw=0.15)      # resting on a rock beside him
            P(m, t, hero, BOY, yaw=0.25, nod=0.05 * sin(4 * t), hands=[BOY + V(-0.7, 1.9, 0.5), BOY + V(0.7, 1.9, 0.5)],
              expression=face(t, "happy", [(Lw(8, 4), 90, "smirk")]), id="boy")
        elif n == "agar":
            up_ = ease(Lw(8, 11), Lw(8, 11) + 0.35, t)
            P(m, t, hero, BOY, yaw=0.3, turn=0.1 * sin(5 * t), lean=0.12 * up_, hands=[None, BOY + V(0.7, 1.4 + 0.5 * up_, 0.6)],
              expression=face(t, "smirk", [(Lw(8, 13), 90, "sly")]), id="boy")
        else:
            end = FL_END + 0.05
            shake = 0.26 * sin(13 * t) * ease(Lw(8, 15), Lw(8, 16), t) * (1 - ease(end - 0.2, end, t))
            P(m, t, hero, BOY, yaw=0.3, turn=shake, lean=0.05 * (1 - ease(end, end + 0.3, t)),
              expression=face(t, "sly", [(end, 90, "neutral"), (end + 0.42, 90, "blink"), (end + 0.52, 90, "neutral")]), id="boy")
            k = ease(end + 0.05, end + 0.45, t)
            if k > 0.01:   # the kite with eyes slides in beside him and stares too
                kite(m, BOY + V(2.6 - 1.2 * k, 1.5, 0.6), t, 0.9, eyes=True, look=-1 + k, yaw=0.1)
        return
    if n in ("again", "taut", "caught"):
        if n == "again":
            rise = ease(L(9), Lw(9, 4) + 0.3, t)
            kp = lerp(BOY + V(1.2, 3.0, -1.0), KITE0, rise)
            boy_fly(m, t, face(t, "determined", [(Lw(9, 4), 90, "smile")]), kite_at=kp)
        elif n == "taut":
            land = ease(Lw(9, 7), Lw(9, 10), t)
            kp = lerp(KITE0, FAR + V(0.3, 3.2, -0.2), land)
            boy_fly(m, t, face(t, "surprised", [(Lw(9, 9), 90, "excited")]), kite_at=kp, tug=False)
        else:
            land = ease(Lw(9, 7), Lw(9, 10), t)
            kp = lerp(KITE0, FAR + V(0.3, 3.2, -0.2), land)
            br = kite(m, kp, t, 1.0)
            string(m, br, BOY + V(0.45, 2.25, -0.25), sag=1.2 - 0.6 * land)
            grab = ease(Lw(9, 10), Lw(9, 11) + 0.2, t)
            sp = lerp(br, ENGF + V(-0.4, 1.8, 0.3), 0.25)
            P(m, t, eng, ENGF, yaw=-0.7, lean=0.1 * grab, hands=[ENGF + V(-0.45, 1.5 + 0.6 * grab, 0.3), sp if grab > 0.5 else ENGF + V(0.4, 1.4, 0.3)],
              expression=face(t, "surprised", [(Lw(9, 10), 90, "laugh")]), id="eng")
            P(m, t, crowd[2], ENGF + V(0.8, 0, -1.1), yaw=-0.5, bob=0.1 * abs(sin(7 * t)) * grab,
              expression=face(t, "neutral", [(Lw(9, 10), 90, "excited")]), id="C3")
        return
    if n in ("fire", "sink", "cry"):
        boom = Lw(10, 3)
        mz, d = cannon(m, CANP, recoil=gesture(t, boom - 0.05, boom + 0.4))
        if n == "fire":
            m.uniforms["flash"] = 0.6 * gesture(t, boom - 0.03, boom + 0.25)
            if t > boom - 0.05:
                for i in range(6):
                    age = t - boom
                    blob(m, mz + d * (0.3 + 0.5 * age * (1 + 0.3 * i)) + V(0, 0.3 * age * i, 0.15 * sin(i)),
                         (0.35 + 0.4 * age, 0.35 + 0.4 * age, 0.35 + 0.4 * age), 81, "#d9dde3")
            P(m, t, rival, RIVP, yaw=0.5, lean=-0.15 * gesture(t, boom, boom + 0.5),
              hands=[RIVP + V(-0.5, 2.3, 0.3), RIVP + V(0.5, 2.3, 0.3)] if t > boom else [CANP + V(-0.75, 0.9, -0.2), CANP + V(-0.75, 1.0, 0.25)],
              expression=face(t, "determined", [(boom, 90, "surprised")]), id="rival")
        elif n == "sink":
            k = sat((t - Lw(10, 4) + 0.3) / 1.0)
            start = mz
            tgt = GOR + V(0.6, 0.4, 7.6)
            bp = lerp(start, tgt, k) + V(0, 2.4 * sin(pi * k), 0)
            if k < 1:
                blob(m, bp, (0.2, 0.2, 0.2), 81, "#1a1b1f", edge=0.012)
                string(m, mz, bp, sag=0.3, r=0.03, col="#b98a4a")
            else:
                string(m, mz, tgt + V(0, 0.2, 0), sag=0.1, r=0.03, col="#b98a4a")
            splash(m, tgt, t, Lw(10, 4) + 0.7)
        else:
            P(m, t, rival, RIVP, yaw=0.2, nod=-0.15, hands=[RIVP + V(-0.4, 1.6, 0.6), RIVP + V(0.4, 1.6, 0.6)],
              expression=face(t, "shock", [(Lw(10, 9), 90, "cry")]), id="rival")
            P(m, t, crowd[0], RIVP + V(-0.9, 0, -1.2), yaw=0.4, expression="confused", id="C1")
        return
    if n == "ruko":
        kite(m, BOY + V(1.3, 1.2, 0.5), t, 1.0, yaw=0.15)
        P(m, t, hero, BOY, yaw=0.2, turn=turn(t, L(11), L(11) + 0.4, -0.4, 0.15), nod=0.05 * sin(5 * t),
          hands=[BOY + V(-0.6, 2.2, 0.4), BOY + V(0.6, 1.5, 0.4)],
          expression=face(t, "surprised", [(Lw(11, 1), 90, "confused")]), id="boy")
        return
    if n in ("chain", "chain2", "chain3", "deck"):
        a, b = GOR + V(-3.4, TOP + 0.9, DECKZ), GOR + V(3.4, TOP + 0.9, DECKZ)
        stages = [(L(12) - 0.6, 0.025, STRING, 0.35), (Lw(12, 2) - 0.2, 0.06, "#f1e6cc", 0.3), (Lw(12, 6) - 0.2, 0.12, "#b98a4a", 0.25),
                  (Lw(12, 11) - 0.2, 0.18, "#7d8590", 0.2)]
        for j, (t0, r, col, sag) in enumerate(stages):
            if t > t0:
                k = ease(t0, t0 + 0.5, t)
                string(m, a + V(0, 0, 0.25 * j - 0.4), lerp(a, b, k) + V(0, 0, 0.25 * j - 0.4), sag=sag * k, r=r, col=col)
        for p in (a, b):
            m.box(p + V(0, -0.45, 0), V(0.3, 1.0, 0.3), 44)
        dk = ease(Lw(12, 12), Lw(12, 13) + 0.2, t)
        if dk > 0.01:
            m.box(GOR + V(0, TOP - 0.1, DECKZ) + V(0, 0, 0), V(6.8 * dk, 0.18, 1.6), 44)
            for z in (-0.8, 0.8):
                string(m, a + V(0, 0, z), lerp(a, b, dk) + V(0, 0, z), sag=0.25 * dk, r=0.06, col="#7d8590")
            for i, c in enumerate(crowd):
                P(m, t, c, GOR + V(-4.4 - 0.9 * i, TOP, DECKZ + 1.4 + 0.5 * i), yaw=0.5, bob=0.1 * abs(sin(7 * t + i)) * dk,
                  hands=[None, GOR + V(-4.0 - 0.9 * i, TOP + 2.4, DECKZ + 1.8 + 0.5 * i)],
                  expression=["excited", "laugh", "happy"][i], id=c.name)
        return
    if n == "callback":
        kite(m, BOY + V(1.2, 2.6, -0.6), t, 0.9, yaw=0.2)
        dp = BOY + V(1.9 - 1.0 * ease(L(14), Lw(14, 6), t), 3.7 + 0.15 * sin(3 * t), -0.8)
        drone(m, dp, t)
        P(m, t, hero, BOY, yaw=0.4, nod=-0.25, hands=[BOY + V(-0.5, 1.6, 0.4), BOY + V(0.5, 2.3, -0.2)],
          expression=face(t, "surprised", [(Lw(14, 4), 90, "smirk")]), id="boy")
        string(m, BOY + V(0.5, 2.3, -0.2), BOY + V(1.2, 2.5, -0.6), sag=0.05)
        return
    if n == "battery":
        kp = BOY + V(1.0, 3.6, -1.6)
        kite(m, kp, t, 0.9, yaw=0.1)
        dp = BOY + V(2.2, 3.9 + 0.1 * sin(4 * t), -1.6)
        drone(m, dp, t)
        if t > Lw(14, 9) - 0.1:     # a battery pops onto the kite
            bk = ease(Lw(14, 9) - 0.1, Lw(14, 9) + 0.2, t)
            sbox(m, kp + V(0, -0.15 + 0.3 * (1 - bk), 0.08), (0.12, 0.2 * bk + 0.01, 0.06), "#3fa34d", edge=0.01)
            blob(m, kp + V(0, 0.08 * bk, 0.08), (0.05, 0.03, 0.04), 81, "#c9a227")
        return


def ferry_scene(m, t, n):
    m.air.snow(m.eye, t, count=200, span=14)
    if n == "ferry":
        P(m, t, hero, FER + V(-0.4, 0.6, -4.0), yaw=-0.2 + 0.2 * sin(t), turn=0.3 * sin(2 * t),
          expression=face(t, "worried", [(Lw(7, 1), 90, "sad")]), id="boy")
        return
    # stuck: he sits on the crate; tally marks go up on the board, eight days
    k = int(8 * sat((t - Lw(7, 2)) / (Lw(7, 8) - Lw(7, 2))))
    for i in range(min(8, k + 1)):
        x = -0.4 + 0.11 * i if i < 4 else -0.4 + 0.11 * (i - 4) + 0.55
        if i in (3, 7):
            continue
        blob(m, FER + V(0.9 + x, 1.1, -0.86), (0.015, 0.28, 0.01), 81, "#fdfcf6")
    if k >= 4:
        tube(m, [FER + V(0.45, 0.85, -0.86), FER + V(0.85, 1.35, -0.86)], 0.015, 81, "#fdfcf6")
    if k >= 7:
        tube(m, [FER + V(1.0, 0.85, -0.86), FER + V(1.4, 1.35, -0.86)], 0.015, 81, "#fdfcf6")
    sp = FER + V(-0.6, -0.15, 0.6)
    P(m, t, hero, sp, yaw=0.3, nod=0.2, lean=0.15, hands=[sp + V(-0.3, 1.3, 0.55), sp + V(0.3, 1.25, 0.55)],
      expression=face(t, "tired", [(Lw(7, 7), 90, "sad")]), id="boy")


def bal_scene(m, t, n):
    wp = BAL + V(0, 3.08, -1.4)
    down = ease(Lw(11, 8), Lw(11, 10) + 0.2, t) if n == "balcony" else 1.0
    pull = ease(Lw(11, 12), Lw(11, 15) + 0.3, t) if n == "pull" else 0.0
    hand = wp + V(0.25, 2.0, 0.85)
    bag_bottom = BAL + V(0.25, 0.0 + 2.2 * pull, 0.9)
    top = sack(m, bag_bottom, 0.9)
    end = lerp(hand, top, down) if pull == 0 else top
    string(m, hand, end, sag=0.02, r=0.02, col="#d9c9a0")
    P(m, t, crowd[0], wp, yaw=0.0, nod=0.35, lean=0.2,
      hands=[hand + V(-0.05, 0.4 * pull * abs(sin(9 * t)), 0), wp + V(-0.5, 1.5, 0.6)],
      expression=face(t, "smile", [(Lw(11, 12), 90, "determined")]) if n == "pull" else "smile", id="C1")
    if n == "balcony":
        P(m, t, crowd[2], BAL + V(0.9, 0, 1.6), yaw=-0.3, nod=-0.3, expression="content", id="C3")


def chn_scene(m, t, n):
    a = CHN + V(-11.6, 23.0, -3)
    if n == "drone":
        k = ease(L(13) - 0.3, Lw(13, 10) + 0.5, t)
        dp = lerp(CHN + V(-1.3, 24.4, -3), CHN + V(1.1, 24.4, -3), k) + V(0, 0.15 * sin(3 * t), 0)
    else:
        k = 1.0
        dp = CHN + V(11.6, 24.2, -3)
    hook = drone(m, dp, t)
    string(m, a, hook, sag=0.6 * (1 - k) + 0.3, r=0.03, col="#e5262f")
    if n == "long":
        for z in (-0.6, 0.6):
            string(m, a + V(0, 0, z), CHN + V(11.6, 23.0, -3 + z), sag=3.5, r=0.08, col="#7d8590")


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "gor")
    {"gor": gorge_scene, "fer": ferry_scene, "bal": bal_scene, "chn": chn_scene}[z](m, t, n)


CUES = [
    (0.15, "wind"), (Lw(0, 7), "pass"), (Lw(0, 11), "chime"), (L(1), "wind"), (Lw(1, 8), "rumble"),
    (Lw(2, 4), "click"), (Lw(2, 10), "chime"), (Lw(3, 1), "thump"), (Lw(3, 6), "pass"),
    (L(4), "step"), (Lw(4, 5), "thump"), (L(5), "thump"), (Lw(6, 3), "wind"), (Lw(6, 10), "crack"),
    (Lw(7, 1), "thump"), (Lw(7, 7), "click"), (Lw(8, 7), "click"), (Lw(8, 15), "pass"), (FL_END + 0.1, "click"),
    (Lw(9, 3), "wind"), (Lw(9, 10), "chime"), (Lw(10, 3), "crack"), (Lw(10, 3) + 0.05, "rumble"), (Lw(10, 6) + 0.2, "thump"),
    (Lw(10, 9), "pass"), (L(11), "chime"), (Lw(11, 9), "pass"), (Lw(11, 13), "click"),
    (Lw(12, 2), "click"), (Lw(12, 6), "click"), (Lw(12, 11), "thump"), (Lw(12, 13), "chime"),
    (Lw(13, 3), "pass"), (Lw(13, 12), "rumble"), (Lw(14, 4), "pass"), (Lw(14, 9), "chime"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=("NO FERRY", "$5", "1400 m"))

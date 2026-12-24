"""Sachchi Kahaani #23: Khada Thaila (Margaret Knight's flat-bottom paper bag machine). Animation engine + our bean cast."""

import json
import os
from math import pi, sin, cos
from pathlib import Path

import numpy as np

from engine.animation import turn
from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube
from engine.core import V, ease, lerp, rot, roll, tilt, sat, unit
from engine.environments import lantern, terrain
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words_full.json").read_text(encoding="utf-8"))
LINES = json.loads((HERE / "lines.json").read_text())
END = round(LINES[-1][1] + 1.0, 2)


def Lw(line, k):
    return [w for w in WORDS if w["line"] == line][k]["s"]


def Le(line, k):
    return [w for w in WORDS if w["line"] == line][k]["e"]


def L(i):
    return LINES[i][0]


FAC = V(0, 0, 0)          # the paper-bag factory (day and night)
SHOP = V(60, 0, 0)        # the machine shop
COURT = V(-60, 0, 0)
LAB = V(0, 0, 60)         # white explainer room
KIR = V(60, 0, 60)        # kirana shop today
BIG = V(-60, 0, 60)       # 10 BILLION room

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#d63a7a", hair="braid", haircol="#2a1a12", apron="#f3e3c0", earrings=True, buttons="")
mazdoor = B("Mazdoor", "#8a5a2a", hat="flat", hatcol="#6b6f78", stubble=True, fat=1.2, buttons="")
rival = B("Rival", "#3b5bc4", hat="bowler", hatcol="#1a1a22", mustache="walrus", beardcol="#2a2020", tie="#d8342c",
          tall=1.07, buttons="#c9a227")
judge = B("Judge", "#9aa0a8", hair="balding", haircol="#f2f2f2", beard="full", beardcol="#f2f2f2", collar="#ffffff",
          fat=1.18, buttons="")
smith = B("Smith", "#a8322a", hat="peaked", hatcol="#24346a", beard="full", beardcol="#1f1716", apron="#5a3418",
          fat=1.1, buttons="")
shopk = B("Shopkeeper", "#f0a020", hair="bald", mustache="handlebar", beardcol="#2a1d16", apron="#2f7d3a", fat=1.15,
          buttons="")
crowd = [B("C1", "#f2d21c", hair="bun", haircol="#2a1d16", glasses=True, fat=1.1, buttons=""),
         B("C2", "#3fa34d", hair="curly", haircol="#8a4a24", tall=1.04, buttons=""),
         B("C3", "#f4f6f8", hat="peaked", hatcol="#d8342c", tall=0.86, buttons="")]
CAST = (hero, mazdoor, rival, judge, shopk, *crowd)

KRAFT, KRAFT_D, INK = "#c8995a", "#7a5530", "#24242c"
WOOD = "#b07a3a"

# ---------------------------------------------------------------- props
from engine.core import roundmesh
from engine.characters.bean import put


def sbox(m, pos, size, col, R=np.eye(3), edge=0.012, e=0.22):
    """a coloured box with slightly rounded corners (super-ellipsoid), ink outline."""
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(22, 16)
    b = np.sign(q) * np.abs(q) ** e
    nn = unit(np.sign(q) * np.abs(q) ** (2 - e) / size) @ R.T
    put(m, (b * size) @ R.T + pos, 81, col, edge, n=nn)


def desk(m, p, w=2.4):
    """p = centre of the desk top."""
    m.box(p + V(0, -0.04, 0), V(w, 0.08, 1.0), 44)
    m.box(p + V(0, -0.66, 0.42), V(w, 1.2, 0.06), 44)
    for x in (-w / 2 + 0.08, w / 2 - 0.08):
        m.box(p + V(x, -0.66, 0), V(0.08, 1.25, 0.9), 44)


def env_bag(m, p, s=1.0, fall=0.0, side=1, yaw=0.6):
    """old envelope bag: thin and flat, standing on its edge; fall=1 lies down (tips over its thin side)."""
    R = rot(yaw) @ tilt(side * 1.45 * fall)
    c = p + R @ V(0, 0.34 * s, 0)
    sbox(m, c, (0.2 * s, 0.34 * s, 0.025 * s), KRAFT, R, 0.012)
    blob(m, p + R @ V(0, 0.6 * s, 0.03 * s), (0.18 * s, 0.012, 0.006), 81, KRAFT_D, R)


def flat_bag(m, p, s=1.0, mouth=1.0, R=np.eye(3), eyes=False, look=0.0):
    """her bag: a square flat bottom, stands up by itself, mouth open."""
    sbox(m, p + R @ V(0, 0.3 * s, 0), (0.22 * s, 0.3 * s, 0.16 * s), KRAFT, R, 0.013)
    sbox(m, p + R @ V(0, 0.6 * s, 0), (0.2 * s, 0.012 * s, 0.14 * s * (0.3 + 0.7 * mouth)), "#4a2e14", R, 0.0)
    for x in (-0.13, 0.13):
        blob(m, p + R @ V(x * s, 0.3 * s, 0.155 * s), (0.008 * s, 0.25 * s, 0.006 * s), 81, KRAFT_D, R)
    if eyes:
        for x in (-0.075, 0.075):
            e = p + R @ V(x * s, 0.42 * s, 0.16 * s)
            blob(m, e, (0.055 * s, 0.065 * s, 0.02 * s), 81, "#fdfcf6", R, 0.006)
            blob(m, e + R @ V(0.012 * s * look, 0, 0.018 * s), (0.026 * s, 0.03 * s, 0.01 * s), 81, "#16161c", R)


def machine(m, p, iron=False, build=1.0, crank=0.0):
    """the bag machine model: a box with a crank wheel, a paper roll at the back and a chute at the front (+Z)."""
    col = "#6a6e78" if iron else WOOD
    if build < 0.05:
        return
    h = 0.3 * build
    sbox(m, p + V(0, h, 0), (0.42, h, 0.3), col, edge=0.016)
    if build > 0.5:
        tube(m, [p + V(-0.32, 0.72, -0.3), p + V(0.32, 0.72, -0.3)], 0.12, 81, "#f1e6cc", 0.012)     # paper roll
        w = p + V(0.47, 0.35, 0.0)
        blob(m, w, (0.03, 0.22, 0.22), 81, "#7a4a1e" if not iron else "#3a3d44", edge=0.012)          # crank wheel
        hnd = w + V(0.06, 0.16 * cos(crank), 0.16 * sin(crank))
        tube(m, [w + V(0.02, 0, 0), hnd], 0.022, 81, "#5a3418")
        blob(m, hnd + V(0.05, 0, 0), (0.05, 0.05, 0.05), 81, "#d8342c")
        sbox(m, p + V(0, 0.2, 0.36), (0.26, 0.02, 0.12), col, tilt(0.35), 0.01)                  # chute
    return p + V(0.47, 0.35, 0.0) + V(0.11, 0.16 * cos(crank), 0.16 * sin(crank))


def paper(m, c, R=np.eye(3), w=0.5, h=0.36, lines=4, col="#2b4aa6"):
    m.box(c, V(w, h, 0.012), 31, R=R)
    for j in range(lines):
        blob(m, c + R @ V(0, h * 0.3 - 0.07 * j, 0.01), (w * 0.38, 0.01, 0.004), 81, col, R)


def patent(m, c, R=np.eye(3)):
    paper(m, c, R, 0.42, 0.56, 5, INK)
    blob(m, c + R @ V(0.1, -0.18, 0.014), (0.07, 0.07, 0.01), 81, "#d8342c", R, 0.006)
    tube(m, [c + R @ V(0.1, -0.2, 0.02), c + R @ V(0.16, -0.36, 0.02)], 0.018, 81, "#d8342c")


def diary(m, p, col, a=0.0):
    sbox(m, p, (0.26, 0.05, 0.19), col, rot(a), 0.012)
    sbox(m, p + V(0.012, 0, 0.0), (0.245, 0.042, 0.18), "#f1e6cc", rot(a), 0.0)


def tomato(m, p, col="#d8342c", r=0.075):
    blob(m, p, (r, r * 0.9, r), 81, col, edge=0.008)


def chulha(m, p, t, fire=1.0):
    blob(m, p + V(0, 0.32, 0), (0.42, 0.32, 0.42), 81, "#a0522d", edge=0.016)
    blob(m, p + V(0, 0.64, 0), (0.3, 0.03, 0.3), 81, "#2a1a12")
    for i in range(4):
        a = 2 * pi * i / 4 + 0.7 * t
        f = 0.6 + 0.4 * sin(11 * t + 2 * i)
        blob(m, p + V(0.1 * cos(a), 0.78 + 0.22 * f * fire, 0.1 * sin(a)), (0.1 * fire + .02, 0.22 * f * fire + .02, 0.1 * fire + .02),
             81, "#ff8a1c" if i % 2 else "#ffd23a")


# ---------------------------------------------------------------- worlds
HO = FAC + V(0, 0, 0.0)               # hero at her table
FT = FAC + V(0, 1.3, 0.95)            # her table top
MACH = FT + V(-0.62, 0, -0.08)        # the wooden machine on it
HB = FT + V(0.25, 0, 0.18)            # the bag in front of her
MO = FAC + V(-3.4, 0, 0.2)            # the mazdoor
FTM = FAC + V(-3.4, 1.3, 1.15)
CH = FAC + V(-4.5, 0, 1.7)            # chulha
SM = SHOP + V(-0.7, 0, 0.0)
SBT = SHOP + V(0.2, 1.3, 0.95)        # shop bench top
RVS = SHOP + V(1.85, 0, 0.9)          # the copier at the shop
JO = COURT + V(0, 1.0, -3.0)          # judge on his platform
HC = COURT + V(-1.3, 0, 0.7)
RC = COURT + V(1.35, 0, 0.7)
ET = COURT + V(-0.25, 1.3, 1.45)      # exhibit table top
CRW = [COURT + V(-1.6, 0, -1.2), COURT + V(-0.6, 0, -1.5), COURT + V(0.4, 0, -1.2)]
LABT = LAB + V(0, 1.3, 1.0)
KT = KIR + V(0, 1.3, 0.95)


def factory(m):
    o = FAC
    m.box(o + V(0, 7, -4.2), V(26, 14, 0.3), 13)
    m.box(o + V(0, 0.01, 0), V(20, 0.02, 12), 25, c=0.6)
    for x in (-5.8, 5.8):
        m.box(o + V(x, 3.6, -4.0), V(2.0, 2.4, 0.08), 34)
    m.box(o + V(-2.6, 5.7, -4.0), V(0.2, 0.9, 3.2), 37, R=rot(pi / 2))     # PAPER BAGS board
    for i in range(3):                                                    # shelves of flat old bags
        m.box(o + V(3.6, 1.4 + 0.9 * i, -3.6), V(2.6, 0.08, 0.7), 44)
        for j in range(5):
            blob(m, o + V(2.6 + 0.48 * j, 1.5 + 0.9 * i, -3.6), (0.2, 0.05, 0.3), 81, KRAFT, edge=0.01)
    lantern(m, o + V(-1.7, 0, -0.2))
    desk(m, FT, 2.6)
    desk(m, FTM, 2.0)
    desk(m, o + V(1.95, 1.3, -1.0), 2.2)


def shop(m):
    o = SHOP
    m.box(o + V(0, 7, -4.0), V(24, 14, 0.3), 13)
    m.box(o + V(0, 0.01, 0), V(18, 0.02, 12), 25, c=0.3)
    desk(m, SBT, 2.4)
    for i, (x, y) in enumerate(((-2.6, 3.4), (-1.4, 4.4), (2.8, 3.8))):                  # gears on the wall
        blob(m, o + V(x, y, -3.8), (0.55, 0.55, 0.06), 81, "#6a6e78", edge=0.016)
        blob(m, o + V(x, y, -3.74), (0.18, 0.18, 0.04), 81, "#3a3d44")
    for i in range(2):
        m.box(o + V(-3.4, 1.6 + 1.0 * i, -3.5), V(2.0, 0.08, 0.6), 44)
    lantern(m, o + V(3.6, 0, -2.0))


def court(m):
    o = COURT
    m.box(o + V(0, 7, -4.2), V(24, 14, 0.3), 35)
    m.box(o + V(0, 0.01, 0), V(18, 0.02, 12), 25, c=0.8)
    m.box(o + V(0, 0.5, -3.1), V(3.6, 1.0, 1.6), 44, c=0.5)               # platform
    m.box(o + V(0, 1.6, -2.35), V(3.6, 1.3, 0.2), 44, c=0.1)              # judge's bench front
    m.box(o + V(0, 2.28, -2.6), V(3.8, 0.08, 0.8), 44, c=0.3)
    m.box(o + V(0, 5.6, -4.0), V(2.8, 0.8, 0.06), 50)                     # COURT board
    for x in (-5.5, 5.5):
        m.box(o + V(x, 3.6, -4.0), V(1.8, 2.6, 0.08), 34)
    desk(m, ET, 2.2)


def lab(m):
    o = LAB
    m.box(o + V(0, 5, -3), V(18, 11, 0.3), 13)
    m.box(o + V(0, 0.01, 0), V(18, 0.02, 12), 13)
    desk(m, LABT, 2.2)


def kirana(m):
    o = KIR
    m.box(o + V(0, 7, -3.4), V(22, 14, 0.3), 31, c=0.6)
    m.box(o + V(0, 0.01, 0), V(18, 0.02, 12), 44, c=0.6)
    rng = np.random.default_rng(3)
    cols = ("#d8342c", "#f0b429", "#3fa34d", "#2b4aa6", "#e86a1c", "#7a3fa0")
    for i in range(4):
        m.box(o + V(0, 1.2 + 0.9 * i, -3.0), V(5.6, 0.08, 0.7), 44)
        for j in range(9):
            blob(m, o + V(-2.4 + 0.6 * j, 1.5 + 0.9 * i, -3.0), (0.2, 0.26, 0.2), 81, cols[rng.integers(6)], edge=0.012)
    desk(m, KT, 2.4)
    for j in range(5):                                                    # basket of tomatoes and onions
        tomato(m, KT + V(-0.85 + 0.12 * j, 0.08, -0.25), "#d8342c" if j % 2 else "#8a2d6a")


def bigroom(m):
    o = BIG
    m.box(o + V(0, 7, -3), V(22, 14, 0.3), 35)
    m.box(o + V(0, 0.01, 0), V(18, 0.02, 12), 44, c=0.2)
    m.box(o + V(0, 5.3, -2.8), V(4.4, 1.2, 0.12), 51)                     # 10 BILLION board
    for x in (-4.4, 4.4):
        m.box(o + V(x, 3.4, -2.8), V(1.4, 2.2, 0.08), 34)


def world(m):
    a = np.linspace(-110, 110, 89)
    terrain(m, a, a, lambda x, z: 0 * x)
    factory(m)
    shop(m)
    court(m)
    lab(m)
    kirana(m)
    bigroom(m)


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
    return Shot(name, t0, keys, light=light, shadow=((float(a[0]), 0, float(a[2])), 16), sd=sd)


FL0 = Lw(8, 0)
FL_END = Le(8, 15)                    # "karna."
BEAT_END = L(9)
OPEN = F(FT + V(0.1, 0, 0.0), 0.95, 5.6, 14, 0.5, 40)


def build_shots():
    S = []
    add = lambda name, t0, fr, light="noon", punch=None: S.append((name, t0, fr, light, punch))
    night = "dawn"
    add("open", 0.0, OPEN, punch=Lw(0, 3))
    add("square", Lw(0, 7) - 0.05, F(HB + V(-0.12, 0, 0), 0.85, 3.9, 8, 0.45, 40), punch=Lw(0, 8))
    add("stand", Lw(0, 11) - 0.05, F(FT + V(0.15, 0, 0.1), 0.95, 5.0, -14, 0.5, 40), punch=Lw(0, 13))
    add("envs", L(1), F(FT + V(0.15, 0, 0.1), 0.9, 4.6, 10, 0.5, 40), punch=Lw(1, 3))
    add("topple", Lw(1, 6) - 0.05, F(HO + V(0.2, 0, 0.3), 2.1, 7.0, -14, 0.5, 42), punch=Lw(1, 9))
    add("day", L(2), F(FAC + V(0.9, 0, -0.5), 2.3, 10.6, 8, 0.9, 46), punch=Lw(2, 2))
    add("night", Lw(2, 6) - 0.05, F(MACH + V(0.4, 0, 0), 0.9, 5.0, 16, 0.6, 40), night, Lw(2, 9))
    add("mazdoor", L(3), F(MO + V(0.2, 0, 0.3), 2.25, 6.4, 16, 0.3, 40), punch=Lw(3, 5))
    add("chulha", Lw(3, 8) - 0.05, F(CH + V(0.45, 0, -0.3), 1.9, 6.4, 14, 0.5, 40), punch=Lw(3, 10))
    add("box", L(4), F(MACH + V(0.2, 0, 0), 0.75, 4.4, -10, 0.5, 40), punch=Lw(4, 3))
    add("cut", Lw(4, 5) - 0.05, F(MACH + V(0, 0.55, 0.0), 0.05, 2.4, 6, 0.5, 36), punch=None)
    add("fold", Lw(4, 6) - 0.05, F(MACH + V(0, 0.45, 0.1), 0.05, 2.4, -14, 0.4, 36), punch=None)
    add("glue", Lw(4, 7) - 0.05, F(MACH + V(0, 0.45, 0.1), 0.05, 2.3, 16, 0.5, 36), punch=None)
    add("out", Lw(4, 8) - 0.05, F(MACH + V(0.3, 0, 0.3), 0.9, 4.4, -12, 0.5, 40), punch=Lw(4, 10))
    add("kaun", L(5), F(HO + V(-0.35, 0, 0.3), 2.25, 6.2, 10, 0.3, 40), punch=Lw(5, 3))
    add("smith", L(6), F(SHOP + V(1.15, 0, 0.5), 2.1, 7.4, 2, 0.6, 42), punch=Lw(6, 4))
    add("copy", Lw(6, 7) - 0.05, F(RVS, 2.3, 5.8, -16, 0.3, 40), punch=Lw(6, 8))
    add("patent", Lw(6, 10) - 0.05, F(RVS + V(-0.2, 0, 0), 2.35, 6.2, 10, 0.4, 40), punch=Lw(6, 12))
    add("court", L(7), F(COURT + V(0, 0, -0.4), 2.7, 11.6, 4, 1.0, 48), punch=Lw(7, 3))
    add("rivaltalk", Lw(7, 4) - 0.05, F(RC, 2.3, 5.6, -12, 0.3, 40), punch=Lw(7, 7))
    add("nod", Lw(7, 11) - 0.05, F(COURT + V(-0.7, 0, -0.3), 2.3, 8.8, -10, 0.5, 44), punch=Lw(7, 13))
    add("allreal", FL0, F(HC + V(0.3, 0, 0.3), 2.25, 7.2, 12, 0.3, 42), punch=Lw(8, 3))
    add("khade", Lw(8, 5) - 0.06, F(ET + V(-0.5, 0, 0.0), 0.35, 2.8, 8, 0.3, 38), punch=Lw(8, 6))
    add("agar", Lw(8, 9) - 0.05, F(HC, 2.3, 5.8, 16, 0.1, 40), punch=Lw(8, 12))
    add("stare", Lw(8, 13) - 0.04, F(HC + V(0.45, 0, 0.3), 2.35, 7.6, 12, 0.0, 42), punch=Lw(8, 14))
    add("proof", L(9), F(ET + V(-0.2, 0, 0), 0.9, 6.0, 8, 0.6, 42), punch=Lw(9, 3))
    add("pile", Lw(9, 6) - 0.05, F(ET + V(-0.2, 0, 0), 0.5, 3.6, -10, 0.6, 38), punch=Lw(9, 7))
    add("gavel", L(10), F(JO, 2.2, 6.6, 0, 0.3, 40), punch=Lw(10, 1))
    add("win", Lw(10, 3) - 0.05, F(HC, 2.3, 6.2, 16, 0.3, 40), punch=Lw(10, 4))
    add("empty", Lw(10, 5) - 0.05, F(RC, 2.3, 5.8, -14, 0.3, 40), punch=Lw(10, 7))
    add("ruko", L(11), F(LAB + V(0, 0, 0.4), 2.2, 6.6, 6, 0.4, 40), punch=Lw(11, 1))
    add("twobags", Lw(11, 2) - 0.05, F(LABT, 0.5, 3.8, 8, 0.8, 40), punch=Lw(11, 4))
    add("spill", L(12), F(KT + V(0.45, 0, 0.2), 0.35, 2.6, 10, 0.5, 38), punch=Lw(12, 1))
    add("stand2", Lw(12, 4) - 0.05, F(KT + V(0.25, 0, 0.15), 0.45, 2.6, -12, 0.6, 38), punch=Lw(12, 8))
    add("billion", L(13), F(BIG, 2.6, 11.4, 6, 1.2, 46), punch=Lw(13, 6))
    add("design", Lw(13, 9) - 0.05, F(BIG + V(-0.5, 0, 1.8), 2.2, 6.4, 14, 0.3, 40), punch=Lw(13, 10))
    add("callback", L(14), F(RC, 2.3, 6.2, -10, 0.3, 40), punch=Lw(14, 3))
    add("shops", Lw(14, 7) - 0.05, F(KIR + V(0.85, 0, 0.5), 2.2, 8.4, 4, 0.5, 42), punch=Lw(14, 13))
    add("back", Le(14, 14) + 0.02, F(HO + V(0.2, 0, 0.2), 2.3, 9.4, 18, 0.8, 46), punch=None)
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
for z, names in {"fac": "open square stand envs topple day night mazdoor chulha box cut fold glue out kaun back",
                 "shop": "smith copy patent", "court": "court rivaltalk nod allreal khade agar stare proof pile gavel win empty callback",
                 "lab": "ruko twobags", "kir": "spill stand2 shops", "big": "billion design"}.items():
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
HL = FT + V(-0.15, 0.25, -0.05)     # hero's resting hands on the table
HR = FT + V(0.45, 0.25, 0.05)


# ---------------------------------------------------------------- factory acting

def hero_open(m, t, n):
    """0-5 s: she squares the bottom of a bag; it stands. Also the loop's end state (t <= 0.4)."""
    k = ease(Lw(0, 7), Lw(0, 9), t)                 # bottom being squared
    stand = ease(Lw(0, 12), Lw(0, 13) + 0.1, t)     # lets go: it stands
    for i in range(3):                              # old envelope bags beside it, they fall when hers stands
        f = ease(Lw(0, 13) + 0.15 * i, Lw(0, 13) + 0.15 * i + 0.35, t)
        env_bag(m, FT + V(0.62 + 0.24 * i, 0.0, -0.1), 0.95, fall=f)
    wob = 0.05 * sin(7 * t) * (1 - k)
    if k < 0.5:
        env_bag(m, HB, 1.0, fall=wob)
    else:
        flat_bag(m, HB, 0.8 + 0.2 * k, mouth=k, R=rot(0.25 * (1 - stand)))
    hold = HB + V(-0.25, 0.42, 0.05)
    push = HB + V(0.05, 0.1 + 0.08 * sin(9 * t) * (k > 0.05) * (k < 0.95), 0.22)
    if stand > 0.5:
        hold, push = HL + V(0.0, 0.25 * stand, 0.1), HR + V(0.0, 0.5 * stand, 0.1)
    P(m, t, hero, HO, yaw=0.15, nod=0.14 * (1 - stand), lean=0.1 * (1 - stand), hands=[hold, push],
      expression=face(t, "determined", [(Lw(0, 7), Lw(0, 12), "thinking"), (Lw(0, 12), 90, "excited")]), id="hero")


def fac_scene(m, t, n):
    if n in ("open", "square", "stand"):
        hero_open(m, t, n)
        return
    if n == "back":
        hero_open(m, 0.0, n)
        return
    if n in ("envs", "topple"):
        # the old bags: thin envelopes that won't stand; she tries, they topple like dominoes
        for i in range(4):
            f = ease(Lw(1, 7) + 0.15 * i, Lw(1, 7) + 0.15 * i + 0.3, t) if n == "topple" else 0.08 * sin(6 * t + i)
            env_bag(m, FT + V(-0.55 + 0.42 * i, 0, 0.05), 1.0, fall=f)
        hnd = FT + V(-0.35, 0.55, 0.1) if n == "envs" else HL
        P(m, t, hero, HO, yaw=0.12, nod=0.1, hands=[hnd, HR],
          expression=face(t, "worried", [(Lw(1, 7), Lw(1, 9), "confused"), (Lw(1, 9), 90, "tired")]), id="hero")
        return
    if n == "day":
        for i, c in enumerate(crowd[:2]):
            p = FAC + V(1.4 + 0.8 * i, 0, -1.9)
            fold = 0.5 + 0.5 * sin(5 * t + i)
            env_bag(m, FAC + V(1.4 + 0.8 * i, 1.3, -1.15), 0.9, fall=0.0)
            P(m, t, c, p, yaw=-0.2, nod=0.18, hands=[p + V(-0.3, 1.5 + 0.1 * fold, 0.6), p + V(0.3, 1.6 - 0.1 * fold, 0.6)],
              expression=["neutral", "tired"][i], id=c.name)
        P(m, t, mazdoor, MO, yaw=0.3, nod=0.1, hands=[FTM + V(-0.3, 0.25, -0.1), FTM + V(0.3, 0.25, -0.1)],
          expression="content", id="mazdoor")
        f = 0.5 + 0.5 * sin(6 * t)
        env_bag(m, HB, 1.0, fall=0.0)
        P(m, t, hero, HO, yaw=0.1, nod=0.15, hands=[HB + V(-0.25, 0.4 + 0.1 * f, 0.1), HB + V(0.2, 0.45 - 0.1 * f, 0.1)],
          expression=face(t, "tired", [(Lw(2, 2), 90, "neutral")]), id="hero")
        return
    if n == "night":
        b = ease(L(2) + 0.6, Lw(2, 10) + 0.4, t) * 0.6 + 0.4
        machine(m, MACH, build=b)
        hit = abs(sin(9 * t))
        tool = MACH + V(0.15, 0.75 + 0.2 * hit, 0.3)
        blob(m, tool, (0.07, 0.06, 0.12), 81, "#4a4d55", edge=0.01)
        P(m, t, hero, HO + V(-0.2, 0, 0), yaw=0.25, nod=0.2, lean=0.12, hands=[MACH + V(-0.35, 0.5, 0.3), tool + V(0.03, -0.02, 0.06)],
          expression=face(t, "determined", [(Lw(2, 9), 90, "smile")]), id="hero")
        return
    if n in ("mazdoor", "chulha"):
        if n == "mazdoor":
            plank = MO + V(0.75, 2.0 + 0.15 * sin(6 * t), 0.55)
            blob(m, plank, (0.36, 0.06, 0.12), 81, WOOD, roll(0.4 + 0.2 * sin(6 * t)), 0.012)
            P(m, t, mazdoor, MO, yaw=0.3, turn=0.1 * sin(2 * t), nod=0.1 * sin(13 * t), lean=-0.08,
              hands=[MO + V(-0.6, 1.5, 0.4), plank + V(0.05, -0.08, 0)], talk=talk_shape(WORDS, t, line=3),
              expression=face(t, "laugh", [(Lw(3, 3) - 0.05, Lw(3, 6), "smirk")]), id="mazdoor")
        else:
            th = ease(Lw(3, 9) - 0.1, Lw(3, 9) + 0.35, t)
            mp = CH + V(0.9, 0, -0.6)
            plank = lerp(mp + V(-0.5, 2.0, 0.4), CH + V(0, 0.8, 0), th)
            fire = 1.0 + 0.8 * ease(Lw(3, 10) - 0.2, Lw(3, 10), t)
            chulha(m, CH, t, fire)
            if th < 0.98:
                blob(m, plank, (0.36, 0.06, 0.12), 81, WOOD, roll(1.2 * th), 0.012)
            P(m, t, mazdoor, mp, yaw=-0.35, nod=0.1 * sin(13 * t), hands=[mp + V(-0.5, 1.7, 0.4), plank + V(0.1, 0, 0) if th < 0.6 else mp + V(-0.4, 2.6, 0.4)],
              expression=face(t, "smirk", [(Lw(3, 10), 90, "laugh")]), id="mazdoor")
        return
    if n in ("box", "cut", "fold", "glue", "out", "kaun"):
        cr = 6.0 * t if n != "kaun" else 0.0
        if n == "kaun":
            lift = ease(L(5), L(5) + 0.4, t)
            mp = lerp(MACH, MACH + V(0.45, 0.5, 0.35), lift)
            machine(m, mp, crank=0.0)
            flat_bag(m, FT + V(0.55, 0, 0.1), 0.8)
            P(m, t, hero, HO, yaw=0.12, nod=0.05 * sin(4 * t), hands=[mp + V(-0.45, 0.3, 0.2), mp + V(0.45, 0.3, 0.2)],
              expression=face(t, "worried", [(Lw(5, 3), 90, "thinking")]), id="hero")
            return
        hnd = machine(m, MACH, crank=cr)
        top = MACH + V(0, 0.62, 0.05)
        if n == "cut":       # a blade chops the paper
            k = abs(sin(7 * (t - Lw(4, 5))))
            m.box(top + V(0, 0.0, 0.05), V(0.5, 0.012, 0.36), 31)
            blob(m, top + V(0, 0.08 + 0.35 * k, 0.05), (0.32, 0.12, 0.012), 81, "#b9bec8", edge=0.008)
            if t > Lw(4, 5) + 0.2:
                blob(m, top + V(0, 0.03, 0.05), (0.28, 0.006, 0.006), 81, INK)
        elif n == "fold":    # a flap folds over
            k = ease(Lw(4, 6), Lw(4, 6) + 0.45, t)
            m.box(top + V(0, 0.0, 0.0), V(0.44, 0.012, 0.3), 31)
            R = tilt(-pi * k)
            m.box(top + V(0, 0.01, 0.15) + R @ V(0, 0, 0.12), V(0.44, 0.012, 0.24), 31, R=R)
        elif n == "glue":    # a glue brush runs along the edge
            m.box(top + V(0, 0.0, 0.0), V(0.44, 0.012, 0.3), 31)
            x = -0.2 + 0.4 * ease(Lw(4, 7), Lw(4, 7) + 0.6, t)
            blob(m, top + V(min(x, 0.2) / 2 - 0.1, 0.012, 0.1), (abs(x + 0.2) / 2 + 0.01, 0.006, 0.02), 81, "#fdfcf6")
            tip = top + V(x, 0.03, 0.1)
            blob(m, tip, (0.03, 0.04, 0.03), 81, "#fdfcf6")
            tube(m, [tip + V(0, 0.03, 0), tip + V(0.1, 0.4, 0.1)], 0.016, 81, "#7a4a1e")
        elif n == "out":     # the bag slides down the chute and stands
            k = ease(Lw(4, 8) - 0.05, Lw(4, 8) + 0.3, t)
            bp = lerp(MACH + V(0, 0.32, 0.36), MACH + V(0.05, 0.0, 0.72), k) + V(0, 0.25 * sin(pi * k), 0)
            flat_bag(m, bp, 0.75, mouth=k, R=tilt(0.5 * (1 - k)))
        if n in ("box", "out"):
            P(m, t, hero, HO + V(-0.15, 0, 0), yaw=0.2, nod=0.12, lean=0.08, hands=[MACH + V(-0.3, 0.45, 0.3), hnd + V(0.06, 0, 0)],
              expression=face(t, "determined", [(Lw(4, 3), 90, "smirk")]) if n == "box" else
              face(t, "surprised", [(Lw(4, 10), 90, "excited")]), id="hero")
        return


def shop_scene(m, t, n):
    machine(m, SBT + V(-0.2, 0, -0.1), iron=True)
    blob(m, SBT + V(-0.9, 0.08, 0.3), (0.12, 0.08, 0.08), 81, "#3a3d44", edge=0.01)     # hammer left on the bench
    if n == "smith":
        k = ease(L(6), Lw(6, 5), t)
        rp = RVS + V(0.5 * (1 - k), 0, 0)
        P(m, t, rival, rp, yaw=-0.5, lean=0.15 * k, turn=0.1 * sin(3 * t), expression=face(t, "neutral", [(Lw(6, 5), 90, "sly")]), id="rival")
    elif n == "copy":
        pad = RVS + V(-0.35, 1.75, 0.55)
        paper(m, pad, rot(-0.3) @ tilt(-0.9), 0.42, 0.5, 1 + int(5 * sat((t - Lw(6, 7)) / 0.8)), INK)
        pen = pad + V(0.1 * sin(14 * t), 0.06, 0.04)
        P(m, t, rival, RVS, yaw=-0.45, nod=0.18, lean=0.1, hands=[pad + V(-0.22, -0.04, 0.05), pen + V(0.04, 0.05, 0.05)],
          expression=face(t, "sly", [(Lw(6, 8), 90, "smirk")]), id="rival")
    else:
        up_ = ease(Lw(6, 10), Lw(6, 10) + 0.35, t)
        pc = RVS + V(0.55, 1.9 + 1.1 * up_, 0.55)
        patent(m, pc)
        P(m, t, rival, RVS, yaw=-0.15, nod=0.08 * sin(10 * t) * up_, hands=[RVS + V(-0.6, 1.6, 0.4), pc + V(0.1, -0.25, -0.03)],
          expression=face(t, "smirk", [(Lw(6, 12), 90, "laugh")]), id="rival")


# ---------------------------------------------------------------- court acting

def judge_p(m, t, expr, hands=None, nod=0.0):
    return P(m, t, judge, JO, yaw=0.0, nod=nod, hands=hands, expression=expr, id="judge")


def crowd_p(m, t, nodding=False, expr="neutral"):
    for i, c in enumerate(crowd):
        P(m, t, c, CRW[i], yaw=0.25 - 0.25 * i, nod=(0.2 * sin(9 * t + i) if nodding else 0.03 * sin(2 * t + i)),
          expression=expr if nodding else ["neutral", "thinking", "neutral"][i], id=c.name)


def court_scene(m, t, n):
    bag_on_table = n not in ("court", "rivaltalk", "nod", "callback")
    if bag_on_table:
        flat_bag(m, ET + V(-0.55, 0, 0.0), 0.85, eyes=False)
    if n in ("court", "rivaltalk", "nod"):
        if n != "rivaltalk":
            judge_p(m, t, "neutral" if n != "nod" else "thinking")
            crowd_p(m, t, nodding=(n == "nod" and t > Lw(7, 11)), expr="content")
        P(m, t, hero, HC, yaw=0.35, expression=face(t, "worried", [(Lw(7, 11), 90, "sad")]) if n != "court" else "worried", id="hero")
        wk = ease(L(7), Lw(7, 3), t) if n == "court" else 1.0
        rp = RC + V(1.8 * (1 - wk), 0, 0.4 * (1 - wk))
        talk = talk_shape(WORDS, t, line=7) if n == "rivaltalk" else 0
        hand = rp + V(0.65, 2.3 + 0.25 * sin(6 * t), 0.4) if n == "rivaltalk" else rp + V(0.55, 1.5, 0.3)
        P(m, t, rival, rp, yaw=-0.3 if n != "rivaltalk" else -0.05, turn=0.15 * sin(4 * t) if n == "rivaltalk" else 0, lean=-0.06,
          hands=[rp + V(-0.55, 1.5, 0.3), hand], talk=talk,
          expression=face(t, "smirk", [(Lw(7, 6), 90, "laugh")]) if n == "rivaltalk" else "smirk", id="rival")
        return
    if n in ("allreal", "khade", "agar", "stare"):
        if n == "khade":
            hop = 0.08 * abs(sin(8 * (t - Lw(8, 5)))) * (t < Lw(8, 6) + 0.6)
            flat_bag(m, ET + V(-0.55, hop, 0.0), 0.85)
            return
        P(m, t, rival, RC, yaw=-0.3, expression="angry", id="rival")
        if n == "allreal":
            P(m, t, hero, HC, yaw=0.25, nod=0.05 * sin(4 * t), hands=[HC + V(-0.7, 1.9, 0.5), HC + V(0.7, 1.9, 0.5)],
              expression=face(t, "happy", [(Lw(8, 3), 90, "smirk")]), id="hero")
        elif n == "agar":
            up_ = ease(Lw(8, 9), Lw(8, 9) + 0.35, t)
            P(m, t, hero, HC, yaw=0.3, turn=0.1 * sin(5 * t), lean=0.12 * up_, hands=[None, HC + V(0.7, 1.4 + 0.5 * up_, 0.6)],
              expression=face(t, "smirk", [(Lw(8, 11), 90, "sly")]), id="hero")
        else:
            end = FL_END + 0.05
            shake = 0.26 * sin(13 * t) * ease(Lw(8, 13), Lw(8, 14), t) * (1 - ease(end - 0.2, end, t))
            P(m, t, hero, HC, yaw=0.3, turn=shake, lean=0.05 * (1 - ease(end, end + 0.3, t)),
              expression=face(t, "sly", [(end, 90, "neutral"), (end + 0.42, 90, "blink"), (end + 0.52, 90, "neutral")]), id="hero")
            k = ease(end + 0.05, end + 0.4, t)
            if k > 0.01:   # a paper bag with eyes slides in on the table and stares too
                flat_bag(m, ET + V(0.9 - 0.75 * k, 0, 0.05), 0.85, eyes=True, look=-1 + k, R=rot(-0.2))
        return
    if n in ("proof", "pile"):
        if n == "proof":
            judge_p(m, t, face(t, "thinking", [(Lw(9, 6), 90, "surprised")]))
        base = ET + V(0.25, 0.0, 0.0)
        a1 = t > Lw(9, 3) - 0.05
        a2 = t > Lw(9, 4) - 0.05
        a3 = t > Lw(9, 5) - 0.05
        grow = ease(Lw(9, 6), Lw(9, 7) + 0.3, t)
        hgt = 0.0
        if a1:
            for i in range(3 + int(5 * grow)):
                diary(m, base + V(0.02 * sin(i), 0.05 + 0.1 * i, 0), ("#8a2d2d", "#2b4aa6", "#2f7d3a")[i % 3], 0.2 * sin(3 * i))
            hgt = 0.1 * (3 + int(5 * grow))
        if a2:
            for i in range(3):
                paper(m, base + V(0.55 + 0.05 * i, 0.03 + 0.005 * i, 0.1), tilt(-pi / 2) @ rot(0.2 * i), 0.4, 0.5, 4)
        if a3:
            machine(m, ET + V(-0.15, 0.0, -0.1) + V(0, 0, 0), build=0.8)
        hp = HC + V(0.45, 0, 0.3)
        if n == "proof":
            P(m, t, hero, hp, yaw=0.3, nod=0.1, hands=[hp + V(0.5, 1.6, 0.6), base + V(-0.1, hgt + 0.25, 0.2)],
          expression=face(t, "determined", [(Lw(9, 6), 90, "smirk")]), id="hero")
        P(m, t, rival, RC, yaw=-0.3, expression=face(t, "smirk", [(Lw(9, 5), 90, "worried")]), id="rival")
        return
    if n in ("gavel", "win", "empty"):
        bang = ease(Lw(10, 1) - 0.12, Lw(10, 1), t) * (1 - ease(Lw(10, 1) + 0.1, Lw(10, 1) + 0.4, t))
        gv = JO + V(0.55, 1.5 + 0.5 * (1 - bang), 0.75)
        blob(m, gv, (0.12, 0.08, 0.08), 81, "#5a3418", edge=0.01)
        tube(m, [gv, gv + V(0.25, -0.05, 0.1)], 0.025, 81, "#7a4a1e")
        judge_p(m, t, face(t, "thinking", [(Lw(10, 1), 90, "determined")]), hands=[JO + V(-0.5, 1.4, 0.7), gv + V(0.2, -0.04, 0.08)])
        fly = ease(Lw(10, 3) - 0.2, Lw(10, 4), t)
        pc = lerp(RC + V(-0.5, 2.0, 0.5), HC + V(0.5, 2.3, 0.5), fly)
        patent(m, pc + V(0, 0.5 * sin(pi * fly), 0), roll(2 * pi * fly * 0.5))
        P(m, t, hero, HC, yaw=0.3, bob=0.12 * abs(sin(6 * t)) * fly, hands=[HC + V(-0.5, 1.6, 0.5), pc + V(-0.1, -0.2, 0) if fly > 0.8 else HC + V(0.6, 1.8, 0.5)],
          expression=face(t, "worried", [(Lw(10, 1), Lw(10, 4), "surprised"), (Lw(10, 4), 90, "laugh")]), id="hero")
        P(m, t, rival, RC, yaw=-0.3, nod=-0.15 * ease(Lw(10, 5), Lw(10, 7), t), hands=[RC + V(-0.4, 1.6, 0.6), RC + V(0.4, 1.6, 0.6)],
          expression=face(t, "smirk", [(Lw(10, 1), Lw(10, 5), "shock"), (Lw(10, 5), Lw(10, 7), "sad"), (Lw(10, 7), 90, "cry")]), id="rival")
        return
    if n == "callback":
        sh = 1.0 - 0.15 * ease(Lw(14, 3), Lw(14, 5), t)
        P(m, t, rival, RC, yaw=-0.2, nod=-0.2, lean=0.1 * (1 - sh) * 6, hands=[RC + V(-0.35, 1.5 * sh, 0.6), RC + V(0.35, 1.5 * sh, 0.6)],
          expression=face(t, "sad", [(Lw(14, 3), 90, "tired")]), id="rival")
        P(m, t, hero, HC, yaw=0.3, expression="content", id="hero")
        return


# ---------------------------------------------------------------- other worlds

def lab_scene(m, t, n):
    env_bag(m, LABT + V(-0.35, 0, 0.1), 1.0, fall=0.12 * sin(6 * t) if n == "ruko" else ease(Lw(11, 4), Lw(11, 5), t))
    flat_bag(m, LABT + V(0.35, 0, 0.1), 1.0)
    if n == "ruko":
        hp = LAB + V(0, 0, 0.1)
        P(m, t, hero, hp, yaw=0.1, turn=turn(t, L(11), L(11) + 0.4, -0.4, 0.15), nod=0.05 * sin(5 * t),
          hands=[LABT + V(-0.55, 0.45, 0.0), LABT + V(0.55, 0.5, 0.0)],
          expression=face(t, "shock", [(Lw(11, 1), 90, "confused")]), id="hero")


def kir_scene(m, t, n):
    sk = KIR + V(0, 0, 0.0)
    if n == "spill":
        tip = ease(Lw(12, 1) - 0.1, Lw(12, 1) + 0.3, t)
        bp = KT + V(0.2, 0, 0.15)
        env_bag(m, bp, 1.0, fall=tip)
        roll_ = ease(Lw(12, 1), Lw(12, 3) + 0.3, t)
        for i in range(4):
            if tip < 0.6:
                tomato(m, bp + V(0.0, 0.5 + 0.06 * i, 0.0), "#d8342c" if i % 2 else "#8a2d6a")
            else:
                tomato(m, bp + V(0.25 + roll_ * (0.25 + 0.2 * i), 0.07, 0.15 * sin(i)), "#d8342c" if i % 2 else "#8a2d6a")
        return
    if n == "stand2":
        bp = KT + V(0.25, 0, 0.15)
        flat_bag(m, bp, 1.0, mouth=ease(Lw(12, 8), Lw(12, 9), t))
        dropk = (t - Lw(12, 9)) % 0.5 / 0.5 if t > Lw(12, 9) else 0
        if t > Lw(12, 9):
            tomato(m, bp + V(0, 1.1 - 0.6 * dropk * dropk, 0), "#8a2d6a")
        return
    # shops: he hands a standing bag to a customer, both happy
    cp = KIR + V(1.6, 0, 1.0)
    give = ease(Lw(14, 9), Lw(14, 11), t)
    bp = lerp(KT + V(0.3, 0, 0.1), KT + V(0.9, 0.2, 0.6), give)
    flat_bag(m, bp, 1.0)
    for i in range(3):
        tomato(m, bp + V(-0.08 + 0.08 * i, 0.62, 0.0), "#d8342c" if i % 2 else "#3fa34d")
    P(m, t, shopk, sk, yaw=0.25, nod=0.08, hands=[KT + V(-0.3, 0.3, 0.0), bp + V(-0.15, 0.4, 0.0)],
      expression="happy", id="shopkeeper")
    P(m, t, crowd[2], cp, yaw=-0.5, hands=[None, bp + V(0.18, 0.4, 0.0) if give > 0.7 else cp + V(-0.4, 1.6, 0.3)],
      expression=face(t, "content", [(Lw(14, 11), 90, "excited")]), id="C3")


def big_scene(m, t, n):
    rng = np.random.default_rng(5)
    grow = ease(L(13), Lw(13, 8), t) if n == "billion" else 1.0
    cnt = int(30 + 110 * grow)
    for i in range(cnt):
        r = np.sqrt(rng.uniform(0, 1)) * 3.4
        a = rng.uniform(0, 2 * pi)
        x, z = r * cos(a), r * sin(a) * 0.5
        y = (3.4 - r) * 0.7 * grow + rng.uniform(0, 0.1)
        flat_bag(m, BIG + V(x + 0.8, y, z - 0.6), 0.9, R=rot(rng.uniform(-1, 1)))
    hp = BIG + V(-0.7, 0, 1.8)
    k = ease(Lw(13, 9), Lw(13, 10), t) if n == "design" else 0.0
    bp = hp + V(0.65, 1.7 + 0.5 * k, 0.55)
    flat_bag(m, bp, 0.9)
    P(m, t, hero, hp, yaw=0.2, bob=0.1 * abs(sin(5 * t)) * k, hands=[hp + V(-0.6, 1.6 + 0.6 * k, 0.4), bp + V(0.0, 0.2, -0.1)],
      expression=face(t, "surprised", [(Lw(13, 6), Lw(13, 9), "laugh"), (Lw(13, 9), 90, "happy")]), id="hero")


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "fac")
    {"fac": fac_scene, "shop": shop_scene, "court": court_scene, "lab": lab_scene, "kir": kir_scene, "big": big_scene}[z](m, t, n)


CUES = [
    (0.15, "click"), (Lw(0, 8), "click"), (Lw(0, 13), "chime"), (Lw(0, 13) + 0.2, "thump"),
    (Lw(1, 7), "pass"), (Lw(1, 9), "thump"), (L(2), "step"), (Lw(2, 9), "click"),
    (Lw(3, 5), "pass"), (Lw(3, 10), "rumble"), (Lw(4, 3), "click"), (Lw(4, 5), "crack"), (Lw(4, 6), "pass"),
    (Lw(4, 7), "click"), (Lw(4, 10), "chime"), (Lw(5, 3), "pass"), (Lw(6, 2), "thump"), (Lw(6, 7), "click"),
    (Lw(6, 10), "chime"), (L(7), "step"), (Lw(7, 7), "thump"), (Lw(7, 13), "pass"),
    (Lw(8, 6), "click"), (Lw(8, 12), "pass"), (FL_END + 0.1, "click"),
    (Lw(9, 3), "thump"), (Lw(9, 4), "thump"), (Lw(9, 5), "thump"), (Lw(9, 7), "rumble"),
    (Lw(10, 1), "crack"), (Lw(10, 4), "chime"), (Lw(10, 7), "thump"),
    (Lw(11, 0), "chime"), (Lw(11, 5), "pass"), (Lw(12, 1), "thump"), (Lw(12, 3), "pass"), (Lw(12, 8), "chime"),
    (Lw(13, 6), "rumble"), (Lw(13, 10), "chime"), (Lw(14, 3), "pass"), (Lw(14, 11), "click"), (Lw(14, 13), "chime"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=("PAPER BAGS", "COURT", "10 BILLION"))

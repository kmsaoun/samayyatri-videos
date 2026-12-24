"""Sachchi Kahaani #22: Safed Bottle (Liquid Paper / whitener). NoCodeHack animation engine + our bean cast."""

import json
from math import pi, sin, cos
from pathlib import Path

import numpy as np

from engine.animation import gesture, turn
from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube
from engine.core import V, ease, lerp, rot, roll, tilt, up, sat, unit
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


OFF = V(0, 0, 0)          # the bank's typing pool
GAR = V(60, 0, 0)         # the garage at night
BIG = V(-60, 0, 0)        # the big typewriter company
LAB = V(0, 0, 60)         # white explainer room (painter, easel, page)
SOLD = V(-60, 0, 60)
SCH = V(60, 0, 60)        # Indian classroom today

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#f26b3a", hair="long", haircol="#4a2a1a", earrings=True, collar="#fff3dc", buttons="")
boss = B("Boss", "#7a7f8c", hair="balding", haircol="#3a3030", mustache="walrus", beardcol="#2a2020", tie="#b3222f",
         fat=1.25, buttons="#c9a227")
coll = B("Colleague", "#f2c21c", hair="bun", haircol="#2a1d16", glasses=True, fat=1.12, buttons="")
rival = B("Rival", "#3fa34d", hair="curly", haircol="#8a4a24", scarf="#e5262f", tall=1.05, buttons="")
son = B("Son", "#35a7d8", hair="spiky", haircol="#2a1d16", tall=0.86, fat=0.95, buttons="")
pal1 = B("Pal1", "#d8342c", hat="peaked", hatcol="#2b4aa6", tall=0.84, buttons="")
pal2 = B("Pal2", "#f4f6f8", hair="curly", haircol="#1a1a1a", tall=0.85, fat=1.05, buttons="")
exe = B("Exec", "#1f8f8a", hat="top", hatcol="#1a1a22", bowtie="#f0b429", beard="goatee", beardcol="#c8c2bd",
        glasses=True, tall=1.06, buttons="#c9a227")
painter = B("Painter", "#c4ea1f", hat="peaked", hatcol="#f4f6f8", apron="#fff3dc", beard="full", beardcol="#5a3a28",
            fat=1.15, buttons="")
kid = B("Kid", "#ff9ec4", hair="braid", haircol="#1f1716", bindi=True, tall=0.8, fat=0.95, buttons="")
typists = [B("T1", "#8a4a24", hair="long", haircol="#e0b43a", buttons=""),
           B("T2", "#6a3fa0", hair="sidepart", haircol="#2a1d16", buttons="", fat=1.08),
           B("T3", "#2b4aa6", hair="braid", haircol="#3a2216", buttons="", tall=0.95)]
CAST = (hero, boss, coll, rival, son, pal1, pal2, exe, painter, kid, *typists)

C_INK, C_WHITE, C_PINK = "#24242c", "#fdfcf6", "#f28fa8"

# ---------------------------------------------------------------- props


def desk(m, p, w=1.9):
    """p = centre of the desk top."""
    m.box(p + V(0, -0.04, 0), V(w, 0.08, 1.0), 44)
    m.box(p + V(0, -0.66, 0.42), V(w, 1.2, 0.06), 44)
    for x in (-w / 2 + 0.08, w / 2 - 0.08):
        m.box(p + V(x, -0.66, 0), V(0.08, 1.25, 0.9), 44)


def page_marks(m, c, typo=0.0, white=0.0, smear=0.0, lines=5, R=np.eye(3)):
    """typed lines + an optional typo / white cover / black smear on both faces of a page centred at c."""
    for f in (-1, 1):
        for j in range(lines):
            blob(m, c + R @ V(0, 0.17 - 0.075 * j, f * 0.009), (0.2, 0.012, 0.004), 81, C_INK, R)
        if typo > 0.02:
            blob(m, c + R @ V(0.06, 0.02, f * 0.011), (0.085 * typo, 0.035 * typo, 0.005), 81, "#111116", R)
        if white > 0.02:
            blob(m, c + R @ V(0.06, 0.02, f * 0.014), (0.12 * white, 0.06 * white, 0.006), 81, C_WHITE, R, 0.006)
        if smear > 0.02:
            blob(m, c + R @ V(0.02, 0.0, f * 0.013), (0.2 * smear, 0.09 * smear, 0.006), 81, "#3a3a46", R)


def typewriter(m, p, typo=0.0, white=0.0, smear=0.0, page=True, R=np.eye(3)):
    """p = point on the desk top. Faces +Z (keys toward +Z), page stands at the back."""
    blob(m, p + R @ V(0, 0.15, 0), (0.48, 0.15, 0.33), 81, "#2f3138", R, 0.018)
    for r in range(3):
        for i in range(7):
            blob(m, p + R @ V(-0.3 + 0.1 * i, 0.27 - 0.02 * r, 0.2 - 0.09 * r), (0.035, 0.02, 0.035), 81, "#e8e2d0", R)
    tube(m, [p + R @ V(-0.52, 0.33, -0.2), p + R @ V(0.52, 0.33, -0.2)], 0.07, 81, "#1b1b20", 0.012)
    blob(m, p + R @ V(0.58, 0.36, -0.2), (0.05, 0.05, 0.05), 81, "#c9a227")
    if page:
        c = p + R @ V(0, 0.58, -0.24)
        m.box(c, V(0.56, 0.5, 0.012), 31, R=R)
        page_marks(m, c, typo, white, smear, R=R)
        return c
    return None


def bottle(m, p, s=1.0, cap=True):
    blob(m, p, (0.1 * s, 0.11 * s, 0.1 * s), 81, "#f7f4ea", edge=0.014)
    blob(m, p + V(0, 0.01 * s, 0), (0.102 * s, 0.035 * s, 0.102 * s), 81, "#d8342c")
    if cap:
        blob(m, p + V(0, 0.15 * s, 0), (0.045 * s, 0.075 * s, 0.045 * s), 81, "#1d1d22", edge=0.01)


def brush(m, tip, d=V(0, 1, 0.2), white=True):
    d = unit(d)
    m.rod(tip + d * 0.04, tip + d * 0.42, 0.014, 44)
    blob(m, tip + d * 0.03, (0.026, 0.045, 0.026), 81, C_WHITE if white else "#8a6a4a")


def eraser(m, p, a=0.0):
    blob(m, p, (0.13, 0.05, 0.07), 81, C_PINK, rot(a), 0.012)


def coin(m, p, s=1.0):
    blob(m, p, (0.16 * s, 0.16 * s, 0.03 * s), 81, "#e0b43a", edge=0.012)


# ---------------------------------------------------------------- worlds

def office(m):
    o = OFF
    m.box(o + V(0, 7, -4.2), V(24, 14, 0.3), 13)
    m.box(o + V(0, 0.01, 0), V(18, 0.02, 12), 25, c=0.6)
    for x in (-5.5, 5.5):
        m.box(o + V(x, 3.6, -4.0), V(2.0, 2.4, 0.08), 34)
    m.box(o + V(-3.2, 5.6, -4.0), V(0.2, 0.9, 2.8), 37, R=rot(pi / 2))     # BANK board
    m.box(o + V(3.6, 4.9, -4.0), V(1.0, 1.0, 0.08), 31)                   # clock face
    blob(m, o + V(3.6, 4.9, -3.94), (0.05, 0.34, 0.02), 81, C_INK)
    lantern(m, o + V(-7.5, 0, -3.0))
    for x in (-6.0, 6.2):
        blob(m, o + V(x, 0.6, -3.4), (0.45, 0.6, 0.45), 81, "#3a8a4a", edge=0.015)   # plant pots


def garage(m):
    o = GAR
    m.box(o + V(0, 4, -3.4), V(14, 8, 0.3), 38, c=0.3)
    m.box(o + V(0, 0.01, 0), V(14, 0.02, 10), 25)
    m.box(o + V(0, 0.6, -0.9), V(3.6, 1.2, 1.3), 44)
    m.box(o + V(0, 1.22, -0.9), V(3.8, 0.06, 1.45), 44, c=0.4)
    m.box(o + V(-0.4, 4.4, -3.2), V(3.2, 0.7, 0.06), 50)                  # MISTAKE OUT sign
    for i in range(3):
        m.box(o + V(3.8, 1.6 + 1.0 * i, -3.0), V(2.2, 0.08, 0.7), 44)       # shelves
        for j in range(4):
            m.box(o + V(3.1 + 0.48 * j, 1.86 + 1.0 * i, -3.0), V(0.4, 0.42, 0.4), 44, c=0.2 + 0.1 * j)
    lantern(m, o + V(-3.6, 0, -2.4))
    lantern(m, o + V(2.4, 0, -2.6))


def bigco(m):
    o = BIG
    m.box(o + V(0, 4, -3.2), V(14, 8, 0.3), 35)
    m.box(o + V(0, 0.01, 0), V(14, 0.02, 10), 32, c=0.5)
    m.box(o + V(0, 0.6, -0.4), V(3.4, 1.2, 1.3), 44)
    m.box(o + V(0, 1.22, -0.4), V(3.6, 0.06, 1.45), 44, c=0.3)
    for x in (-3.4, 3.4):
        m.box(o + V(x, 3.6, -3.0), V(1.6, 2.6, 0.08), 34)
    typewriter(m, o + V(-1.1, 1.25, -0.6), page=True)
    lantern(m, o + V(-5.0, 0, -2.2))


def lab(m):
    o = LAB
    m.box(o + V(0, 4, -3), V(16, 9, 0.3), 13)
    m.box(o + V(0, 0.01, 0), V(16, 0.02, 12), 13)
    # easel with a painting, on the right
    e = o + V(3.4, 0, -0.6)
    for x in (-0.55, 0.55):
        m.rod(e + V(x, 0, 0.3), e + V(0.0, 3.6, -0.1), 0.05, 44)
    m.rod(e + V(0, 0, -0.6), e + V(0, 3.4, -0.1), 0.05, 44)
    m.box(e + V(0, 2.6, 0.0), V(1.5, 1.2, 0.05), 31)
    for i, (x, y, c) in enumerate([(-0.4, 2.8, "#f0b429"), (0.1, 2.45, "#2b4aa6"), (0.4, 2.85, "#d8342c"),
                                   (-0.2, 2.35, "#3fa34d")]):
        blob(m, e + V(x, y, 0.04), (0.22, 0.17, 0.02), 81, c)


def sold(m):
    o = SOLD
    m.box(o + V(0, 4, -3), V(14, 8, 0.3), 38, c=0.8)
    m.box(o + V(0, 0.01, 0), V(14, 0.02, 10), 44, c=0.2)
    m.box(o + V(0, 5.0, -2.8), V(4.2, 1.1, 0.12), 51)                     # SOLD $47.5M board
    for x in (-3.6, 3.6):
        m.box(o + V(x, 3.4, -2.8), V(1.4, 2.2, 0.08), 34)


def school(m):
    o = SCH
    m.box(o + V(0, 4, -3.2), V(14, 8, 0.3), 31, c=0.4)
    m.box(o + V(0, 0.01, 0), V(14, 0.02, 10), 44, c=0.7)
    blob(m, o + V(-0.5, 3.9, -3.0), (2.6, 1.1, 0.05), 81, "#2f5d3a", edge=0.03)       # chalkboard
    for i in range(3):
        blob(m, o + V(-1.6 + 1.1 * i, 4.1 - 0.35 * i, -2.94), (0.4, 0.03, 0.01), 81, "#e8e8e0")
    desk(m, o + V(0, 1.3, 0.85), 2.2)


def world(m):
    a = np.linspace(-110, 110, 89)
    terrain(m, a, a, lambda x, z: 0 * x)
    office(m)
    garage(m)
    bigco(m)
    lab(m)
    sold(m)
    school(m)
    # office desks
    for d in (DH, DC, DR):
        desk(m, d)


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


HO = OFF + V(0, 0, 0.0)             # hero at her desk
DH = OFF + V(0, 1.3, 0.95)          # her desk top centre
TWH = DH + V(0, 0, -0.15)           # her typewriter
CO = OFF + V(-3.0, 0, 0.2)
DC = OFF + V(-3.0, 1.3, 1.15)
RO = OFF + V(3.1, 0, 0.1)
DR = OFF + V(3.1, 1.3, 1.05)
TWR = DR + V(0, 0, -0.15)
PAGEH = TWH + V(0, 0.58, -0.24)
PAGER = TWR + V(0, 0.58, -0.24)
HAND_L = TWH + V(-0.22, 0.3, 0.05)
HAND_R = TWH + V(0.22, 0.3, 0.05)
FL0 = Lw(7, 0)
FL_END = Le(7, 17)                  # "karna."
BEAT_END = L(8)
import os
OPENS = {"A": F(HO + V(0.25, 0, 0.5), 2.2, 6.4, 24, 0.55, 40), "B": F(PAGEH, 0.25, 2.9, 8, 0.4, 40),
         "C": F(HO + V(0.4, 0, 0.2), 2.4, 5.0, -28, 0.9, 40),
         "D": F(PAGEH + V(-0.2, 0, 0), 0.55, 4.6, 12, 0.35, 40)}
OPEN = OPENS[os.environ.get("OPENV", "D")]
PAGEFRONT = F(PAGEH, 0.12, 2.7, 6, 0.35, 38)
PAGEFRONT_R = F(PAGER, 0.45, 3.6, -6, 0.3, 40)


def build_shots():
    S = []
    add = lambda name, t0, fr, light="noon", punch=None: S.append((name, t0, fr, light, punch))
    night = "dawn"
    add("open", 0.0, OPEN, punch=Lw(0, 4))
    add("bosspass", Lw(0, 4) + 0.1, F(HO + V(-0.9, 0, -0.9), 2.5, 9.6, -8, 0.6, 46), punch=Lw(0, 5))
    add("brush", Lw(0, 6), F(HO + V(0.25, 0, 0.5), 2.2, 6.0, 24, 0.55, 40) if os.environ.get("OPENV", "D") == "B" else F(PAGEH + V(0.05, 0, 0), 0.45, 3.5, 4, 0.3, 38), punch=Lw(0, 7))
    add("eraser", L(1), F(PAGEH + V(0.05, 0, 0), 0.45, 3.5, -4, 0.3, 38), punch=Lw(1, 7))
    add("crumple", Lw(1, 9) - 0.05, F(HO + V(0.2, 0, 0.3), 2.3, 7.4, -8, 0.4, 42), punch=Lw(1, 11))
    add("bagal", L(2), F(CO + V(0.6, 0, 0.3), 2.2, 6.6, 18, 0.3, 40), punch=Lw(2, 5))
    add("potboss", Lw(2, 6) - 0.05, F(OFF + V(0, 0, -1.6), 2.7, 6.0, 6, 1.6, 40), punch=Lw(2, 10))
    add("bottle", L(3), F(DH + V(0.3, -1.3, -0.4), 2.1, 5.0, 26, 0.3, 40), punch=Lw(3, 4))
    add("rival", L(4), F(RO + V(0, 0, 0.3), 2.25, 6.6, -14, 0.3, 40), punch=Lw(4, 6))
    add("taali", Lw(4, 9) - 0.05, F(RO + V(-0.7, 0, -0.8), 2.3, 9.8, -10, 0.6, 44), punch=Lw(4, 11))
    add("loom", L(5), F(RO + V(-0.5, 0, -0.5), 2.6, 9.4, -14, 0.6, 44), punch=Lw(5, 3))
    add("tear", Lw(5, 5) - 0.05, F(PAGER, 0.55, 5.0, -8, 0.3, 42), punch=Lw(5, 7))
    add("sad", Lw(5, 8) - 0.05, F(RO + V(-0.4, 0, 0.0), 2.35, 7.4, -10, 0.2, 42), punch=Lw(5, 10))
    add("beg", L(6), F(HO + V(0, 0, 0.0), 2.4, 12.0, 8, 0.8, 46), punch=Lw(6, 3))
    add("garage", Lw(6, 6) - 0.05, F(GAR + V(-0.3, 0, 0.0), 2.0, 12.0, 8, 1.2, 46), night, Lw(6, 11))
    add("proud", FL0, F(GAR + V(-1.3, 0, 1.2), 2.2, 9.2, 10, 0.2, 44), night, Lw(7, 3))
    add("nailpolish", Lw(7, 5) - 0.06, F(GAR + V(0.0, 1.5, 0.4), 0.3, 3.0, 10, 0.25, 40), night, Lw(7, 8))
    add("agar", Lw(7, 11) - 0.05, F(GAR + V(-1.6, 0, 1.4), 2.25, 6.0, 18, 0.1, 40), night, Lw(7, 14))
    add("stare", Lw(7, 15) - 0.04, F(GAR + V(-0.95, 0, 1.4), 2.4, 8.2, 14, 0.0, 44), night, Lw(7, 16))
    add("exec", L(8), F(BIG + V(0, 0, -1.2), 2.3, 7.2, 4, 0.5, 42), punch=Lw(8, 2))
    add("nahi", Lw(8, 4) - 0.05, F(BIG + V(0.0, 1.3, 0.0), 0.7, 4.4, 4, 1.4, 42), punch=Lw(8, 5))
    add("galti", L(9), F(HO + V(-0.5, 0, 0.0), 2.4, 8.6, 10, 0.5, 44), punch=Lw(9, 4))
    add("letter", L(10), F(DH + V(0.0, -1.3, 0.35), 1.42, 2.4, 0, 1.6, 38), punch=Lw(10, 3))
    add("fired", Lw(10, 8) - 0.05, F(HO + V(1.2, 0, 0.6), 2.2, 8.6, 30, 0.4, 44), punch=Lw(10, 10))
    add("ruko", L(11), F(LAB + V(-1.2, 0, 0.6), 2.2, 6.8, 6, 0.4, 42), punch=Lw(11, 1))
    add("drop", Lw(11, 2) - 0.05, F(LAB + V(-1.0, 0, 0.7), 2.3, 5.0, 10, 0.2, 38), punch=Lw(11, 7))
    add("painter", L(12), F(LAB + V(0.05, 0, -1.0), 2.8, 10.8, 6, 0.3, 50), punch=Lw(12, 4))
    add("artist", Lw(12, 8) - 0.05, F(LAB + V(2.6, 0, 0.0), 2.2, 7.2, -16, 0.4, 42), punch=Lw(12, 9))
    add("paperfix", Lw(12, 11) - 0.05, F(PAGEH, 0.05, 2.2, 4, 0.3, 36), punch=Lw(12, 13))
    add("bulk", L(13), F(BIG + V(0.6, 0, 0.6), 2.2, 8.0, 10, 0.5, 44), punch=Lw(13, 6))
    add("pile", Lw(13, 8) - 0.05, F(GAR + V(0, 0, 0.4), 2.0, 11.0, 8, 2.2, 46), night, Lw(13, 10))
    add("sold", L(14), F(SOLD + V(0, 0, 0.4), 2.6, 10.5, 6, 0.6, 46), punch=Lw(14, 4))
    add("hide", L(15), F(HO + V(0.25, 0, 0.5), 2.2, 6.4, 24, 0.55, 40), punch=Lw(15, 2))
    add("school", Lw(15, 5) - 0.05, F(SCH + V(0.0, 0, 0.5), 1.75, 6.4, 10, 1.6, 42), punch=Lw(15, 10))
    add("back", Le(15, 11) + 0.02, F(HO + V(0.2, 0, 0.2), 2.4, 10.0, 20, 0.8, 46), punch=None)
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
for z, names in {"office": "open bosspass brush eraser crumple bagal potboss bottle rival taali loom tear sad beg galti letter "
                           "fired paperfix hide back",
                 "garage": "garage proud nailpolish agar stare pile", "big": "exec nahi bulk",
                 "lab": "ruko drop painter artist", "sold": "sold", "school": "school"}.items():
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


# ---------------------------------------------------------------- acting

def hero_desk(m, t, n, expr="sly", paint=True, typo=1.0, white=None, hide=0.0):
    """The hero at her desk, dabbing white paint on a typo with a tiny brush; hide=1 puts the bottle away."""
    if white is None:
        white = sat((t % 3.0) / 0.8) if paint else 0.0
    typewriter(m, TWH, typo=typo, white=white)
    bp = lerp(DH + V(0.55, 0.12, 0.15), DH + V(0.55, -0.55, -0.1), hide)      # bottle (into the drawer)
    bottle(m, bp, 1.2, cap=hide > 0.5 or not paint)
    if paint and hide < 0.3:
        k = 0.5 + 0.5 * sin(10 * t)
        tip = PAGEH + V(0.06 + 0.03 * k, 0.02, 0.03)
        hand = tip + V(0.36, 0.1, 0.12)
        P(m, t, hero, HO, yaw=0.12, nod=0.12, lean=0.1, hands=[HAND_L, hand], expression=expr, id="hero")
        brush(m, tip, V(1, 0.3, 0.35))
    else:
        hand = lerp(HAND_R, bp + V(0, 0.2, -0.05), 1 - abs(2 * hide - 1)) if hide > 0 else HAND_R
        P(m, t, hero, HO, yaw=0.12, nod=0.1, lean=0.08, hands=[HAND_L, hand], expression=expr, id="hero")


def office_extras(m, t, n):
    typewriter(m, TWR, typo=0.0)
    typewriter(m, DC + V(0, 0, -0.15), typo=0.0)


def office_scene(m, t, n):
    if n in ("open", "bosspass", "brush"):
        # the boss strolls behind her; she paints over a typo, sly, and freezes when he passes
        office_extras(m, t, n)
        bx = -1.5 + 1.2 * t
        P(m, t, boss, OFF + V(bx, 0, -1.5), yaw=0.4, nod=0.05 * sin(4 * t), turn=0.2 * sin(1.5 * t),
          expression=face(t, "content", [(Lw(0, 4), Lw(0, 7), "thinking")]), id="boss")
        hero_desk(m, t, n, expr=face(t, "sly", [(Lw(0, 2), Lw(0, 5), "worried"), (Lw(0, 7), 40, "smirk")]),
                  white=sat((t - 0.6) / 1.2) if n != "brush" else sat((t - Lw(0, 6)) / 0.9))
        P(m, t, coll, CO, yaw=0.25, nod=0.08, hands=[DC + V(-0.22, 0.3, -0.1), DC + V(0.22, 0.3 + 0.04 * sin(20 * t), -0.1)],
          expression="neutral", id="coll")
        return
    if n == "eraser":
        # before the bottle: she rubs a typo with an eraser and the black ink smears wider and wider
        k = sat((t - L(1)) / max(0.3, Lw(1, 8) - L(1)))
        typewriter(m, TWH, typo=1.0, smear=0.3 + 0.9 * k)
        rub = 0.08 * sin(22 * t)
        ep = PAGEH + V(0.03 + rub, 0.0, 0.05)
        eraser(m, ep, 0.3)
        P(m, t, hero, HO, yaw=0.1, nod=0.12, lean=0.1, hands=[HAND_L, ep + V(0.3, 0.05, 0.12)],
          expression=face(t, "determined", [(Lw(1, 7), 40, "shock")]), id="hero")
        return
    if n in ("crumple", "sad"):
        if n == "crumple":
            throw = ease(Lw(1, 11) - 0.1, Lw(1, 11) + 0.35, t)
            ball = lerp(HO + V(0.5, 2.0, 0.5), HO + V(1.6, 3.4 - 2.5 * throw * throw, 1.6), throw)
            blob(m, ball, (0.16, 0.15, 0.16), 81, "#efe9da", edge=0.012)
            typewriter(m, TWH, typo=0.0, page=throw > 0.6)
            P(m, t, hero, HO, yaw=0.15, nod=-0.1, hands=[HO + V(-0.5, 1.6, 0.4), ball + V(-0.05, -0.05, 0) if throw < 0.3 else None],
              expression=face(t, "angry", [(Lw(1, 11), 40, "tired")]), id="hero")
            P(m, t, coll, CO, yaw=0.25, nod=0.08, hands=[DC + V(-0.22, 0.3, -0.1), DC + V(0.22, 0.3 + 0.04 * sin(20 * t), -0.1)],
              expression=face(t, "neutral", [(Lw(1, 11), 40, "surprised")]), id="coll")
            typewriter(m, DC + V(0, 0, -0.15), typo=0.0)
        else:
            typewriter(m, TWR, page=False)
            h1 = ease(Lw(5, 8), Lw(5, 8) + 0.3, t)
            for f in (-1, 1):
                c = PAGER + V(f * (0.16 + 0.3 * h1), 0.1 + 0.25 * h1, 0.2 * h1)
                m.box(c, V(0.28, 0.5, 0.012), 31, R=roll(f * 0.5 * h1))
            P(m, t, rival, RO, yaw=-0.1, nod=0.1, hands=[PAGER + V(-0.45 - 0.3 * h1, 0.1, 0.2), PAGER + V(0.45 + 0.3 * h1, 0.1, 0.2)],
              expression=face(t, "shock", [(Lw(5, 10), 40, "cry")]), id="rival")
            P(m, t, boss, RO + V(-0.9, 0, -1.4), yaw=0.35, lean=0.1, expression=face(t, "angry", [(Lw(5, 10), 40, "furious")]),
              id="boss")
        return
    if n in ("bagal", "potboss"):
        office_extras(m, t, n)
        if n == "bagal":
            hero_desk(m, t, n, expr=face(t, "content", [(Lw(2, 5), 40, "confused")]))
            P(m, t, coll, CO, yaw=0.45, nod=0.12 * sin(14 * t), lean=-0.1,
              hands=[CO + V(-0.55, 1.5, 0.4), CO + V(0.75, 1.9 + 0.1 * sin(15 * t), 0.4)], talk=talk_shape(WORDS, t, line=2),
              expression=face(t, "laugh", [(Lw(2, 3) - 0.05, Lw(2, 5), "smirk")]), id="coll")
        else:
            # her joke, pictured: a white stripe gets painted on the boss's bald head
            k = ease(Lw(2, 10), Lw(2, 10) + 0.35, t)
            hd, HD = P(m, t, boss, OFF + V(0, 0, -1.6), yaw=0.0, nod=0.05, expression=face(t, "thinking", [(Lw(2, 10) + 0.2, 40, "shock")]),
                       id="boss")
            if hd is not None and k > 0.02:
                blob(m, hd + HD @ V(0, 0.6, 0.05), (0.2 + 0.1 * k, 0.12, 0.42 * k + 0.05), 81, C_WHITE, HD, 0.01)
            P(m, t, coll, OFF + V(-1.8, 0, -1.0), yaw=0.45, nod=0.12 * sin(14 * t), expression="laugh", id="coll")
            brush(m, OFF + V(-0.55, 3.5 - 0.1 * k, -1.4), V(-1, 0.6, 0.2))
        return
    if n == "bottle":
        office_extras(m, t, n)
        hero_desk(m, t, n, expr=face(t, "sly", [(Lw(3, 5), 40, "smirk")]), paint=False, white=1.0,
                  hide=ease(Lw(3, 6), Lw(3, 6) + 0.6, t))
        return
    if n in ("rival", "taali"):
        office_extras(m, t, n)
        if n == "rival":
            k = ease(Lw(4, 6) - 0.15, Lw(4, 6) + 0.2, t)
            ep = RO + V(0.65, 1.8 + 0.9 * k, 0.55)
            eraser(m, ep, 0.2 + 0.4 * sin(4 * t))
            P(m, t, rival, RO, yaw=-0.15, turn=0.12 * sin(1.3 * t), lean=-0.06, hands=[TWR + V(-0.25, 0.3, 0.05), ep + V(0.04, -0.06, 0)],
              talk=talk_shape(WORDS, t, line=4), expression=face(t, "smirk", [(Lw(4, 6), 40, "excited")]), id="rival")
        else:
            P(m, t, rival, RO, yaw=-0.25, nod=0.05 * sin(5 * t), hands=[None, RO + V(0.6, 3.0, 0.4)], expression="happy", id="rival")
            eraser(m, RO + V(0.62, 3.05, 0.45))
            hero_desk(m, t, n, expr=face(t, "neutral", [(Lw(4, 11), 40, "sad")]), paint=False, white=1.0)
            clap = Lw(4, 11) - 0.2 < t
            for i, c in enumerate([coll, *typists]):
                p = OFF + V([-3.0, 1.6, 2.6, 3.9][i], 0, [0.2, -1.6, -2.0, -1.5][i])
                s = 0.12 * (1 + sin(18 * t + i)) if clap else 0.3
                hc = p + V(0, 1.9, 0.6)
                P(m, t, c, p, yaw=0.35 * (1.5 - i) * 0.3, nod=0.06 * sin(9 * t + i),
                  hands=[hc + V(-0.12 - s, 0, 0), hc + V(0.12 + s, 0, 0)] if i != 0 else None,
                  expression="happy" if clap else "neutral", id=c.name)
        return
    if n in ("loom", "tear"):
        office_extras(m, t, n) if n == "loom" else None
        rub = 0.1 * sin(26 * t)
        if n == "loom":
            typewriter(m, TWR, typo=1.0, smear=0.8)
            ep = PAGER + V(0.03 + rub, 0.0, 0.05)
            eraser(m, ep, 0.3)
            P(m, t, rival, RO, yaw=-0.1, nod=0.2, lean=0.12, hands=[TWR + V(-0.25, 0.3, 0.05), ep + V(0.05, 0.05, 0.1)],
              expression=face(t, "worried", [(Lw(5, 3), 40, "scared")]), id="rival")
            k = ease(L(5), Lw(5, 3), t)
            P(m, t, boss, RO + lerp(V(-2.2, 0, -1.8), V(-0.9, 0, -1.4), k), yaw=0.35, lean=0.12 * k,
              expression=face(t, "thinking", [(Lw(5, 3), 40, "angry")]), id="boss")
        else:
            torn = ease(Lw(5, 7) - 0.05, Lw(5, 7) + 0.15, t)
            typewriter(m, TWR, page=False)
            for f in (-1, 1):
                c = PAGER + V(f * (0.14 + 0.12 * torn), 0.04 * torn, 0)
                m.box(c, V(0.28, 0.5, 0.012), 31, R=roll(f * 0.35 * torn))
                page_marks(m, c, smear=0.5, lines=4, R=roll(f * 0.35 * torn))
            ep = PAGER + V(0.03 + rub * (1 - torn), 0.0, 0.05)
            eraser(m, ep + V(0, -0.3 * torn, 0.1 * torn), 0.3)
            P(m, t, rival, RO, yaw=-0.1, nod=0.2, lean=0.12, hands=[TWR + V(-0.25, 0.3, 0.05), ep + V(0.05, 0.05, 0.1)],
              expression=face(t, "determined", [(Lw(5, 7), 40, "shock")]), id="rival")
        return
    if n == "beg":
        office_extras(m, t, n)
        hero_desk(m, t, n, expr=face(t, "surprised", [(Lw(6, 3), 40, "happy")]), paint=False, white=1.0)
        for i, c in enumerate([coll, rival, *typists]):
            x, z = [(-1.3, 1.0), (1.3, 1.0), (-1.0, -1.6), (0.2, -1.9), (1.2, -1.6)][i]
            p = HO + V(x, 0, z)
            beg = 0.15 * sin(10 * t + i)
            P(m, t, c, p, yaw=-0.5 * np.sign(x) if z > 0 else 0.0, nod=0.08 * sin(7 * t + i),
              hands=[p + V(-0.35, 2.0 + beg, 0.5), p + V(0.35, 2.0 - beg, 0.5)],
              expression=["excited", "worried", "happy", "excited", "surprised"][i], id=c.name)
        return
    if n in ("galti", "letter", "fired"):
        office_extras(m, t, n)
        if n == "galti":
            k = ease(L(9), Lw(9, 4), t)
            hero_desk(m, t, n, expr=face(t, "content", [(Lw(9, 4), 40, "scared")]), paint=False, white=1.0)
            bp = OFF + lerp(V(-2.4, 0, -1.8), V(-1.2, 0, -0.6), k)
            P(m, t, boss, bp, yaw=0.9 - 0.5 * k, lean=0.1, hands=[None, bp + V(0.7, 2.2, 0.4)],
              expression=face(t, "angry", [(Lw(9, 4), 40, "furious")]), id="boss")
            m.box(bp + V(0.72, 2.45, 0.42), V(0.5, 0.64, 0.015), 31, R=rot(0.3))
        elif n == "letter":
            # close-up: the bank letter, signed with her own company's name
            c = DH + V(0.0, 0.1, 0.35)
            R = tilt(-1.45)
            m.box(c, V(0.62, 0.8, 0.012), 31, R=R)
            for j in range(5):
                blob(m, c + R @ V(0, 0.3 - 0.07 * j, 0.01), (0.24, 0.012, 0.004), 81, C_INK, R)
            glow = ease(Lw(10, 3) - 0.1, Lw(10, 3) + 0.2, t)
            m.box(c + R @ V(0.0, -0.22, 0.012), V(0.5 + 0.06 * glow, 0.11, 0.01), 50, R=R)
            if glow > 0.05:
                blob(m, c + R @ V(0.0, -0.22, 0.004), (0.32 * glow, 0.1 * glow, 0.004), 81, "#ffd75e", R)
            hd = c + V(0.25, 0.2, -0.3)
            m.rod(hd, hd + V(0.15, 0.5, -0.2), 0.02, 35)
        else:
            out = ease(Lw(10, 9), Lw(10, 9) + 1.0, t)
            hp = HO + V(1.5 * out + 0.6, 0, 0.9 + 0.3 * out)
            bx = hp + V(0, 1.55, 0.55)
            m.box(bx, V(0.8, 0.5, 0.5), 44)
            bottle(m, bx + V(-0.15, 0.36, 0), 1.0)
            P(m, t, hero, hp, yaw=pi / 2 * 0.6 * out + 0.1, nod=0.15, hands=[bx + V(-0.38, 0, 0.1), bx + V(0.38, 0, 0.1)],
              expression=face(t, "sad", [(Lw(10, 10), 40, "cry")]), id="hero")
            P(m, t, boss, HO + V(-0.4, 0, -0.8), yaw=0.5, hands=[None, HO + V(0.6, 2.6, 0.0)],
              expression="furious", id="boss")
        return
    if n == "paperfix":
        # close-up of the page: a typo, and one white dab hides it
        k = ease(Lw(12, 12), Lw(12, 13) + 0.2, t)
        typewriter(m, TWH, typo=1.0, white=k)
        tip = PAGEH + V(0.06 + 0.04 * sin(9 * t), 0.02, 0.03)
        brush(m, tip, V(1, 0.3, 0.35))
        bottle(m, DH + V(0.55, 0.12, 0.15), 1.2, cap=False)
        return
    if n in ("hide", "back"):
        office_extras(m, t, n)
        if n == "hide":
            bx = -2.5 + 1.5 * (t - L(15))
            P(m, t, boss, OFF + V(bx, 0, -1.5), yaw=0.4, expression="content", id="boss")
            hero_desk(m, t, n, expr=face(t, "sly", [(Lw(15, 2), 40, "smirk")]), paint=t < Lw(15, 2),
                      hide=ease(Lw(15, 2), Lw(15, 2) + 0.5, t), white=1.0)
        else:
            u = t - (END - 1.0)
            P(m, t, boss, OFF + V(-1.5 - 1.2 * (END - t), 0, -1.5), yaw=0.4, expression="content",
              id="boss")
            hero_desk(m, t, n, expr="sly", white=sat((t - END + 0.6) / 1.2) * 0 + 0.0)
            P(m, t, coll, CO, yaw=0.25, nod=0.08, hands=[DC + V(-0.22, 0.3, -0.1), DC + V(0.22, 0.3, -0.1)], expression="neutral",
              id="coll")
        return


def garage_scene(m, t, n):
    bench = GAR + V(0, 1.25, -0.9)
    nb = 14 if n != "pile" else 0
    for i in range(nb):
        x = -1.5 + 0.22 * i
        filled = (t * 2.0 + i * 0.37) % 7 < 5
        bottle(m, bench + V(x, 0.12, 0.35), 1.0, cap=filled)
    if n in ("garage", "proud", "agar", "stare", "nailpolish"):
        # son and his friends fill bottles at night; a funnel, a jug
        if n == "garage":
            for c, x, ph in ((son, -0.9, 0.0), (pal1, 0.2, 1.3), (pal2, 1.2, 2.4)):
                p = GAR + V(x, 0, -2.0)
                pour = 0.5 + 0.5 * sin(4 * t + ph)
                hand = bench + V(x - 0.1, 0.45 + 0.15 * pour, 0.25)
                if n in ("stare",) and c is son:
                    continue
                P(m, t, c, p, yaw=0.0, nod=0.2, lean=0.1, hands=[hand + V(-0.25, -0.1, 0), hand],
                  expression=["content", "happy", "thinking"][[son, pal1, pal2].index(c)] if n == "garage" else "happy", id=c.name)
                blob(m, hand + V(0.05, 0.08, 0), (0.12, 0.16, 0.12), 81, "#f7f4ea", edge=0.012)      # jug
        if n == "garage":
            P(m, t, hero, GAR + V(-1.5, 0, 0.9), yaw=0.6, nod=0.05 * sin(3 * t),
              expression=face(t, "content", [(Lw(6, 11), 40, "happy")]), id="hero")
        if n == "nailpolish":
            # the strange thing on its word: a nail-polish bottle of white paint, close up
            k = ease(Lw(7, 5) - 0.1, Lw(7, 6), t)
            bp = GAR + V(0, 1.5, 0.4)
            bottle(m, bp, 1.8, cap=False)
            cap = bp + V(0.0, 0.27 + 0.3 * k, 0)                  # the cap with its brush lifts out
            blob(m, cap, (0.08, 0.13, 0.08), 81, "#1d1d22", edge=0.012)
            m.rod(cap - V(0, 0.1, 0), cap - V(0, 0.36, 0), 0.018, 44)
            blob(m, cap - V(0, 0.38, 0), (0.035, 0.06, 0.035), 81, C_WHITE)
            hand = cap + V(0.12, 0.08, 0.06)
            blob(m, hand, (0.11, 0.11, 0.11), 81, "#3a2218", edge=0.012)
            return
        if n == "proud":
            P(m, t, hero, GAR + V(-1.6, 0, 1.4), yaw=0.2, nod=0.04 * sin(4 * t), hands=[None, GAR + V(-0.95, 2.1, 1.9)],
              expression=face(t, "smirk", [(Lw(7, 3), 40, "happy")]), id="hero")
            bottle(m, GAR + V(-0.95, 2.18, 1.95), 1.3)
        elif n == "agar":
            up_ = ease(Lw(7, 11), Lw(7, 11) + 0.35, t)
            P(m, t, hero, GAR + V(-1.6, 0, 1.4), yaw=0.3, turn=0.10 * sin(5 * t), nod=0.05 * sin(7 * t), lean=0.10 * up_,
              hands=[None, lerp(GAR + V(-0.9, 1.2, 1.7), GAR + V(-0.75, 1.95, 2.05), up_)],
              expression=face(t, "smirk", [(Lw(7, 13), 90, "sly")]), id="hero")
        elif n == "stare":
            end = FL_END + 0.05
            ho = GAR + V(-1.6, 0, 1.4)
            shake = 0.26 * sin(13 * t) * ease(Lw(7, 14), Lw(7, 15), t) * (1 - ease(end - 0.2, end, t))
            stop = ease(Lw(7, 15), Lw(7, 15) + 0.25, t) * (1 - ease(end - 0.05, end + 0.2, t))
            P(m, t, hero, ho, yaw=0.3, turn=shake, lean=0.05 * (1 - ease(end, end + 0.3, t)),
              hands=[None, lerp(ho + V(0.7, 1.2, 0.3), ho + V(0.75, 2.05, 0.8), stop)],
              expression=face(t, "sly", [(end, 90, "neutral"), (end + 0.42, 90, "blink"), (end + 0.52, 90, "neutral")]), id="hero")
            k = ease(end + 0.05, end + 0.35, t)
            if k > 0.01:
                so = ho + V(3.1 - 1.5 * k, 0, -0.3)
                P(m, t, son, so, yaw=-0.3, hands=[None, so + V(-0.4, 2.0, 0.5)],
                  expression="neutral" if t < end + 0.6 else "blink" if t < end + 0.7 else "neutral", id="son")
                bottle(m, so + V(-0.4, 2.08, 0.55), 1.3)
        return
    if n == "pile":
        # 25 million a year: a mountain of bottles
        rng = np.random.default_rng(4)
        grow = ease(Lw(13, 8), Lw(13, 11), t)
        cnt = int(40 + 120 * grow)
        for i in range(cnt):
            r = np.sqrt(rng.uniform(0, 1)) * 3.2
            a = rng.uniform(0, 2 * pi)
            x, z = r * cos(a), r * sin(a) * 0.6
            y = 0.12 + (3.2 - r) * 0.75 * grow + rng.uniform(0, 0.2)
            bottle(m, GAR + V(x, y, z + 0.4), 1.6)
        P(m, t, son, GAR + V(-2.9, 0, 2.0), yaw=0.5, hands=[GAR + V(-3.4, 3.0, 2.3), GAR + V(-2.4, 3.0, 2.3)],
          expression="excited", id="son")
        P(m, t, hero, GAR + V(2.9, 0, 2.0), yaw=-0.5, expression=face(t, "surprised", [(Lw(13, 11), 40, "laugh")]), id="hero")


def big_scene(m, t, n):
    eo = BIG + V(0, 0, -1.4)
    if n in ("exec", "nahi"):
        bottle(m, BIG + V(0.4, 1.36, 0.1), 1.3)
        stamp = ease(Lw(8, 4) - 0.1, Lw(8, 4) + 0.05, t)
        hand = lerp(eo + V(0.7, 2.4, 0.8), BIG + V(0.15, 1.45, 0.1), stamp) if n == "nahi" else eo + V(0.8, 2.0 + 0.1 * sin(5 * t), 0.7)
        if t > Lw(8, 4) + 0.25:
            hand = eo + V(0.75, 2.2 + 0.1 * sin(6 * t), 0.8)
        P(m, t, exe, eo, yaw=0.0, turn=0.3 * sin(9 * t) * (t > Lw(8, 4)), lean=0.06, hands=[eo + V(-0.6, 1.5, 0.9), hand],
          talk=talk_shape(WORDS, t, line=8), expression=face(t, "smirk", [(Lw(8, 4) - 0.1, 40, "angry")]), id="exec")
        m.box(hand + V(0, -0.15, 0), V(0.18, 0.3, 0.18), 44)
        if t > Lw(8, 4) + 0.05:
            # a big red X stamped on the bottle's paper
            pc = BIG + V(-0.2, 1.27, 0.15)
            m.box(pc, V(0.5, 0.015, 0.64), 31)
            for a in (0.7, -0.7):
                blob(m, pc + V(0, 0.02, 0), (0.05, 0.01, 0.3), 81, "#d8342c", rot(a))
        if n == "exec":
            P(m, t, hero, BIG + V(-1.3, 0, 1.6), yaw=-0.6, hands=[None, BIG + V(-0.7, 2.0, 1.8)],
              expression=face(t, "excited", [(Lw(8, 3), 40, "worried")]), id="hero")
        return
    if n == "bulk":
        # the same company now carries crates of her bottles
        k = ease(L(13), Lw(13, 6), t)
        P(m, t, exe, eo + V(-1.0 + 1.0 * k, 0, 1.0), yaw=0.2, nod=0.1, hands=[eo + V(-1.4 + k, 1.7, 1.6), eo + V(-0.4 + k, 1.7, 1.6)],
          expression=face(t, "happy", [(Lw(13, 6), 40, "excited")]), id="exec")
        c = eo + V(-0.9 + k, 1.55, 1.65)
        m.box(c, V(1.2, 0.45, 0.6), 44)
        for i in range(5):
            for j in range(2):
                bottle(m, c + V(-0.44 + 0.22 * i, 0.3, -0.12 + 0.24 * j), 1.0)
        for i in range(3):
            cc = BIG + V(1.8, 0.25 + 0.5 * i, 0.4)
            m.box(cc, V(1.2, 0.45, 0.6), 44, c=0.3)
        return


def lab_scene(m, t, n):
    wall = LAB + V(-1.0, 0, -2.84)
    if n in ("ruko", "drop"):
        hp = LAB + V(-1.2, 0, 0.6)
        lift = ease(L(11) + 0.2, L(11) + 0.6, t)
        bp = hp + V(0.6, 1.8 + 0.5 * lift, 0.6)
        P(m, t, hero, hp, yaw=0.25, turn=turn(t, L(11), L(11) + 0.4, -0.4, 0.15), nod=0.05 * sin(5 * t),
          hands=[None, bp + V(0.0, -0.16, 0.0)],
          expression=face(t, "shock", [(Lw(11, 1), 40, "confused"), (Lw(11, 7), 40, "thinking")]), id="hero")
        bottle(m, bp, 1.5, cap=n == "ruko")
        if n == "drop":
            d = ((t - Lw(11, 2)) % 1.0)
            blob(m, bp + V(0, 0.25 - 1.2 * d * d, 0.05), (0.05, 0.07, 0.05), 81, C_WHITE, edge=0.008)
        blob(m, wall + V(1.0, 3.0, 0), (0.6, 0.45, 0.03), 81, "#6b4a2a")    # the stain on the wall
        return
    if n == "painter":
        # a painter never scrubs a stain: he rolls white over it
        k = ease(Lw(12, 4), Lw(12, 6), t)
        blob(m, wall + V(1.0, 3.0, 0), (0.6, 0.45, 0.03), 81, "#6b4a2a")
        if k > 0.02:
            blob(m, wall + V(1.0, 3.6 - 0.65 * k, 0.02), (0.75, 0.62 * k + 0.05, 0.03), 81, "#f1ede4")
        po = LAB + V(-1.05, 0, -1.7)
        ry = 3.6 - 1.1 * k + 0.2 * sin(8 * t) * (k < 0.98)
        roller = wall + V(1.0, ry, 0.12)
        tube(m, [roller + V(-0.45, 0, 0), roller + V(0.45, 0, 0)], 0.12, 81, "#f1ede4", 0.012)
        m.rod(roller, roller + V(-0.3, -0.9, 0.8), 0.03, 44)
        P(m, t, painter, po, yaw=0.45, lean=0.08, hands=[roller + V(-0.3, -0.9, 0.8), roller + V(-0.2, -0.6, 0.55)],
          expression=face(t, "content", [(Lw(12, 2), Lw(12, 4), "squint"), (Lw(12, 5), 40, "happy")]), id="painter")
        P(m, t, hero, LAB + V(1.25, 0, 0.4), yaw=-0.5, expression=face(t, "thinking", [(Lw(12, 5), 40, "surprised")]), id="hero")
        return
    if n == "artist":
        e = LAB + V(3.4, 0, -0.6)
        hp = e + V(-1.4, 0, 0.9)
        dab = 0.5 + 0.5 * sin(9 * t)
        tip = e + V(-0.35 + 0.1 * dab, 2.6, 0.08)
        P(m, t, hero, hp, yaw=0.6, lean=0.05, hands=[hp + V(-0.5, 1.6, 0.5), tip + V(-0.25, -0.1, 0.25)],
          expression=face(t, "happy", [(Lw(12, 9), 40, "excited")]), id="hero")
        brush(m, tip, V(-0.6, 0.6, 0.5), white=False)
        blob(m, hp + V(-0.55, 1.62, 0.55), (0.3, 0.03, 0.22), 81, "#c8a46a", edge=0.012)         # palette
        for i, c in enumerate(("#d8342c", "#2b4aa6", "#f0b429", C_WHITE)):
            blob(m, hp + V(-0.7 + 0.1 * i, 1.66, 0.55), (0.04, 0.02, 0.04), 81, c)
        return


def sold_scene(m, t, n):
    k = ease(Lw(14, 4), Lw(14, 4) + 0.4, t)
    for c, x, ex in ((hero, -0.9, "laugh"), (son, 0.9, "excited")):
        p = SOLD + V(x, 0, 0.4)
        P(m, t, c, p, yaw=-0.25 * np.sign(x), nod=0.1 * sin(12 * t) * k, bob=0.15 * abs(sin(6 * t)) * k,
          hands=[p + V(-0.5, 2.0 + 1.0 * k, 0.4), p + V(0.5, 2.0 + 1.0 * k, 0.4)],
          expression=face(t, "happy", [(Lw(14, 4), 40, ex)]), id=c.name)
    rng = np.random.default_rng(8)
    for i in range(26):
        x, z, ph = rng.uniform(-3, 3), rng.uniform(-1, 1.5), rng.uniform(0, 1)
        y = 6.5 - ((t * 1.3 + ph) % 1.0) * 6.5
        coin(m, SOLD + V(x, y, z), 0.9)


def school_scene(m, t, n):
    kp = SCH + V(0, 0, 0.0)
    d = SCH + V(0, 1.3, 0.85)
    m.box(d + V(0.2, 0.02, 0.05), V(0.9, 0.02, 0.62), 31, R=rot(0.1))          # notebook
    for j in range(5):
        blob(m, d + V(0.2, 0.04, -0.15 + 0.07 * j), (0.32, 0.004, 0.01), 81, "#2b4aa6", rot(0.1))
    blob(m, d + V(-0.75, 0.32, -0.05), (0.32, 0.34, 0.2), 81, "#d8342c", edge=0.018)           # school bag
    blob(m, d + V(-0.75, 0.42, 0.14), (0.2, 0.14, 0.04), 81, "#f0b429")
    out = ease(Lw(15, 6), Lw(15, 6) + 0.5, t)
    pen = lerp(d + V(-0.65, 0.5, 0.1), d + V(0.25, 0.25, 0.05), out)
    blob(m, pen, (0.05, 0.16, 0.05), 81, C_WHITE, roll(1.2 * out), 0.01)
    blob(m, pen + V(0, 0.17, 0), (0.05, 0.05, 0.05), 81, "#2b4aa6")
    dab = ease(Lw(15, 9), Lw(15, 10), t)
    if dab > 0.02:
        blob(m, d + V(0.25, 0.045, 0.06), (0.08 * dab, 0.004, 0.05 * dab), 81, C_WHITE)
    P(m, t, kid, kp, yaw=0.05, nod=0.15 + 0.1 * out, lean=0.08, hands=[d + V(-0.35, 0.3, -0.05), pen + V(0.0, 0.12, -0.08)],
      expression=face(t, "worried", [(Lw(15, 6), Lw(15, 10), "thinking"), (Lw(15, 10), 40, "happy")]), id="kid")


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "office")
    {"office": office_scene, "garage": garage_scene, "big": big_scene, "lab": lab_scene, "sold": sold_scene,
     "school": school_scene}[z](m, t, n)


CUES = [
    (0.15, "click"), (Lw(0, 4), "pass"), (Lw(0, 7), "chime"),
    (Lw(1, 4), "click"), (Lw(1, 7), "crack"), (Lw(1, 11), "pass"),
    (Lw(2, 2), "click"), (Lw(2, 10), "pass"), (Lw(3, 4), "chime"), (Lw(3, 6), "click"),
    (Lw(4, 6), "thump"), (Lw(4, 11), "step"), (Lw(5, 3), "thump"), (Lw(5, 5), "click"), (Lw(5, 7), "crack"),
    (Lw(5, 10), "thump"), (Lw(6, 3), "chime"), (Lw(6, 6), "pass"), (Lw(6, 11), "click"),
    (Lw(7, 3), "click"), (Lw(7, 5), "pass"), (Lw(7, 14), "thump"), (FL_END + 0.1, "click"),
    (L(8), "pass"), (Lw(8, 4), "thump"), (Lw(9, 4), "rumble"), (Lw(10, 3), "chime"), (Lw(10, 8), "thump"),
    (Lw(11, 0), "chime"), (Lw(11, 7), "click"), (Lw(12, 4), "pass"), (Lw(12, 9), "chime"), (Lw(12, 13), "click"),
    (Lw(13, 6), "thump"), (Lw(13, 10), "rumble"), (Lw(14, 4), "chime"), (Lw(15, 2), "click"), (Lw(15, 6), "pass"),
    (Lw(15, 10), "chime"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=("BANK", "MISTAKE OUT", "SOLD $47.5M"))

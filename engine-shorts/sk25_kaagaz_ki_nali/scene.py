"""Sachchi Kahaani #25: Kaagaz Ki Nali (a doctor rolls paper into a tube to hear a heart: the stethoscope, Paris 1816).
Animation engine + our bean cast. Built from sk24's scene.py (F(), cam2(), face(), sbox(), string())."""

import json
from math import pi, sin, cos, atan2
from pathlib import Path

import numpy as np

from engine.animation import turn, gesture
from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube, put, LEG
from engine.core import V, ease, lerp, rot, roll, tilt, sat, unit, roundmesh
from engine.environments import terrain, pine, house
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


WARD = V(0, 0, 0)        # hospital ward, Paris
STU = V(90, 0, 0)        # the doctor's study / workbench
SCH = V(0, 0, 90)        # school classroom (explainer)
CLN = V(-90, 0, 0)       # a clinic today

# ---------------------------------------------------------------- cast (bean)
hero = B("Doctor", "#2e9e6a", hair="sidepart", haircol="#3a2414", bowtie="#1d1b22", collar="#ffffff", buttons="#c9a227",
         tall=0.97)
girl = B("Patient", "#ef7fa8", hair="long", haircol="#6b3a1e", earrings=True, buttons="", collar="", tall=0.9, fat=0.95)
rival = B("BigDoc", "#2a3f7a", hair="short", haircol="#4a2e1c", beard="full", beardcol="#4a2e1c",
          fat=1.2, tall=1.05, buttons="#c9a227")
doubt = B("Doubter", "#f2c21c", hair="balding", haircol="#a9a3a3", mustache="walrus", beardcol="#8a8580", glasses=True,
          fat=1.1, buttons="")
fat = B("FatMan", "#efe6d2", hair="bald", stubble=True, fat=1.25, tall=0.88, buttons="", collar="")
st1 = B("Student1", "#c8342c", hat="peaked", hatcol="#24346a", tall=0.92, buttons="")
st2 = B("Student2", "#1f8f8a", hair="curly", haircol="#2a1d16", tall=1.0, buttons="")
kid1 = B("Kid1", "#f08a24", hair="spiky", haircol="#1f1716", tall=0.74, buttons="", collar="")
kid2 = B("Kid2", "#4aa8e8", hair="braid", haircol="#1f1716", tall=0.74, buttons="", collar="", bindi=True)
mdoc = B("ModernDoc", "#fbfbf7", hair="bun", haircol="#1f1716", glasses=True, bindi=True, earrings=True, buttons="#8fc7f5", tall=0.95)
doc2 = B("Doc2", "#7d3fb5", hat="turban", hatcol="#f0982a", hair="none", beard="full", beardcol="#2e2320", buttons="")
doc3 = B("Doc3", "#9bc53d", hair="short", haircol="#3a2414", glasses=True, buttons="", tall=0.9)
CAST = (hero, girl, rival, doubt, fat, st1, st2, kid1, kid2, mdoc, doc2, doc3)

INK = "#24242c"
PAPER = "#f3ead2"
WOOD = "#9a6232"
HEART = "#e5262f"


# ---------------------------------------------------------------- helpers
def sbox(m, pos, size, col, R=np.eye(3), edge=0.012, e=0.22):
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(22, 16)
    b = np.sign(q) * np.abs(q) ** e
    nn = unit(np.sign(q) * np.abs(q) ** (2 - e) / size) @ R.T
    put(m, (b * size) @ R.T + pos, 81, col, edge, n=nn)


def head_at(spec, o, yaw=0.0, lean=0.0):
    """where pose() will put the head (without the small sway)."""
    hip = o + V(0, LEG * spec.tall, 0)
    return hip + rot(yaw) @ tilt(lean) @ V(0, 1.67, 0.05)


def yaw_to(a, b):
    d = b - a
    return atan2(float(d[0]), float(d[2]))


def ring(m, c, n, r, col, rad=0.022):
    """a circle (sound wave) around centre c, perpendicular to direction n."""
    n = unit(n)
    a = unit(np.cross(n, V(0, 1, 0)) if abs(n[1]) < 0.9 else np.cross(n, V(1, 0, 0)))
    b = np.cross(n, a)
    pts = [c + r * (cos(u) * a + sin(u) * b) for u in np.linspace(0, 2 * pi, 19)]
    tube(m, pts, rad, 81, col)


def waves(m, a, b, t, col="#ff4d4d", r=0.16, speed=1.4, n=4, rad=0.022, fade=False):
    """rings travelling from a to b."""
    d = b - a
    for i in range(n):
        u = (t * speed + i / n) % 1.0
        rr = r * (1 + (1.4 * u if fade else 0.0))
        if fade and u > 0.75:
            continue
        ring(m, a + d * u, d, rr, col, rad)


def heart(m, c, t, s=1.0, beat=True, col=HEART, R=np.eye(3)):
    k = 1 + (0.18 * max(0.0, sin(2 * pi * 1.6 * t)) ** 6 if beat else 0)
    s = s * k
    for x in (-0.11, 0.11):
        blob(m, c + R @ V(x * s, 0.06 * s, 0), (0.14 * s, 0.14 * s, 0.07 * s), 81, col, R, 0.01)
    sbox(m, c + R @ V(0, -0.06 * s, 0), (0.15 * s, 0.15 * s, 0.07 * s), col, R @ roll(pi / 4), 0.01, e=0.4)


def paper_tube(m, a, b, r=0.11, col=PAPER):
    tube(m, [a, b], r, 81, col, 0.014)
    # spiral seam so it reads as rolled paper
    d = b - a
    n = unit(d)
    x = unit(np.cross(n, V(0, 1, 0)) if abs(n[1]) < 0.9 else np.cross(n, V(1, 0, 0)))
    y = np.cross(n, x)
    pts = [a + d * u + (r + 0.004) * (cos(9 * u) * x + sin(9 * u) * y) for u in np.linspace(0.02, 0.98, 30)]
    tube(m, pts, 0.008, 81, "#b8ab8a")


def wood_tube(m, a, b, r=0.1):
    tube(m, [a, b], r, 81, WOOD, 0.014)
    d = unit(b - a)
    blob(m, b, (r * 1.6, r * 1.6, r * 1.6), 81, "#7a4a1e", edge=0.012)    # flared ear end
    blob(m, a - d * 0.02, (r * 1.1, r * 1.1, r * 1.1), 81, "#7a4a1e")


def sheets(m, c, R, k):
    """a flat stack of paper (k=0) rolling into a tube (k=1)."""
    w = 0.42 * (1 - k) + 0.02
    if k < 0.98:
        sbox(m, c + R @ V(0.12 * k, 0, 0), (w, 0.38, 0.02 + 0.03 * k), PAPER, R, 0.012, e=0.3)
    if k > 0.35:
        rr = 0.11 * sat((k - 0.35) / 0.65)
        tube(m, [c + R @ V(0.42 * (1 - k) - 0.2, -0.38, 0), c + R @ V(0.42 * (1 - k) - 0.2, 0.38, 0)], rr, 81, PAPER, 0.014)


def newspaper(m, c, R, rolled=0.0):
    if rolled < 0.5:
        sbox(m, c, (0.4, 0.3, 0.015), "#ece6d6", R, 0.012, e=0.3)
        for i in range(4):
            blob(m, c + R @ V(-0.1, 0.18 - 0.1 * i, 0.02), (0.24, 0.018, 0.005), 81, "#55555e", R)
        blob(m, c + R @ V(0.22, 0.1, 0.02), (0.1, 0.1, 0.005), 81, "#8a8a94", R)
    else:
        tube(m, [c + R @ V(-0.38, 0, 0), c + R @ V(0.38, 0, 0)], 0.09, 81, "#ece6d6", 0.014)
        for x in (-0.2, 0.0, 0.2):
            blob(m, c + R @ V(x, 0, 0.0), (0.02, 0.095, 0.095), 81, "#55555e", R)


def stetho(m, p, yaw, tall=1.0, fat_=1.0, chest=None):
    """modern stethoscope worn round the neck of a person at p."""
    R = rot(yaw)
    y0 = LEG * tall + 1.1
    w = 0.42 + 0.2 * (fat_ - 1)
    back = [p + R @ V(sx * w * cos(a), y0 + 0.06 * sin(a), -0.25 + 0.55 * sin(a)) for sx in (1,) for a in np.linspace(-0.2, pi + 0.2, 9)]
    tube(m, back, 0.035, 81, "#1d1b22")
    for sx in (-1, 1):
        tube(m, [p + R @ V(sx * w, y0, 0.1), p + R @ V(sx * 0.3, y0 - 0.55, 0.5 + 0.1 * (fat_ - 1)),
                 p + R @ V(sx * 0.12, y0 - 0.9, 0.55 + 0.12 * (fat_ - 1))], 0.035, 81, "#1d1b22")
    c = p + R @ V(0.1, y0 - 1.0, 0.6 + 0.15 * (fat_ - 1))
    blob(m, c, (0.13, 0.13, 0.05), 81, "#c8ccd4", R, 0.012)
    blob(m, c + R @ V(0, 0, 0.03), (0.08, 0.08, 0.03), 81, "#3a3d44", R)


def stetho_free(m, c, R, s=1.0):
    """a stethoscope lying/floating: two earpieces, Y tube, chest piece."""
    top = [c + R @ V(sx * 0.35 * s, 0.75 * s, 0) for sx in (-1, 1)]
    mid = c + R @ V(0, 0.15 * s, 0)
    for tp in top:
        tube(m, [tp, lerp(tp, mid, 0.5) + R @ V(0, -0.05, 0), mid], 0.04 * s, 81, "#c8ccd4", 0.01)
        blob(m, tp + R @ V(0, 0.06 * s, 0), (0.06 * s, 0.07 * s, 0.06 * s), 81, "#1d1b22")
    tube(m, [mid, c + R @ V(0.25 * s, -0.4 * s, 0.05), c + R @ V(0.05 * s, -0.85 * s, 0)], 0.045 * s, 81, "#1d1b22", 0.01)
    cp = c + R @ V(0.05 * s, -0.95 * s, 0)
    blob(m, cp, (0.17 * s, 0.17 * s, 0.06 * s), 81, "#c8ccd4", R, 0.012)
    blob(m, cp + R @ V(0, 0, 0.04), (0.1 * s, 0.1 * s, 0.03), 81, "#3a3d44", R)


def eyes(m, c, R, s=1.0, look=0.0, blink=False):
    for x in (-0.09, 0.09):
        e = c + R @ V(x * s, 0, 0)
        blob(m, e, (0.07 * s, 0.085 * s if not blink else 0.012 * s, 0.03 * s), 81, "#fdfcf6", R, 0.008)
        if not blink:
            blob(m, e + R @ V(0.025 * s * look, -0.01, 0.025 * s), (0.032 * s, 0.038 * s, 0.01 * s), 81, "#16161c", R)


def bed(m, p, yaw=0.0):
    R = rot(yaw)
    sbox(m, p + R @ V(0, 0.45, 0), (1.0, 0.18, 2.1), WOOD, R, 0.014)
    sbox(m, p + R @ V(0, 0.68, 0), (0.95, 0.12, 2.0), "#f4f1ea", R, 0.012)
    sbox(m, p + R @ V(0, 0.84, -1.6), (0.65, 0.12, 0.32), "#ffffff", R, 0.01)
    sbox(m, p + R @ V(0, 1.0, -2.05), (1.0, 0.75, 0.08), WOOD, R, 0.014)
    blob(m, p + R @ V(0, 0.76, 0.55), (0.98, 0.07, 0.9), 81, "#7fb6d9", R, 0.01)    # blanket


def desk(m, p, w=2.4, d=1.1, h=1.25, col="#7a4a1e"):
    sbox(m, p + V(0, h, 0), (w / 2, 0.07, d / 2), col, edge=0.014)
    for sx in (-1, 1):
        for sz in (-1, 1):
            sbox(m, p + V(sx * (w / 2 - 0.12), h / 2, sz * (d / 2 - 0.1)), (0.06, h / 2, 0.06), col, edge=0.01)


# ---------------------------------------------------------------- worlds
def room(m, o, wall=13, wc=0.5, trim=35):
    m.box(o + V(0, 0.03, 0), V(22, 0.06, 18), 44)                          # wooden floor
    m.box(o + V(0, 7, -4.2), V(22, 14, 0.3), wall, c=wc)                  # back wall (tall: wide shots)
    m.box(o + V(-9, 7, 1), V(0.3, 14, 18), wall, c=wc)                    # left wall
    m.box(o + V(0, 0.75, -4.03), V(22, 1.5, 0.06), trim)                  # wainscot
    m.box(o + V(-8.83, 0.75, 1), V(0.06, 1.5, 18), trim)


def ward(m):
    o = WARD
    room(m, o)
    for x in (-3.2, 3.6):
        m.box(o + V(x, 4.4, -4.02), V(1.8, 2.4, 0.05), 34)                # windows
        m.box(o + V(x, 4.4, -3.99), V(0.08, 2.4, 0.04), 44)
        m.box(o + V(x, 4.4, -3.99), V(1.8, 0.08, 0.04), 44)
    bed(m, o + V(0.9, 0, -1.5))
    bed(m, o + V(4.9, 0, -1.5))
    sbox(m, o + V(-2.4, 0.55, -3.4), (0.45, 0.55, 0.35), WOOD, edge=0.012)      # side cabinet
    blob(m, o + V(-2.4, 1.3, -3.4), (0.12, 0.18, 0.12), 81, "#4aa8e8", edge=0.008)  # water jug


def study(m):
    o = STU
    room(m, o, wall=31, wc=0.45, trim=44)
    desk(m, o + V(0, 0, -0.6))
    m.box(o + V(2.0, 3.2, -3.95), V(3.2, 0.12, 0.6), 44)                  # shelf
    m.box(o + V(2.0, 4.6, -3.95), V(3.2, 0.12, 0.6), 44)
    for i, col in enumerate(("#8a1c22", "#24346a", "#3b7a45", "#7a4a1e", "#c9a227", "#24346a")):
        sbox(m, o + V(0.8 + 0.42 * i, 4.98, -3.95), (0.16, 0.32, 0.25), col, edge=0.01)
    m.box(o + V(-3.2, 4.4, -4.02), V(1.8, 2.4, 0.05), 34)


def school(m):
    o = SCH
    room(m, o, wall=13, wc=0.3, trim=35)
    m.box(o + V(0, 4.4, -4.02), V(4.0, 2.2, 0.05), 35)                    # blackboard
    m.box(o + V(0, 4.4, -4.04), V(4.3, 2.5, 0.04), 44)


def clinic(m):
    o = CLN
    room(m, o, wall=13, wc=0.6, trim=35)
    m.box(o + V(0, 4.6, -4.0), V(3.6, 1.2, 0.06), 51)                     # "200 YEARS" board (box 50 runs along X)
    sbox(m, o + V(-3.0, 0.6, -3.2), (0.8, 0.6, 0.5), "#e9eef4", edge=0.012)    # white cabinet
    blob(m, o + V(-3.0, 1.45, -3.2), (0.18, 0.25, 0.18), 81, "#3fa34d", edge=0.008)  # plant


def world(m):
    a = np.linspace(-140, 140, 113)
    terrain(m, a, a, lambda x, z: 0 * x)
    ward(m)
    study(m)
    school(m)
    clinic(m)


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


# positions
GIRL = WARD + V(0.9, -0.22, -0.55)        # sitting on the edge of bed 1, facing the camera
GYAW = 0.25
HERO = WARD + V(-0.75, 0, 0.35)           # standing to her right (screen left)
FATP = WARD + V(5.0, 0, 0.9)              # fat man standing in front of bed 2
RIVP = WARD + V(3.6, 0, 0.55)            # big doctor beside him
DBP = WARD + V(-4.4, 0, 0.8)              # doubter in the corner
STP = [WARD + V(1.6, 0, 1.7), WARD + V(2.5, 0, 2.3), WARD + V(-0.2, 0, 1.9)]

DESK = STU + V(0, 0, -0.6)
HSTU = STU + V(0, 0, 0.35)                # hero behind/at the desk (desk in front of him)
BOOK = STU + V(0.55, 1.32, -0.75)

BENCH0, BENCH1 = SCH + V(-1.35, 1.25, -1.0), SCH + V(1.35, 1.25, -1.0)
K1 = SCH + V(-1.85, 0, -0.45)
K2 = SCH + V(1.85, 0, -0.45)

MD = CLN + V(0, 0, 0)

FL0 = Lw(7, 0)
FL_END = Le(7, 15)                        # "karna."
OPEN = F(HERO + V(0.5, 0, 0), 2.0, 6.6, 18, 0.2, 40)


def build_shots():
    S = []
    add = lambda name, t0, fr, light="noon", punch=None: S.append((name, t0, fr, light, punch))
    add("open", 0.0, OPEN, punch=Lw(0, 5))
    add("twoshot", Lw(0, 7) - 0.05, F(WARD + V(0.1, 0, -0.1), 2.0, 8.4, 8, 0.4, 42), punch=Lw(0, 13))
    add("earold", L(1), F(WARD + V(4.25, 0, 1.3), 1.9, 10.3, 14, 0.6, 44), punch=Lw(1, 6))
    add("sharam", Lw(1, 9) - 0.05, F(WARD + V(0.0, 0, -0.1), 2.1, 8.6, 2, 0.4, 42), punch=Lw(1, 13))
    add("fat", L(2), F(WARD + V(4.35, 0, 1.2), 1.9, 8.4, 22, 0.4, 40), punch=Lw(2, 8))
    add("doubter", L(3) - 0.04, F(DBP, 2.3, 6.2, 16, 0.2, 40), punch=Lw(3, 3))
    add("akhbaar", Lw(3, 7) - 0.04, F(DBP + V(0.2, 0, 0), 1.9, 5.4, 26, 0.2, 38), punch=Lw(3, 10))
    add("bigdoc", L(4) - 0.04, F(WARD + V(4.25, 0, 1.3), 1.9, 10.6, 6, 0.6, 44), punch=Lw(4, 6))
    add("clap", Lw(4, 7) - 0.04, F(WARD + V(1.3, 0, 2.0), 2.1, 10.4, -4, 0.5, 44), punch=Lw(4, 9))
    add("tube2", L(5) - 0.04, F(WARD + V(0.1, 0, -0.1), 2.0, 7.8, -6, 0.4, 42), punch=Lw(5, 3))
    add("heart", Lw(5, 5) - 0.04, F(WARD + V(0.05, 0, -0.1), 2.2, 7.9, 4, 0.1, 40), punch=Lw(5, 7))
    add("saaf", Lw(5, 8) - 0.04, F(HERO + V(0.2, 0, 0.0), 2.5, 6.2, 20, 0.1, 40), punch=Lw(5, 12))
    add("wood", L(6) - 0.04, F(HSTU + V(0, 0, -0.5), 1.8, 5.6, 10, 0.4, 40), "dawn", Lw(6, 5))
    add("queue", Lw(6, 7) - 0.04, F(STU + V(0.4, 0, 1.6), 2.0, 9.6, 14, 0.4, 44), "dawn", Lw(6, 8))
    add("book", Lw(6, 10) - 0.04, F(DESK + V(0.2, 0, 0), 1.9, 6.2, -10, 0.6, 40), "dawn", Lw(6, 11))
    add("allreal", FL0 - 0.04, F(HSTU, 2.3, 6.4, 10, 0.2, 40), "dawn", Lw(7, 2))
    add("tubeeyes", Lw(7, 4) - 0.05, F(DESK + V(0.7, 1.3, 0.3), 0.55, 3.8, 6, 0.0, 40), "dawn", Lw(7, 6))
    add("agar", Lw(7, 8) - 0.05, F(HSTU, 2.4, 5.2, 14, 0.1, 38), "dawn", Lw(7, 10))
    add("stare", Lw(7, 11) - 0.04, F(HSTU + V(0.4, 0, 0.2), 2.3, 6.4, 8, 0.0, 40), "dawn", Lw(7, 14))
    add("dust", L(8) - 0.04, F(BOOK + V(0.1, -1.3, 0), 1.4, 4.2, 4, 0.3, 40), "dawn", Lw(8, 3))
    add("still", Lw(8, 6) - 0.04, F(WARD + V(4.25, 0, 1.3), 1.9, 11.8, 20, 0.8, 46), punch=Lw(8, 8))
    add("rival", L(9) - 0.04, F(WARD + V(4.25, 0, 1.3), 2.0, 9.1, 12, 0.2, 40), punch=Lw(9, 3))
    add("dhap", Lw(9, 5) - 0.04, F(WARD + V(4.4, 0, 1.25), 1.8, 7.0, 20, 0.0, 40), punch=Lw(9, 6))
    add("gum", Lw(9, 7) - 0.04, F(WARD + V(4.3, 0, 1.3), 1.9, 10.1, 18, 0.4, 42), punch=Lw(9, 9))
    add("ruko", L(10) - 0.04, F(HERO + V(0.2, 0, 0), 2.4, 5.6, 14, 0.1, 40), punch=Lw(10, 1))
    add("better", Lw(10, 2) - 0.04, F(HERO + V(0.35, 0, 0), 2.4, 6.6, 4, 0.0, 40), punch=Lw(10, 5))
    add("school", Lw(10, 6) - 0.04, F(K1 + V(0.7, 0, -0.4), 1.4, 6.2, 22, 0.6, 42), punch=Lw(10, 10))
    add("tap", L(11) - 0.04, F(SCH + V(0.4, 0, -0.8), 1.5, 12.6, -6, 1.0, 46), punch=Lw(11, 4))
    add("earkid", Lw(11, 5) - 0.04, F(K1 + V(0.6, 0, -0.4), 1.3, 6.0, 26, 0.6, 42), punch=Lw(11, 7))
    add("compare", Lw(11, 9) - 0.04, F(SCH + V(0.25, 2.2, 0.4), 0.0, 11.5, 0, 0.3, 44), punch=Lw(11, 11))
    add("rubber", L(12) - 0.04, F(MD + V(0, 1.4, 0.4), 0.5, 5.4, 6, 0.3, 42), punch=Lw(12, 4))
    add("today", L(13) - 0.04, F(MD, 2.6, 7.6, 6, 0.3, 42), punch=Lw(13, 2))
    add("doctors", Lw(13, 5) - 0.04, F(MD + V(0, 0, 0.5), 2.2, 11.8, -2, 0.5, 44), punch=Lw(13, 8))
    add("callback", L(14) - 0.04, F(HERO + V(0.2, 0, 0), 2.3, 6.2, 12, 0.2, 40), punch=Lw(14, 1))
    add("pehchaan", Lw(14, 8) - 0.04, F(HERO + V(0.25, 0, 0), 2.4, 5.8, 16, 0.1, 40), punch=Lw(14, 12))
    add("back", Le(14, 13) + 0.02, F(HERO + V(0.5, 0, 0), 2.0, 7.4, 22, 0.3, 42), punch=None)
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
for z, names in {"stu": "wood queue book allreal tubeeyes agar stare dust", "sch": "school tap earkid compare",
                 "cln": "rubber today doctors"}.items():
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


# ---------------------------------------------------------------- acting pieces
def girl_sit(m, t, expr, hands=None, yaw=GYAW, nod=0.0):
    head, H = P(m, t, girl, GIRL, yaw=yaw, nod=nod, hands=hands or [GIRL + V(-0.55, 1.0, 0.45), GIRL + V(0.55, 1.0, 0.45)],
                expression=expr, id="girl")
    return head


def chest_of(head, yaw, side=-0.18, down=1.3, fwd=0.48):
    return head + rot(yaw) @ V(side, -down, fwd)


def hero_listen(m, t, expr, with_tube=True, lean=0.32, waves_on=False, wcol="#ff4d4d", hold=1.0):
    """the doctor bends to the patient with the paper tube between his ear and her chest."""
    gh = head_at(girl, GIRL, GYAW)
    ch = chest_of(gh, GYAW)
    yaw = yaw_to(HERO, GIRL) - 0.55            # turned ~30 deg to the camera
    hh = head_at(hero, HERO, yaw, lean)
    d = unit(V(float(ch[0] - hh[0]), 0, float(ch[2] - hh[2])))
    ear = hh + d * 0.6 + V(0, -0.05, 0)
    a, b = lerp(ear, ch, 1 - hold * 1.0) if hold < 1 else ear, ch
    if with_tube:
        tip = lerp(ear, ch, 0.0)
        paper_tube(m, ear + (ch - ear) * 0.02, ch)
        hands = [lerp(ear, ch, 0.35) + V(0, -0.12, 0), lerp(ear, ch, 0.72) + V(0, -0.12, 0)]
        if waves_on:
            waves(m, ch, ear, t, wcol, r=0.17, speed=1.3)
    else:
        hands = None
    P(m, t, hero, HERO, yaw=yaw, lean=lean, hands=hands, expression=expr, id="hero")
    return ear, ch


FYAW = -0.45
RDIR = unit(V(1.0, 0, -0.3))
RLEAN = 1.2


def fat_chest():
    fh = head_at(fat, FATP, FYAW)
    return chest_of(fh, FYAW, side=0.0, down=1.02, fwd=0.74)


def rival_base(lean=RLEAN):
    ch = fat_chest()
    yaw = yaw_to(V(0, 0, 0), RDIR)
    h0 = head_at(rival, V(0, 0, 0), yaw, lean)
    o = ch - RDIR * 0.6 - h0
    return V(float(o[0]), float(o[1]), float(o[2])), yaw


def rival_listen(m, t, expr, lean=RLEAN, talk=0):
    ch = fat_chest()
    o, yaw = rival_base(lean)
    P(m, t, rival, o, yaw=yaw, lean=lean, hands=[ch + V(-0.2, 0.35, 0.35), ch + V(-0.1, -0.4, 0.35)],
      expression=expr, talk=talk, id="rival")
    return ch - RDIR * 0.05, ch


def fat_sit(m, t, expr, nod=0.0):
    P(m, t, fat, FATP, yaw=FYAW, nod=nod, hands=[FATP + rot(FYAW) @ V(-0.85, 1.0, 0.3), FATP + rot(FYAW) @ V(0.85, 1.0, 0.3)],
      expression=expr, id="fat")


def students(m, t, clap=False, exprs=("happy", "laugh", "excited")):
    for i, c in enumerate((st1, st2, doubt)):
        p = STP[i]
        y = yaw_to(p, FATP) * 0.5
        if clap:
            k = abs(sin(9 * t + i))
            hc = p + rot(y) @ V(0, 1.75 + 0.1 * i, 0.55)
            hands = [hc + rot(y) @ V(-0.08 - 0.22 * k, 0, 0), hc + rot(y) @ V(0.08 + 0.22 * k, 0, 0)]
        else:
            hands = None
        P(m, t, c, p, yaw=y, bob=0.06 * abs(sin(7 * t + i)) * clap, hands=hands, expression=exprs[i], id=c.name)


# ---------------------------------------------------------------- scenes
def ward_scene(m, t, n):
    if n in ("open", "back"):
        tt = 0.0 if n == "back" else t
        k = ease(Lw(0, 3), Lw(0, 6) + 0.2, tt)
        yaw = 0.35
        R = rot(yaw)
        c = HERO + R @ V(0.0, 1.85, 0.62)
        sheets(m, c, R @ roll(0.0), k)
        P(m, t, hero, HERO, yaw=yaw, nod=0.18, hands=[c + R @ V(-0.36 + 0.26 * k, 0.0, 0.03), c + R @ V(0.36 - 0.1 * k, 0.0, 0.03)],
          expression=face(tt, "thinking", [(Lw(0, 5), 90, "determined")]), id="hero")
        return
    if n in ("twoshot",):
        hero_listen(m, t, face(t, "determined", [(Lw(0, 13), 90, "thinking")]))
        girl_sit(m, t, face(t, "surprised", [(Lw(0, 13) + 0.2, 90, "content")]))
        return
    if n in ("earold", "fat", "bigdoc", "still", "rival", "dhap", "gum"):
        fat_expr = "neutral"
        if n == "earold":
            ear, ch = rival_listen(m, t, face(t, "thinking", [(Lw(1, 6), 90, "content")]))
        elif n == "fat":
            ear, ch = rival_listen(m, t, face(t, "thinking", [(Lw(2, 8), 90, "confused")]))
            waves(m, ch, ear, t, "#9aa0aa", r=0.12 * (1 - 0.7 * ease(Lw(2, 6), Lw(2, 9), t)), speed=1.2, n=3, rad=0.018)
            fat_expr = "content"
        elif n == "bigdoc":
            ear, ch = rival_listen(m, t, face(t, "determined", [(Lw(4, 6), 90, "smirk")]))
        elif n == "still":
            ear, ch = rival_listen(m, t, "thinking")
            # a second doctor doing the same at bed 1
        elif n == "rival":
            ear, ch = rival_listen(m, t, face(t, "smirk", [(Lw(9, 3), 90, "happy")]))
        elif n == "dhap":
            ear, ch = rival_listen(m, t, "thinking")
            waves(m, ch, ear, t, "#8a8f99", r=0.1, speed=0.9, n=2, rad=0.016)
            for i in range(3):    # "dhap" puffs swallowed by the belly
                u = (t * 1.6 + i / 3) % 1
                blob(m, ch + V(0.1 * i - 0.1, 0.1, 0.35 + 0.2 * u), (0.08 * (1 - u), 0.08 * (1 - u), 0.03), 81, "#b9bec8")
            fat_expr = "tired"
        else:  # gum: the real heart alarm he can't hear
            ear, ch = rival_listen(m, t, face(t, "happy", [(Lw(9, 8), 90, "confused")]))
            hc = fat_chest() + rot(FYAW) @ V(0.35, 0.1, 0.15)
            al = int(t * 6) % 2
            heart(m, hc, t * 2.2, 0.85, col=HEART if al else "#ff9a3c")
            for i in range(3):
                ring(m, hc + V(0, 0, 0.05), V(0, 0, 1), 0.35 + 0.18 * i + 0.1 * ((t * 3) % 1), "#ff3b30", 0.02)
            fat_expr = face(t, "worried", [(Lw(9, 9), 90, "sad")])
        fat_sit(m, t, fat_expr)
        return
    if n == "sharam":
        yaw = yaw_to(HERO, GIRL) - 0.9
        P(m, t, hero, HERO, yaw=yaw, turn=turn(t, Lw(1, 9), Lw(1, 9) + 0.4, 0.0, -0.4), lean=-0.08,
          hands=[HERO + rot(yaw) @ V(-0.5, 2.2 + 0.1 * sin(9 * t), 0.5), HERO + rot(yaw) @ V(0.5, 2.2 - 0.1 * sin(9 * t), 0.5)],
          expression=face(t, "worried", [(Lw(1, 12), 90, "scared")]), id="hero")
        gh = head_at(girl, GIRL, GYAW)
        girl_sit(m, t, face(t, "surprised", [(Lw(1, 11), 90, "scared")]), nod=0.1,
                 hands=[gh + V(-0.55, -0.7, 0.55), gh + V(0.55, -0.7, 0.55)])
        for i in range(2):   # blush
            blob(m, gh + rot(GYAW) @ V(0.32 * (2 * i - 1), -0.12, 0.55), (0.1, 0.05, 0.02), 81, "#ff5a7a")
        return
    if n in ("doubter", "akhbaar"):
        yaw = 0.35
        R = rot(yaw)
        talk = talk_shape(WORDS, t, line=3)
        if n == "doubter":
            npc = DBP + R @ V(0.45, 1.85, 0.6)
            newspaper(m, npc, R)
            P(m, t, doubt, DBP, yaw=yaw, nod=0.1 * sin(12 * t), lean=-0.1, hands=[npc + R @ V(-0.38, -0.1, 0), npc + R @ V(0.38, -0.1, 0)],
              talk=talk, expression=face(t, "laugh", [(Lw(3, 3), Lw(3, 6) + 0.3, "smirk")]), id="doubt")
        else:
            roll_k = ease(Lw(3, 7), Lw(3, 8) + 0.2, t)
            wrist = DBP + R @ V(-0.55, 1.75, 0.6)
            ear_side = DBP + R @ V(0.0, 2.55, 0.62)
            if roll_k < 0.5:
                npc = DBP + R @ V(0.45, 1.85, 0.6)
                newspaper(m, npc, R)
                hands = [npc + R @ V(-0.38, -0.1, 0), npc + R @ V(0.38, -0.1, 0)]
            else:
                # the newspaper pressed on his own wrist like a doctor feeling the pulse: "nabz"
                newspaper(m, wrist + R @ V(0.35, 0.05, 0.08), R @ roll(-0.35))
                hands = [wrist, wrist + R @ V(0.6, 0.15, 0.12)]
            P(m, t, doubt, DBP, yaw=yaw, turn=0.25 * ease(Lw(3, 9), Lw(3, 10), t), nod=0.08 * sin(11 * t),
              hands=hands, talk=talk, expression=face(t, "laugh", [(Lw(3, 10), 90, "smirk")]), id="doubt")
            P(m, t, st1, DBP + V(-0.9, 0, -1.3), yaw=0.6, nod=0.12 * sin(10 * t), expression="laugh", id="st1")
        return
    if n == "clap":
        students(m, t, clap=True)
        hp = WARD + V(0.1, 0, 3.4)
        P(m, t, hero, hp, yaw=0.5, nod=0.12, expression=face(t, "sad", [(Lw(4, 9), 90, "tired")]),
          hands=[hp + V(0.2, 1.3, 0.6), hp + V(0.65, 1.2, 0.45)], id="hero")
        paper_tube(m, hp + V(0.15, 1.25, 0.65), hp + V(0.75, 1.0, 0.5))
        return
    if n in ("tube2", "heart", "saaf"):
        wv = t > Lw(5, 5) - 0.1
        ex = "thinking"
        if n == "tube2":
            ex = face(t, "thinking", [(Lw(5, 3), 90, "determined")])
        elif n == "heart":
            ex = face(t, "surprised", [(Lw(5, 7), 90, "excited")])
        else:
            ex = face(t, "excited", [(Lw(5, 12), 90, "laugh")])
        ear, ch = hero_listen(m, t, ex, waves_on=wv)
        gh = head_at(girl, GIRL, GYAW)
        girl_sit(m, t, face(t, "neutral", [(Lw(5, 8), 90, "smile")]))
        if n != "tube2":
            heart(m, ch + rot(GYAW) @ V(0.0, 0.05, 0.12), t, 0.55)
        return
    if n in ("ruko", "better"):
        yaw = 0.3
        R = rot(yaw)
        a = HERO + R @ V(0.25, 2.05, 0.7)
        b = a + R @ V(0.65, 0.35, 0.05)
        paper_tube(m, a, b)
        P(m, t, hero, HERO, yaw=yaw, turn=turn(t, L(10), L(10) + 0.4, -0.4, 0.1), nod=0.06 * sin(5 * t),
          hands=[lerp(a, b, 0.25) + V(0, -0.1, 0), lerp(a, b, 0.75) + V(0, -0.1, 0)],
          expression=face(t, "surprised", [(Lw(10, 1), Lw(10, 4), "confused"), (Lw(10, 4), 90, "thinking")]), id="hero")
        if n == "better":   # ear vs tube: a faint grey ring at the ear, bright red rings in the tube
            waves(m, b, a, t, "#ff4d4d", r=0.16, speed=1.3, n=3)
        return
    if n in ("callback", "pehchaan"):
        yaw = 0.3
        R = rot(yaw)
        a = HERO + R @ V(0.3, 2.0, 0.7)
        b = a + R @ V(0.1, 0.75, 0.05)
        paper_tube(m, a, b)
        on = ease(Lw(14, 8), Lw(14, 10), t) if n == "pehchaan" else 0.0
        P(m, t, hero, HERO, yaw=yaw, nod=-0.05, hands=[lerp(a, b, 0.3), HERO + R @ V(-0.6, 1.4, 0.4)],
          expression=face(t, "happy", [(Lw(14, 5), Lw(14, 8), "laugh"), (Lw(14, 12), 90, "smile")]), id="hero")
        if on > 0.02:
            stetho(m, HERO + V(0, 0.9 * (1 - on), 0), yaw, hero.tall)
        girl_sit(m, t, face(t, "smile", [(Lw(14, 5), 90, "laugh")]))
        return


def stu_scene(m, t, n):
    if n == "wood":
        # he turns a foot-long wooden tube in his hands at the bench; shavings fall
        a = HSTU + V(-0.5, 1.75 + 0.05 * sin(3 * t), 0.55)
        b = a + V(1.0, 0.1, 0.1)
        k = ease(L(6), Lw(6, 5), t)
        if k < 0.5:
            paper_tube(m, a, b)
        else:
            wood_tube(m, a, b)
        for i in range(5):
            u = (t * 1.2 + i / 5) % 1
            blob(m, lerp(a, b, 0.2 * i + 0.1) + V(0, -0.6 * u, 0.1), (0.05, 0.02, 0.03), 81, "#d9a86a")
        P(m, t, hero, HSTU, yaw=0.0, nod=0.25, turn=0.1 * sin(2 * t), hands=[lerp(a, b, 0.2), lerp(a, b, 0.8)],
          expression=face(t, "thinking", [(Lw(6, 5), 90, "happy")]), id="hero")
        return
    if n == "queue":
        # patients in a line; he listens to the first with the wooden tube
        qp = [STU + V(1.4, 0, 1.0), STU + V(2.6, 0, 1.6), STU + V(3.8, 0, 2.2)]
        hp = STU + V(-0.2, 0, 1.4)
        y = yaw_to(hp, qp[0]) - 0.5
        hh = head_at(hero, hp, y, 0.3)
        c0 = head_at(st1, qp[0], -0.9) + rot(-0.9) @ V(0, -1.05, 0.5)
        d = unit(V(float(c0[0] - hh[0]), 0, float(c0[2] - hh[2])))
        ear = hh + d * 0.6
        wood_tube(m, c0, ear)
        P(m, t, hero, hp, yaw=y, lean=0.3, hands=[lerp(ear, c0, 0.3), lerp(ear, c0, 0.7)], expression="content", id="hero")
        for i, (c, ex) in enumerate(((st1, "neutral"), (fat, "tired"), (girl, "smile"))):
            P(m, t, c, qp[i], yaw=-0.9 + 0.2 * i, bob=0.03 * sin(5 * t + i), expression=ex, id=c.name)
        if t > Lw(6, 8):
            heart(m, c0 + V(0, 0.05, 0.1), t, 0.4)
        return
    if n == "book":
        # writing in the big book; the book stands up showing "1819"
        k = ease(Lw(6, 10), Lw(6, 12), t)
        m.box(BOOK + V(-0.3, 0.42 * k, 0), V(0.9, 0.85 * k + 0.02, 0.1), 50)
        pen = BOOK + V(-0.9 + 0.25 * sin(9 * t), 0.15, 0.4)
        tube(m, [pen, pen + V(0.1, 0.45, -0.05)], 0.02, 81, "#fdfcf6")
        blob(m, pen + V(0.12, 0.5, -0.06), (0.03, 0.14, 0.05), 81, "#fdfcf6", edge=0.006)    # quill feather
        sbox(m, BOOK + V(-0.9, 0.02, 0.35), (0.35, 0.03, 0.25), "#f3ead2", edge=0.01)
        P(m, t, hero, HSTU, yaw=0.15, nod=0.3, hands=[pen, HSTU + V(-0.2, 1.4, 0.5)],
          expression=face(t, "determined", [(Lw(6, 11), 90, "happy")]), id="hero")
        wood_tube(m, DESK + V(-0.9, 1.4, 0.1), DESK + V(-0.0, 1.38, 0.2))
        return
    if n in ("allreal", "tubeeyes", "agar", "stare"):
        tube_pos = DESK + V(0.7, 1.33, 0.3)
        if n == "tubeeyes":
            hop = 0.18 * abs(sin(7 * (t - Lw(7, 4)))) * (t < Lw(7, 7) + 0.6)
            paper_tube(m, tube_pos + V(0, hop, 0), tube_pos + V(0, 0.9 + hop, 0))
            eyes(m, tube_pos + V(0, 0.62 + hop, 0.12), rot(0.1), 1.0, look=sin(3 * t))
            return
        if n == "allreal":
            paper_tube(m, tube_pos, tube_pos + V(0, 0.9, 0))
            P(m, t, hero, HSTU, yaw=0.2, nod=0.05 * sin(4 * t), hands=[HSTU + V(-0.7, 1.9, 0.5), HSTU + V(0.7, 1.9, 0.5)],
              expression=face(t, "happy", [(Lw(7, 2), 90, "smirk")]), id="hero")
        elif n == "agar":
            up_ = ease(Lw(7, 8), Lw(7, 8) + 0.35, t)
            P(m, t, hero, HSTU, yaw=0.3, turn=0.1 * sin(5 * t), lean=0.14 * up_, hands=[None, HSTU + V(0.7, 1.5 + 0.5 * up_, 0.6)],
              expression=face(t, "smirk", [(Lw(7, 10), 90, "sly")]), id="hero")
        else:
            end = FL_END + 0.05
            shake = 0.26 * sin(13 * t) * ease(Lw(7, 13), Lw(7, 14), t) * (1 - ease(end - 0.2, end, t))
            P(m, t, hero, HSTU, yaw=0.3, turn=shake, lean=0.05 * (1 - ease(end, end + 0.3, t)),
              expression=face(t, "sly", [(end, 90, "neutral"), (end + 0.42, 90, "blink"), (end + 0.52, 90, "neutral")]), id="hero")
            k = ease(end + 0.05, end + 0.45, t)
            if k > 0.01:   # the paper tube with eyes slides in beside him and stares too
                tp = DESK + V(1.9 - 0.9 * k, 1.33, 0.55)
                paper_tube(m, tp, tp + V(0, 0.9, 0))
                bl = end + 0.62 < t < end + 0.72
                eyes(m, tp + V(0, 0.62, 0.12), rot(0.1), 1.0, look=-1 + k, blink=bl)
        return
    if n == "dust":
        k = ease(L(8), Lw(8, 3) + 0.3, t)
        m.box(BOOK + V(-0.3, 0.06, 0), V(0.9, 0.12, 0.7), 44)            # book lying flat (cover down)
        m.box(BOOK + V(-0.3, 0.45, -0.3), V(0.9, 0.7, 0.08), 50)          # "1819" stands behind it
        sbox(m, BOOK + V(-0.3, 0.14, 0), (0.46, 0.02 + 0.03 * k, 0.36), "#b9b4aa", edge=0.004)    # dust layer
        rng = np.random.default_rng(3)
        for i in range(26):
            u = (t * 0.35 + rng.uniform()) % 1
            blob(m, BOOK + V(rng.uniform(-1.2, 0.8), 1.6 - 1.5 * u, rng.uniform(-0.4, 0.5)), (0.025, 0.025, 0.025), 81, "#d8d2c4")
        if t > Lw(8, 3):    # puff
            age = t - Lw(8, 3)
            for i in range(6):
                a = 2 * pi * i / 6
                blob(m, BOOK + V(-0.3 + 0.5 * age * cos(a), 0.25 + 0.4 * age, 0.4 * age * sin(a)), (0.15 + 0.2 * age,) * 3, 81, "#cfc9bc")
        tube(m, [BOOK + V(0.3, 0.9, -0.3), BOOK + V(0.6, 0.15, -0.1)], 0.006, 81, "#e8e8e8")    # cobweb thread
        return


def sch_scene(m, t, n):
    if n == "compare":
        return compare(m, t)
    # the long school bench (a desk)
    m.box(SCH + V(0, 1.2, -1.0), V(3.0, 0.1, 1.0), 44)
    for x in (-1.3, 1.3):
        m.box(SCH + V(x, 0.6, -1.0), V(0.12, 1.2, 0.8), 44)
    tapk = abs(sin(14 * t)) if (n == "tap" and t > Lw(11, 3)) or n == "earkid" else 0.0
    # kid 1 with the ear on the bench end
    k1y = 0.5
    k1h = BENCH0 + V(0.25, 0.65, 0)
    P(m, t, kid1, K1, yaw=k1y, lean=0.55, bank=-0.5, hands=[BENCH0 + V(0.5, 0.05, 0.25), BENCH0 + V(0.2, 0.05, 0.45)],
      expression=face(t, "content", [(Lw(11, 5), Lw(11, 9), "surprised"), (Lw(11, 7) + 0.2, 90, "excited")]) if n != "school"
      else face(t, "neutral", [(Lw(10, 10), 90, "content")]), id="kid1")
    hand2 = BENCH1 + V(-0.4, 0.1 + 0.25 * tapk, 0.2)
    P(m, t, kid2, K2, yaw=-0.6, nod=0.15, hands=[hand2, K2 + V(0.5, 1.3, 0.4)],
      expression=face(t, "smile", [(Lw(11, 4), 90, "laugh")]) if n != "school" else "smile", id="kid2")
    if n == "tap" and tapk > 0.7:
        for i in range(5):
            a_ = 2 * pi * i / 5
            blob(m, hand2 + V(0.25 * cos(a_), -0.05, 0.25 * sin(a_)), (0.05, 0.05, 0.05), 81, "#ffd23a")
    if n in ("tap", "earkid") and t > Lw(11, 3):
        # sound rings travel along the bench to the ear
        a, b = BENCH1 + V(-0.4, 0.06, 0.2), BENCH0 + V(0.25, 0.06, 0.2)
        waves(m, a, b, t, "#ff8a1c", r=0.2, speed=1.1, n=5, rad=0.028)

def compare(m, t):
    if True:
        # left: rings in open air spread out and fade; right: rings inside a tube stay strong
        c = SCH + V(-1.4, 2.2, 0.4)
        for i in range(4):
            u = (t * 0.9 + i / 4) % 1
            ring(m, c, V(0, 0, 1), 0.15 + 0.6 * u, "#9aa0aa" if u > 0.4 else "#ff8a1c", 0.03 * (1 - u) + 0.005)
        heart(m, c, t, 0.5)
        a = SCH + V(-0.1, 2.2, 0.4)
        bb = SCH + V(1.55, 2.2, 0.4)
        paper_tube(m, a, bb, r=0.22)
        heart(m, a + V(-0.25, 0, 0), t, 0.5)
        waves(m, a, bb, t, "#ff4d4d", r=0.25, speed=1.2, n=4, rad=0.035)
        blob(m, bb + V(0.35, 0, 0), (0.12, 0.2, 0.1), 81, "#f2b28a", edge=0.012)   # an ear at the end
        blob(m, bb + V(0.36, 0, 0.06), (0.06, 0.11, 0.05), 81, "#d98a6a")


def cln_scene(m, t, n):
    if n == "rubber":
        c = MD + V(0, 1.7, 0.4)
        k = ease(Lw(12, 2) - 0.1, Lw(12, 2) + 0.25, t)
        sbox(m, MD + V(0, 1.0, 0.3), (1.0, 0.06, 0.6), "#e9eef4", edge=0.012)      # small table
        if k < 0.5:
            wood_tube(m, c + V(-0.5, -0.5, 0), c + V(0.5, -0.45, 0))
        else:
            stetho_free(m, c + V(0, 0.15 * sin(3 * t), 0), rot(0.1) @ roll(0.08 * sin(2 * t)), 0.9)
            for i in range(6):   # pop sparkle
                a = 2 * pi * i / 6
                age = t - Lw(12, 2)
                if age < 0.5:
                    blob(m, c + V(1.0 * age * cos(a), 1.0 * age * sin(a), 0.2), (0.05, 0.05, 0.05), 81, "#ffd23a")
        return
    if n == "today":
        P(m, t, mdoc, MD, yaw=0.1, nod=0.05 * sin(3 * t), hands=[MD + V(-0.5, 1.75, 0.6), MD + V(0.15, 1.2, 0.75)],
          expression=face(t, "smile", [(Lw(13, 2), 90, "happy")]), id="mdoc")
        stetho(m, MD, 0.1, mdoc.tall)
        return
    if n == "doctors":
        for i, (c, ex, dx) in enumerate(((doc2, "happy", -1.35), (mdoc, "smile", 0.0), (doc3, "content", 1.35))):
            p = MD + V(dx, 0, -0.5 * abs(dx) / 1.35)
            yw = -0.25 * dx / 1.9
            P(m, t, c, p, yaw=yw, bob=0.04 * abs(sin(5 * t + i)), expression=face(t, ex, [(Lw(13, 8), 90, "happy" if ex != "happy" else "laugh")]), id=c.name)
            stetho(m, p, yw, c.tall, c.fat)
        return


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "ward")
    {"ward": ward_scene, "stu": stu_scene, "sch": sch_scene, "cln": cln_scene}[z](m, t, n)


CUES = [
    (0.1, "pass"), (Lw(0, 6), "click"), (Lw(0, 13), "thump"), (L(1), "pass"), (Lw(1, 6), "thump"), (Lw(1, 13), "pass"),
    (Lw(2, 8), "thump"), (Lw(3, 2), "click"), (Lw(3, 8), "pass"), (Lw(4, 6), "thump"), (Lw(4, 9), "chime"),
    (Lw(5, 3), "click"), (Lw(5, 7), "thump"), (Lw(5, 7) + 0.45, "thump"), (Lw(5, 12), "chime"),
    (Lw(6, 5), "click"), (Lw(6, 8), "pass"), (Lw(6, 11), "click"), (Lw(7, 6), "click"), (Lw(7, 13), "pass"), (FL_END + 0.1, "click"),
    (Lw(8, 3), "pass"), (Lw(8, 8), "thump"), (Lw(9, 6), "thump"), (Lw(9, 9), "crack"), (L(10), "chime"),
    (Lw(10, 6), "pass"), (Lw(11, 4), "click"), (Lw(11, 4) + 0.2, "click"), (Lw(11, 7), "chime"), (Lw(11, 11), "pass"),
    (Lw(12, 2), "chime"), (Lw(13, 2), "pass"), (Lw(13, 8), "chime"), (Lw(14, 1), "pass"), (Lw(14, 12), "chime"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=("SCHOOL", "1819", "200 YEARS"))

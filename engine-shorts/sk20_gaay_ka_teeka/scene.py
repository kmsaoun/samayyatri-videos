"""Sachchi Kahaani #20: Gaay Ka Teeka (the first vaccine, cowpox 1796). NoCodeHack animation engine + our bean cast."""

import json
from math import pi, sin, cos
from pathlib import Path

import numpy as np

from engine.animation import gesture, turn, walk
from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube
from engine.core import V, ease, lerp, rot, roll, tilt, up, sat, unit
from engine.effects import slab, chunks
from engine.environments import bank, house, lantern, pine, terrain
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words_full.json").read_text(encoding="utf-8"))
LINES = json.loads((HERE / "lines.json").read_text())
END = LINES[-1][1] + 1.0


def Lw(line, k):
    return [w for w in WORDS if w["line"] == line][k]["s"]


def L(i):
    return LINES[i][0]


VIL = V(0, 0, 0)
TOWN = V(60, 0, 0)
HALL = V(60, 0, 45)
LAB = V(-60, 0, 0)
CLINIC = V(-60, 0, 45)

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#2f6fb5", hair="sidepart", haircol="#3a2a20", tie="#f0b429", collar="#ffffff", buttons="")
boy = B("Boy", "#f2c21c", hair="spiky", haircol="#6b4220", tall=0.8, fat=0.92, buttons="", collar="")
maid = B("Maid", "#e23a6a", hair="braid", haircol="#1f1716", apron="#fff3dc", earrings=True, buttons="")
friend = B("Friend", "#ee8a1f", hat="flat", hatcol="#6b4a34", mustache="walrus", beardcol="#5a3a28", fat=1.15, braces="#5a3418")
rival = B("Rival", "#2a2f4c", hat="top", hatcol="#221d2b", hatband="#b3222f", mustache="handlebar", beardcol="#4a3a36",
          chain=True, fat=1.22)
bigwig = B("Bigwig", "#6b3f22", hat="bowler", hatcol="#2b2630", hatband="#c9a227", beard="full", beardcol="#c8c2bd",
           glasses=True, fat=1.1, buttons="#c9a227")
guard = B("Guard", "#3fa34d", hat="peaked", hatcol="#eef0f4", star=True, belt="#33221f", fat=1.08)
nurse = B("Nurse", "#35a7d8", hair="bun", haircol="#1f1716", bindi=True, tag=True, earrings=True, buttons="#ffffff")
kid2 = B("Kid2", "#7d3fb5", hair="curly", haircol="#2a1d16", tall=0.8, fat=0.95, buttons="")
crowd = [B("C1", "#d8342c", hat="peaked", hatcol="#2b4aa6", stubble=True),
         B("C2", "#f4f6f8", hair="balding", haircol="#a9a3a3", apron="#3b74c4", mustache="walrus", beardcol="#b9b3b0"),
         B("C3", "#c4ea1f", hair="long", haircol="#c98a2b", earrings=True),
         B("C4", "#8a4a24", hat="trapper", hatcol="#5a3a28", hatband="#fff3dc", fat=1.2),
         B("C5", "#ff9ec4", hair="topknot", haircol="#3a2a20", tall=0.9),
         B("C6", "#1f8f8a", hat="turban", hatcol="#f0982a", hair="none", beard="full", beardcol="#2e2320")]
CAST = (hero, boy, maid, friend, rival, bigwig, guard, nurse, kid2, *crowd)

C_COW, C_PATCH, C_PINK, C_HORN = "#f7f4ec", "#2b2630", "#f2a5a8", "#efe0bd"
C_POX = "#c8282e"


# ---------------------------------------------------------------- props

def cow(m, o, yaw=0.0, moo=0.0, chew=0.0, s=1.0):
    """A friendly cow; its head points along +X before yaw. moo 0-1 lifts the head and opens the mouth."""
    R = rot(yaw)
    P = lambda x, y, z: o + R @ V(x * s, y * s, z * s)
    E = 0.018
    blob(m, P(0, 1.05, 0), (0.95 * s, 0.52 * s, 0.5 * s), 81, C_COW, R, E)
    for (x, y, z, a, b, c) in ((-0.35, 1.25, 0.38, .32, .26, .16), (0.3, 0.95, 0.42, .26, .22, .12), (-0.1, 1.38, -0.36, .3, .2, .16),
                               (0.5, 1.3, -0.3, .2, .18, .14)):
        blob(m, P(x, y, z), (a * s, b * s, c * s), 81, C_PATCH, R)
    for x in (-0.62, 0.62):
        for z in (-0.28, 0.28):
            tube(m, [P(x, 0.75, z), P(x, 0.0, z)], 0.1 * s, 81, C_COW, E)
            blob(m, P(x, 0.05, z), (0.12 * s, 0.07 * s, 0.12 * s), 81, C_PATCH, R)
    blob(m, P(-0.2, 0.55, 0), (0.22 * s, 0.12 * s, 0.2 * s), 81, C_PINK, R)
    sw = 0.25 * sin(3.1 * o[0] + 2.0 * moo)
    tube(m, [P(-0.92, 1.3, 0), P(-1.05, 0.95, 0.1 * sw), P(-1.08, 0.6, 0.25 * sw)], 0.035 * s, 81, C_COW, E)
    blob(m, P(-1.08, 0.55, 0.25 * sw), (0.07 * s, 0.11 * s, 0.07 * s), 81, C_PATCH, R)
    lift = 0.32 * moo
    hp = (1.12, 1.42 + lift * 0.6, 0)
    HR = R @ roll(0.45 * moo - 0.15)
    hc = P(*hp)
    blob(m, hc, (0.36 * s, 0.32 * s, 0.3 * s), 81, C_COW, HR, E)
    blob(m, hc + HR @ V(0.08, 0.12, 0.18) * s, (0.13 * s, 0.12 * s, 0.1 * s), 81, C_PATCH, HR)
    mz = hc + HR @ V(0.32, -0.12, 0) * s
    blob(m, mz, (0.18 * s, 0.17 * s, 0.25 * s), 81, C_PINK, HR, E)
    for d in (-1, 1):
        blob(m, mz + HR @ V(0.16, 0.03, 0.1 * d) * s, (0.025 * s, 0.035 * s, 0.03 * s), 81, "#7a3b42", HR)
        blob(m, hc + HR @ V(0.2, 0.12, 0.2 * d) * s, (0.06 * s,) * 3, 81, "#ffffff", HR)
        blob(m, hc + HR @ V(0.25, 0.12, 0.215 * d) * s, (0.035 * s,) * 3, 81, "#1a1418", HR)
        tube(m, [hc + HR @ V(-0.02, 0.24, 0.18 * d) * s, hc + HR @ V(0.0, 0.4, 0.3 * d) * s, hc + HR @ V(0.08, 0.45, 0.33 * d) * s],
             0.035 * s, 81, C_HORN, E)
        blob(m, hc + HR @ V(-0.1, 0.12, 0.34 * d) * s, (0.08 * s, 0.05 * s, 0.14 * s), 81, C_COW, HR @ roll(0.3 * d), E)
    if moo > 0.15:
        blob(m, mz + HR @ V(0.1, -0.16, 0) * s, (0.1 * s, 0.06 * moo * s, 0.12 * s), 81, "#5a1f2a", HR)


def stool(m, o, h=0.55):
    m.box(o + up * h, V(0.7, 0.08, 0.5), 44)
    for x in (-0.28, 0.28):
        for z in (-0.18, 0.18):
            m.rod(o + V(x, 0, z), o + V(x, h, z), 0.035, 44)


def bucket(m, o):
    m.shape(o, [0.2, 0.22, 0.25, 0.25], [0, 0.05, 0.4, 0.42], 44, n=20)
    m.ball(o + up * 0.4, (0.22, 0.01, 0.22), 31, n=16, m=6)


def lancet(m, hand, d=V(-1, -0.4, 0)):
    d = unit(d)
    m.rod(hand, hand + d * 0.35, 0.035, 31)
    m.rod(hand + d * 0.35, hand + d * 0.55, 0.018, 48)


def jar(m, o, red=True, s=1.0):
    m.shape(o, [0.16 * s, 0.18 * s, 0.18 * s, 0.11 * s, 0.11 * s], [0, 0.05 * s, 0.32 * s, 0.38 * s, 0.44 * s], 49, n=20)
    m.box(o + up * 0.46 * s, V(0.24 * s, 0.05 * s, 0.24 * s), 44)
    rng = np.random.default_rng(4)
    for i in range(7):
        a, b = rng.uniform(-0.09, 0.09, 2) * s
        blob(m, o + V(a, (0.08 + 0.03 * i) * s, b), (0.035 * s,) * 3, 81, C_POX if red else "#c9b6e8")


def spots(m, head, H, n=7, seed=0, col=C_POX):
    if head is None:
        return
    rng = np.random.default_rng(seed)
    for i in range(n):
        a, b = rng.uniform(-1.0, 1.0), rng.uniform(-0.55, 0.35)
        d = V(sin(a) * cos(b), sin(b), cos(a) * cos(b))
        blob(m, head + H @ (d * 0.615), (0.045, 0.045, 0.02), 81, col, H @ np.array(
            [[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]]))


def horns(m, head, H, k=1.0):
    if head is None or k <= 0.01:
        return
    for d in (-1, 1):
        a = head + H @ V(0.42 * d, 0.5, 0.12)
        b = a + H @ V(0.26 * d, 0.3, 0.04) * k
        c = b + H @ V(0.16 * d, 0.2, 0.0) * k
        tube(m, [a, b, c], 0.085 * (0.6 + 0.4 * k), 81, C_HORN, 0.02)


def germ(m, o, s=1.0, col="#d8342c", mood="angry", spin=0.0, wob=0.0):
    R = rot(spin) @ roll(0.3 * sin(spin * 0.7))
    blob(m, o, (0.5 * s * (1 + 0.05 * wob), 0.5 * s, 0.5 * s), 81, col, R, 0.02)
    ga = pi * (3 - 5 ** 0.5)
    for i in range(16):
        y = 1 - 2 * (i + 0.5) / 16
        r = (1 - y * y) ** 0.5
        d = R @ V(cos(ga * i) * r, y, sin(ga * i) * r)
        blob(m, o + d * 0.52 * s, (0.1 * s, 0.1 * s, 0.1 * s), 81, col, edge=0.015)
    for d in (-1, 1):
        e = o + V(0.17 * d * s, 0.1 * s, 0.44 * s)
        blob(m, e, (0.11 * s, 0.13 * s, 0.06 * s), 81, "#ffffff")
        blob(m, e + V(0.02 * d * s, -0.02 * s, 0.05 * s), (0.055 * s,) * 3, 81, "#1a1418")
        if mood == "angry":
            m.box(e + V(0, 0.16 * s, 0.03 * s), V(0.22 * s, 0.05 * s, 0.04 * s), 84, R=roll(-0.45 * d))
        else:
            m.box(e + V(0, 0.17 * s, 0.03 * s), V(0.18 * s, 0.035 * s, 0.04 * s), 84, R=roll(0.25 * d))
    if mood == "angry":
        m.box(o + V(0, -0.17 * s, 0.47 * s), V(0.26 * s, 0.06 * s, 0.04 * s), 84)
    else:
        blob(m, o + V(0, -0.17 * s, 0.46 * s), (0.08 * s, 0.05 * s, 0.03 * s), 81, "#5a1f2a")


def bat(m, hand, ang):
    d = V(sin(ang), -cos(ang), 0.15)
    d = unit(d)
    m.rod(hand, hand + d * 0.35, 0.04, 44)
    q = hand + d * 0.35
    m.box(q + d * 0.45, V(0.16, 0.9, 0.06), 44, R=roll(ang))


def paper(m, p, a=0.0):
    m.box(p, V(0.42, 0.015, 0.56), 31, R=rot(a) @ tilt(0.4 * sin(a)))


# ---------------------------------------------------------------- worlds

def village(m):
    rng = np.random.default_rng(3)
    for i, (x, z, w, h) in enumerate([(-8, -10, 7, 6), (2, -11, 6, 5.5), (10, -9, 7, 6.5), (-15, -3, 6, 6), (15, 2, 6, 5.5)]):
        house(m, VIL + V(x, 0, z), w=w, h=h, c=0.15 * i + 0.1)
    for i in range(26):
        x, z = rng.uniform(-28, 28), rng.uniform(-26, -14)
        pine(m, VIL + V(x, 0, z), rng.uniform(5, 10), i)
    for i, (x, z, h) in enumerate([(-6.5, -4, 5), (6.5, -5, 6), (-9, 3, 5)]):
        pine(m, VIL + V(x, 0, z), h, i)
        bank(m, VIL + V(x, 0.05, z), (1.4, 0.5, 1.2))
    # wooden fence behind the yard
    for x in np.arange(-5.5, 5.6, 1.1):
        m.rod(VIL + V(x, 0, -3.2), VIL + V(x, 1.15, -3.2), 0.05, 44)
    for y in (0.45, 0.95):
        m.rod(VIL + V(-5.5, y, -3.2), VIL + V(5.5, y, -3.2), 0.035, 44)
    # hay
    for (x, z) in ((-4.6, -2.4), (-3.9, -2.7)):
        m.ball(VIL + V(x, 0.35, z), (0.6, 0.4, 0.5), 30, n=16, m=10)
    stool(m, VIL + V(-4.0, 0, -0.1), 0.38)
    lantern(m, VIL + V(3.4, 0, -2.4))


def town(m):
    house(m, TOWN + V(-10, 0, -8), w=7, h=6, c=0.6)
    house(m, TOWN + V(10, 0, -8.5), w=7, h=6.5, c=0.3)
    house(m, TOWN + V(-11, 0, 8), w=7, h=6, c=0.8)
    house(m, TOWN + V(11, 0, 8), w=6, h=5.5, c=0.45)
    # the rival's clinic: masonry with the DOCTOR sign
    m.box(TOWN + V(0, 3.0, -9), V(8, 6.0, 6), 38)
    m.box(TOWN + V(0, 6.3, -9), V(8.4, 0.6, 6.4), 44)
    m.box(TOWN + V(0, 4.7, -5.9), V(5.6, 1.3, 0.25), 50)
    m.box(TOWN + V(0, 1.5, -5.95), V(1.8, 3.0, 0.2), 35)
    for x in (-2.6, 2.6):
        m.box(TOWN + V(x, 2.4, -5.95), V(1.3, 1.3, 0.2), 46)
    lantern(m, TOWN + V(-4, 0, -2))
    lantern(m, TOWN + V(4.5, 0, -2))
    # the board for the big number
    S = TOWN + V(0, 0, -30)
    m.box(S + V(0, 4.7, -2.0), V(5.2, 1.6, 0.25), 51)
    for x in (-2.4, 2.4):
        m.rod(S + V(x, 0, -2.05), S + V(x, 3.9, -2.05), 0.09, 44)
    house(m, S + V(-9, 0, -6), w=6, h=5.5, c=0.2)
    house(m, S + V(9, 0, -6), w=6, h=6, c=0.7)


def hall(m):
    m.box(HALL + V(0, 4, -4), V(14, 8, 0.4), 38)
    m.box(HALL + V(0, 0.01, 0), V(14, 0.02, 10), 44)
    for x in (-6.0, -3.6, 3.6, 6.0):
        m.shape(HALL + V(x, 0, -3.4), [0.4, 0.34, 0.34, 0.45], [0, 0.3, 6.2, 6.5], 25, n=24)
    m.box(HALL + V(0, 0.55, -1.2), V(4.2, 1.1, 1.2), 44)
    m.box(HALL + V(0, 1.12, -1.2), V(4.4, 0.06, 1.35), 32)
    for x in (-1.2, 1.4):
        m.box(HALL + V(x, 1.2, -1.3), V(0.5, 0.1, 0.6), 31)
    lantern(m, HALL + V(-3.2, 0, -1.8))
    lantern(m, HALL + V(3.2, 0, -1.8))


def lab(m):
    m.box(LAB + V(0, 4, -3), V(16, 9, 0.3), 13)
    m.box(LAB + V(0, 0.01, 0), V(16, 0.02, 12), 13)
    # the VACCA = COW sign (box 37 reads along Z, turned to face the camera)
    m.box(LAB + V(4.2, 3.5, -2.5), V(0.2, 1.1, 3.6), 37, R=rot(pi / 2))
    # cricket pitch strip
    m.box(LAB + V(-3.0, 0.02, 0.2), V(1.6, 0.02, 7.0), 30)
    for x in (-3.25, -3.0, -2.75):
        m.rod(LAB + V(x, 0, -2.6), LAB + V(x, 0.9, -2.6), 0.03, 44)


def clinic(m):
    m.box(CLINIC + V(0, 4, -3), V(12, 8, 0.3), 13)
    m.box(CLINIC + V(0, 0.01, 0), V(12, 0.02, 10), 47)
    m.box(CLINIC + V(-2.0, 3.0, -2.8), V(1.6, 2.0, 0.08), 36)
    m.box(CLINIC + V(1.8, 2.6, -2.8), V(1.2, 1.2, 0.08), 34)
    stool(m, CLINIC + V(-0.6, 0, 0.0), 0.5)


def world(m):
    a = np.linspace(-110, 110, 89)
    terrain(m, a, a, lambda x, z: 0 * x)
    village(m)
    town(m)
    hall(m)
    lab(m)
    clinic(m)


# ---------------------------------------------------------------- cameras

def F(p, h, dist, yaw_deg, elev, fov):
    a = V(float(p[0]), float(p[1]) + h, float(p[2]))
    y = np.radians(yaw_deg)
    e = a + V(np.sin(y) * dist, elev, np.cos(y) * dist)
    return e, a, fov


def cam2(name, t0, t1, fr, light="dawn", punch=None, creep=0.16, sd=0.16, extra=None):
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


HERO_O = VIL + V(1.15, 0, 0.5)
BOY_O = VIL + V(-0.75, 0, 0.5)
ARM = VIL + V(0.15, 1.62, 0.85)
COW_O = VIL + V(-3.0, 0, -1.1)
MAID_O = VIL + V(-3.2, 0, 0.35)
FRIEND_O = VIL + V(2.3, 0, -0.6)
RIVAL_O = TOWN + V(0.0, 0, -3.6)
BIG_O = HALL + V(0, 0, -2.2)
GUARD_O = LAB + V(-3.0, 0, 1.8)
SICK = TOWN + V(0, 0, 9)
BOARD = TOWN + V(0, 0, -30)
OPEN = F(VIL + V(0.15, 0, 0.5), 1.85, 7.2, -4, 0.5, 42)


def build_shots():
    S = []
    add = lambda name, t0, fr, light="dawn", punch=None: S.append((name, t0, fr, light, punch))
    noon, dusk = "noon", "dusk"
    add("arm", 0.0, OPEN, punch=Lw(0, 7))
    add("cow", 1.6, F(COW_O + V(0.2, 0, 0.6), 1.5, 7.0, 15, 0.6, 44), punch=Lw(0, 9))
    add("docface", 3.0, F(HERO_O, 2.45, 5.6, -40, 0.2, 38), punch=Lw(0, 13))
    add("plague", L(1), F(SICK, 2.0, 11.5, 6, 1.6, 46), dusk, Lw(1, 2))
    add("cry", 6.0, F(SICK + V(-0.35, 0, 1.0), 2.3, 8.2, 0, 0.3, 40), dusk, Lw(1, 6))
    add("milk", L(2), F(COW_O + V(0.1, 0, -0.3), 1.9, 7.2, 8, 0.8, 44), punch=Lw(2, 2))
    add("maidhand", 9.2, F(MAID_O, 2.3, 5.4, 20, 0.2, 38), punch=Lw(2, 11))
    add("laugh", L(3), F(FRIEND_O + V(-0.3, 0, 0.2), 2.2, 6.4, 20, 0.4, 40), punch=Lw(3, 1))
    add("moo", 13.55, F(BOY_O, 2.0, 5.4, 15, 0.1, 38), punch=Lw(3, 9))
    add("clinic", L(4), F(RIVAL_O + V(0, 0, -1.0), 3.3, 13.5, 6, 1.2, 50), noon, Lw(4, 2))
    add("keeda", 17.1, F(RIVAL_O, 2.4, 5.6, -18, 0.2, 38), noon, Lw(4, 7))
    add("queue", 18.45, F(RIVAL_O + V(0, 0, 1.2), 2.2, 13.0, -8, 2.4, 46), noon, Lw(4, 11))
    add("six", L(5), F(VIL + V(0.15, 0, 0.5), 1.9, 7.0, 4, 0.5, 42), punch=Lw(5, 6))
    add("worry", 22.3, F(BOY_O, 2.05, 5.0, 30, 0.1, 38), punch=Lw(5, 8))
    add("jump", 23.45, F(VIL + V(0.15, 0, 0.5), 2.1, 8.2, -8, 0.8, 44), punch=Lw(5, 10))
    add("reject", L(6), F(BIG_O, 2.3, 7.0, 10, 0.4, 42), punch=Lw(6, 5))
    add("rumour", 26.7, F(TOWN + V(0, 0, 2.6), 2.3, 11.0, 4, 0.6, 44), noon, Lw(6, 13))
    add("hansi", L(7), F(HERO_O + V(-0.4, 0, 0.4), 1.7, 10.6, 3, -0.2, 44), punch=Lw(7, 5))
    add("gaaywali", Lw(7, 7) - 0.06, F(COW_O + V(0.95, 0, 0.2), 1.55, 6.8, 22, 0.3, 42), punch=Lw(7, 9))
    add("agar", Lw(7, 10) - 0.05, F(HERO_O, 2.2, 6.4, -6, 0.1, 40), punch=Lw(7, 13))
    add("stare", Lw(7, 15) - 0.04, F(HERO_O + V(-0.42, 0, 0), 2.5, 7.7, 0, 0.0, 40), punch=Lw(7, 18))
    add("spread", L(8), F(SICK + V(0.2, 0, 0.3), 2.0, 11.0, -6, 0.8, 46), dusk, Lw(8, 6))
    add("mohalla", 39.85, F(SICK, 2.6, 12.0, 12, 2.2, 48), dusk, Lw(8, 10))
    add("ruko", L(9), F(LAB + V(1.4, 0, 0.6), 1.7, 8.2, 0, 0.6, 50), noon, Lw(9, 2))
    add("kaise", 43.15, F(LAB + V(1.5, 0, 0.5), 2.2, 6.8, 0, 0.2, 40), noon, Lw(9, 8))
    add("pitch", L(10), F(LAB + V(-3.0, 0, 0.4), 1.6, 8.6, 80, 0.7, 54), noon, Lw(10, 3))
    add("twins", 46.05, F(LAB + V(0.55, 0, 0.4), 1.5, 6.6, 0, 0.7, 44), noon, Lw(10, 8))
    add("same", 47.7, F(LAB + V(0.55, 0, 0.4), 1.45, 5.4, 0, 0.5, 40), noon, Lw(10, 12))
    add("practice", L(11), F(GUARD_O + V(0, 0, -0.9), 1.8, 7.6, 75, 0.5, 46), noon, Lw(11, 4))
    add("smash", 50.9, F(GUARD_O + V(0, 0, -0.7), 1.9, 6.8, 100, 0.4, 44), noon, Lw(11, 14))
    add("vacca", L(12), F(LAB + V(2.8, 0, 0.2), 2.4, 9.0, 0, 0.4, 48), noon, Lw(12, 3))
    add("vaccine", 55.45, F(LAB + V(2.1, 0, 0.8), 2.3, 6.0, 10, 0.2, 40), noon, Lw(12, 12))
    add("board", L(13), F(BOARD + V(0, 0, -0.6), 3.1, 11.0, 0, 0.6, 46), dusk, Lw(13, 7))
    add("cheer", 61.45, F(BOARD + V(0, 0, 0.6), 2.2, 11.5, -8, 0.8, 46), noon, Lw(13, 18))
    add("teeka", L(14), F(CLINIC + V(-0.1, 0, 0.2), 1.95, 7.2, 8, 0.3, 42), noon, Lw(14, 3))
    add("back", 66.15, F(VIL + V(-0.5, 0, 0.0), 1.8, 11.5, -5, 1.2, 50), punch=None)
    shots = []
    he, ha, hf = OPEN
    h0 = (he - (ha - he) * 0.10, ha, hf * 1.12)
    h1 = (he + (ha - he) * 0.16 * 0.05, ha, hf)
    for i, (name, t0, fr, light, punch) in enumerate(S):
        t1 = S[i + 1][1] if i + 1 < len(S) else END
        extra = None
        if name == "back":
            extra = [(END - 1.7, *F(VIL + V(-0.3, 0, 0.0), 1.8, 10.0, -6, 1.0, 48)), (END - 0.45, *h0), (END + 0.24, *h1)]
        shots.append(cam2(name, t0, t1, fr, light, punch, extra=extra))
    return shots


SHOTS = build_shots()
ZONE = {}
for z, names in {"vil": "arm cow docface milk maidhand laugh moo six worry jump hansi matkarna back",
                 "town": "plague cry clinic keeda queue rumour spread mohalla board cheer",
                 "hall": "reject", "lab": "ruko kaise pitch twins same practice smash vacca vaccine",
                 "clinic": "teeka"}.items():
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


def P(m, t, spec, o, **k):
    """pose() that also remembers the head for spots/horns."""
    head, H = pose(m, t, spec, o, **k)
    return head, H


# ---------------------------------------------------------------- acting

def village_scene(m, t, n):
    # the cow is always there
    moo = 0.0
    for c in (Lw(0, 7), Lw(3, 9), Lw(14, 13)):
        moo = max(moo, gesture(t, c - 0.1, c + 0.9))
    cow(m, COW_O, yaw=0.15, moo=moo)
    bucket(m, COW_O + V(0.1, 0, 0.75))
    if n in ("arm", "cow", "docface", "back") or t >= L(14):
        # opening / ending picture: the doctor scratches the boy's arm, the boy is brave
        k = gesture(t, 0.4, 2.8) if t < 5 else (ease(END - 1.6, END - 0.6, t))
        hand = ARM + V(0.12 + 0.04 * sin(10 * t) * k, 0.02, 0)
        hh, HH = P(m, t, hero, HERO_O, yaw=-pi / 2 + 0.7, lean=0.1, nod=0.12,
                   hands=[hand, HERO_O + V(-0.3, 1.25, 0.55)],
                   expression=face(t, "sly" if t < 5 else "content", [(3.0, 4.4, "excited")]), id="hero")
        lancet(m, hand, V(-1, -0.3, 0.0))
        bh, BH = P(m, t, boy, BOY_O, yaw=pi / 2 - 0.7, turn=turn(t, 1.0, 1.5, 0, 0.3) if t < 5 else 0.25,
                   hands=[None, ARM + V(-0.05, -0.02, 0)],
                   expression=face(t, "worried", [(1.2, 2.4, "scared"), (2.4, 4.6, "content")]) if t < 5 else "happy",
                   id="boy")
        if n == "cow":
            P(m, t, maid, COW_O + V(-0.2, 0, -1.0), yaw=0.5, turn=0.2 * sin(t), hands=[None, COW_O + V(-0.2, 1.3, -0.45)],
              expression="happy", id="maid")
        return
    if n in ("milk", "maidhand"):
        if n == "milk":
            squeeze = 0.06 * abs(sin(8 * t))
            P(m, t, maid, COW_O + V(-0.1, 0, -0.85), yaw=0.1, lean=0.35, nod=0.2,
              hands=[COW_O + V(-0.3, 0.62 - squeeze, -0.25), COW_O + V(0.1, 0.62 + squeeze, -0.25)],
              expression="happy", id="maid")
            m.ball(COW_O + V(-0.1, 0.42, 0.75), (0.16, 0.02, 0.16), 31, n=12, m=6)
        else:
            show = ease(9.4, 9.9, t)
            hd = MAID_O + lerp(V(0.6, 1.2, 0.3), V(0.35, 2.05, 0.55), show)
            mh, MH = P(m, t, maid, MAID_O, yaw=0.25, nod=0.05 * sin(6 * t), hands=[None, hd],
                       expression=face(t, "smirk", [(10.5, 11.9, "laugh")]), id="maid")
            for i in range(3):
                blob(m, hd + V(-0.04 + 0.05 * i, 0.03 * (i % 2), 0.09), (0.05, 0.05, 0.02), 81, "#c25a7e")
        return
    if n in ("laugh", "moo"):
        if n == "laugh":
            laugh = 1.0
            P(m, t, friend, FRIEND_O, yaw=-0.25, nod=0.16 * sin(15 * t) * laugh, lean=-0.14,
              turn=turn(t, 12.6, 12.9, -0.5, 0.0),
              hands=[FRIEND_O + V(-0.55, 1.2, 0.35), FRIEND_O + V(0.7, 1.6 + 0.1 * sin(14 * t), 0.4)],
              talk=talk_shape(WORDS, t, line=3), expression=face(t, "laugh", [(12.7, 13.5, "smirk")]), id="friend")
            P(m, t, hero, HERO_O + V(-0.6, 0, -0.4), yaw=0.4, expression="confused", id="hero")
        else:
            k = ease(Lw(3, 9) - 0.05, Lw(3, 9) + 0.3, t)
            bh, BH = P(m, t, boy, BOY_O, yaw=0.25, nod=-0.1 * k, turn=0.12 * sin(3 * t),
                       expression="shock" if k > 0.5 else "confused", id="boy")
            horns(m, bh, BH, k)
            P(m, t, friend, BOY_O + V(1.6, 0, -0.6), yaw=-0.6, nod=0.16 * sin(15 * t), lean=-0.12,
              talk=talk_shape(WORDS, t, line=3), expression="laugh", id="friend")
        return
    if n in ("six", "worry", "jump"):
        hold = BOY_O + V(0.6, 1.3, 0.25)
        if n == "six":
            reach = ease(L(5) + 0.4, Lw(5, 7), t)
            jp = lerp(HERO_O + V(0.1, 1.4, 0.4), ARM + V(0.12, 0.05, 0), reach)
            P(m, t, hero, HERO_O, yaw=-pi / 2 + 0.7, lean=0.15 * reach, hands=[jp, None],
              expression=face(t, "determined", [(Lw(5, 6), 30, "worried")]), id="hero")
            jar(m, jp + V(0.05, -0.25, 0.08), True, 0.8)
            P(m, t, boy, BOY_O, yaw=pi / 2 - 0.7, hands=[None, ARM], expression="worried", id="boy")
        elif n == "worry":
            bh, BH = P(m, t, boy, BOY_O, yaw=0.5, nod=0.05 * sin(20 * t), hands=[None, ARM],
                       expression=face(t, "scared", [(Lw(5, 9), 40, "worried")]), id="boy")
            P(m, t, hero, HERO_O, yaw=-pi / 2 + 0.2, expression="worried", id="hero")
        else:
            j = max(0.0, sin(pi * ((t - Lw(5, 10)) * 2.2))) if t > Lw(5, 10) else 0.0
            bh, BH = P(m, t, boy, BOY_O + up * 0.35 * j, yaw=0.3, hands=[BOY_O + V(-0.55, 2.2 + 0.3 * j, 0.3), BOY_O + V(0.55, 2.2 + 0.3 * j, 0.3)]
                       if t > Lw(5, 10) else None, expression=face(t, "surprised", [(Lw(5, 10), 40, "laugh")]), id="boy")
            P(m, t, hero, HERO_O + V(0.2, 0, 0), yaw=-0.5, nod=0.12 * sin(12 * t) * (t > Lw(5, 11)),
              hands=[None, HERO_O + V(0.8, 2.3, 0.4)] if t > Lw(5, 11) else None,
              expression=face(t, "surprised", [(Lw(5, 11), 40, "excited")]), id="hero")
            P(m, t, maid, MAID_O + V(0.6, 0, 0.2), yaw=0.7, expression=face(t, "surprised", [(Lw(5, 11) + 0.2, 40, "happy")]), id="maid")
        return
    if n in ("hansi", "gaaywali", "agar", "stare"):
        if n == "hansi":
            # the crowd laughs at him in the back; he stands calm, the top third stays clear sky
            P(m, t, hero, HERO_O + V(-0.4, 0, 0.6), yaw=0.1, nod=0.04 * sin(4 * t), expression="smirk", id="hero")
            for i, c in enumerate(crowd[:4]):
                p = HERO_O + V(-2.2 + 1.15 * i, 0, -2.6 - 0.4 * (i % 2))
                P(m, t, c, p, yaw=0.3 * (1.5 - i) * 0.5, nod=0.15 * sin(14 * t + i), lean=-0.12,
                  expression="laugh", id=c.name)
        elif n == "agar":
            # "if you don't like such stories...": leans in to the viewer, palm up
            up_ = ease(Lw(7, 10), Lw(7, 10) + 0.35, t)
            P(m, t, hero, HERO_O, yaw=0.12, turn=0.10 * sin(5 * t), nod=0.05 * sin(7 * t), lean=0.10 * up_,
              hands=[None, lerp(HERO_O + V(0.7, 1.2, 0.3), HERO_O + V(0.95, 1.95, 0.55), up_)],
              expression=face(t, "smirk", [(Lw(7, 13), 90, "sly")]), id="hero")
        elif n == "stare":
            # "...then definitely don't follow": shakes his head, then a silent stare; the cow slides in and stares too
            end = Lw(7, 19) + 0.55
            shake = 0.26 * sin(13 * t) * ease(Lw(7, 16), Lw(7, 17), t) * (1 - ease(end - 0.2, end, t))
            stop = ease(Lw(7, 15), Lw(7, 15) + 0.25, t) * (1 - ease(end - 0.05, end + 0.2, t))
            P(m, t, hero, HERO_O, yaw=0.0, turn=shake, lean=0.05 * (1 - ease(end, end + 0.3, t)),
              hands=[None, lerp(HERO_O + V(0.7, 1.2, 0.3), HERO_O + V(0.62, 2.05, 0.75), stop)],
              expression=face(t, "sly", [(end, 90, "neutral"), (end + 0.52, 90, "blink"), (end + 0.62, 90, "neutral")]), id="hero")
            k = ease(end + 0.05, end + 0.4, t)
            if k > 0.01:
                cow(m, HERO_O + V(-3.9 + 1.55 * k, 0, -0.75), yaw=-0.45, moo=0.0, s=1.25)
        return


def town_scene(m, t, n):
    if n in ("plague", "cry", "spread", "mohalla"):
        sick = [(crowd[0], V(-1.5, 0, -0.8), 0.4), (crowd[2], V(-0.5, 0, 0.5), -0.1), (crowd[3], V(0.6, 0, -0.6), -0.3),
                (crowd[5], V(1.6, 0, 0.4), -0.5)]
        mood_ = "sad" if n in ("plague", "cry") else "tired"
        for i, (c, d, y) in enumerate(sick):
            if n in ("spread",) and i > 1 and t < Lw(8, 6):
                sp_ = False
            else:
                sp_ = True
            hd, HD = P(m, t, c, SICK + d, yaw=y, lean=0.25, nod=0.35 + 0.05 * sin(2 * t + i),
                       expression=face(t, mood_, [(Lw(8, 6) + 0.1 * i, Lw(8, 6) + 0.6 + 0.1 * i, "shock")] if n == "spread" else ()),
                       id=c.name)
            if sp_:
                spots(m, hd, HD, 9, seed=i)
        if n == "cry":
            P(m, t, crowd[4], SICK + V(-0.15, 0, 1.5), yaw=-0.3, nod=0.1 * sin(9 * t), expression="cry", id="C5")
        if n in ("spread", "mohalla"):
            # the rival's patient walks out sneezing; the rival is shocked in the doorway
            pp = SICK + V(-0.5, 0, 1.0)
            sneeze = gesture(t, Lw(8, 5), Lw(8, 5) + 0.6)
            hd, HD = P(m, t, crowd[1], pp, yaw=0.3, lean=-0.2 + 0.5 * sneeze, nod=0.3 * sneeze,
                       expression=face(t, "tired", [(Lw(8, 5), Lw(8, 5) + 0.5, "shock")]), id="C2")
            spots(m, hd, HD, 9, seed=7)
            if sneeze > 0.05:
                m.air.powder(hd + V(0.4, -0.1, 0.5), sat((t - Lw(8, 5)) / 0.8), 0.6)
            P(m, t, rival, SICK + V(1.1, 0, -2.4), yaw=-0.3, nod=-0.08, expression="shock" if n == "mohalla" else "worried",
              hands=[SICK + V(0.6, 2.4, -1.8), SICK + V(1.6, 2.4, -1.8)] if n == "mohalla" else None, id="rival")
        if n in ("plague", "mohalla"):
            m.air.snow(m.eye, t, count=200, span=14)
        return
    if n in ("clinic", "keeda", "queue"):
        proud = 1.0
        hands = [None, RIVAL_O + V(0.85, 2.5 + 0.1 * sin(5 * t), 0.4)]
        if n == "keeda":
            hands = [None, RIVAL_O + V(0.35, 1.75 + 0.15 * ease(Lw(4, 6), Lw(4, 7), t), 0.6)]
        P(m, t, rival, RIVAL_O, yaw=0.0, turn=0.15 * sin(1.3 * t), lean=-0.06, hands=hands,
          expression=face(t, "smirk", [(Lw(4, 7), Lw(4, 9), "sly")]), id="rival")
        if n == "keeda":
            jar(m, hands[1] + V(0.0, -0.25, 0.1), True, 0.9)
        if n in ("clinic", "queue"):
            for i, c in enumerate(crowd[:6]):
                x, z = [(-1.3, -1.6), (1.3, -1.6), (-0.7, -0.2), (0.7, -0.2), (-1.15, 0.9), (1.2, 1.0)][i]
                p = RIVAL_O + V(x, 0, z + 1.0)
                a = np.arctan2(-x, -1.0 - z) * 0.6
                cheer = n == "queue"
                P(m, t, c, p, yaw=a, nod=0.08 * sin(10 * t + i) * cheer,
                  hands=[p + V(-0.5, 2.8 + 0.12 * sin(12 * t + i), 0), p + V(0.5, 2.8 + 0.12 * sin(12 * t + i + 1), 0)]
                  if cheer else None, expression="happy" if cheer else "smirk", id=c.name)
        return
    if n == "rumour":
        k = ease(Lw(6, 13) - 0.05, Lw(6, 13) + 0.35, t)
        for i, c in enumerate(crowd[:4]):
            x = -1.2 + 0.8 * i
            p = TOWN + V(x, 0, 3.0 - 0.8 * (i % 2))
            hd, HD = P(m, t, c, p, yaw=-0.12 * (i - 1.5), nod=-0.1 * k, lean=-0.1 * k,
                       hands=[p + V(-0.4, 2.9, 0.3), p + V(0.4, 2.9, 0.3)] if k > 0.5 else None,
                       expression="scared" if k > 0.5 else "worried", id=c.name)
            horns(m, hd, HD, k * (0.8 + 0.1 * (i % 3)))
        return
    if n in ("board", "cheer"):
        for i, c in enumerate(crowd):
            x = -1.6 + 0.64 * i
            p = BOARD + V(x, 0, 1.8 - 1.2 * (i % 2))
            happy_ = n == "cheer" and t > Lw(13, 17)
            P(m, t, c, p, yaw=-0.1 * (i - 2.5),
              nod=(0.3 if not happy_ else 0.1 * sin(12 * t + i)),
              hands=[p + V(-0.5, 2.9 + 0.15 * sin(11 * t + i), 0.1), p + V(0.5, 2.9 + 0.15 * sin(11 * t + i + 1), 0.1)]
              if happy_ else None,
              expression="laugh" if happy_ else ("sad" if n == "board" else "surprised"), id=c.name)
        if n == "cheer" and t > Lw(13, 17):
            m.air.powder(BOARD + V(0, 5.0, 0.5), sat((t - Lw(13, 17)) / 1.4), 1.4)
        return


def hall_scene(m, t, n):
    throw = ease(Lw(6, 4), Lw(6, 5) + 0.1, t)
    P(m, t, bigwig, BIG_O, yaw=0.0, lean=-0.05, nod=-0.1 + 0.1 * throw,
      hands=[None, lerp(BIG_O + V(0.6, 1.5, 0.6), BIG_O + V(1.0, 2.6, 0.5), throw)],
      expression=face(t, "smirk", [(Lw(6, 4), 40, "angry")]), id="bigwig")
    if throw < 0.95:
        paper(m, lerp(BIG_O + V(0.6, 1.5, 0.75), BIG_O + V(1.0, 2.6, 0.6), throw), 0.0)
    else:
        u = sat((t - Lw(6, 5) - 0.1) / 1.0)
        paper(m, BIG_O + V(1.0 + 2.2 * u, 2.6 + 1.2 * u - 3.2 * u * u, 0.6 + 1.2 * u), 7 * u)
    for i, (c, x) in enumerate(((crowd[1], -2.2), (crowd[3], 2.3))):
        p = BIG_O + V(x, 0, 0.4)
        P(m, t, c, p, yaw=0.3 * (-1 if x > 0 else 1), nod=0.15 * sin(14 * t + i) * (t > Lw(6, 6)), lean=-0.1,
          expression=face(t, "smirk", [(Lw(6, 6), 40, "laugh")]), id=c.name)


def lab_scene(m, t, n):
    if n in ("ruko", "kaise"):
        cow(m, LAB + V(3.6, 0, -0.4), yaw=pi + 0.3, moo=gesture(t, Lw(9, 2), Lw(9, 2) + 0.8))
        q = ease(L(9), L(9) + 0.5, t)
        P(m, t, hero, LAB + V(1.1, 0, 0.6), yaw=0.6, turn=turn(t, L(9), L(9) + 0.4, -0.5, 0.2), nod=0.05 * sin(5 * t),
          hands=[LAB + V(0.5, 2.2, 0.9), LAB + V(1.7, 2.2, 0.9)] if t < Lw(9, 2) else None,
          expression=face(t, "shock", [(Lw(9, 2), 40, "confused")]), id="hero")
        return
    if n in ("pitch",):
        g = GUARD_O
        throw = sat((t - Lw(10, 1)) / 1.3)
        P(m, t, guard, g, yaw=pi + 0.3, lean=0.15, hands=[g + V(-0.2, 1.3, -0.5), g + V(0.2, 1.3, -0.5)],
          expression="determined", id="guard")
        bat(m, g + V(0, 1.3, -0.5), 0.3)
        germ(m, LAB + V(-3.0, 0.9 + 0.9 * sin(pi * throw), -1.0 + 2.4 * throw), 0.55, "#c9b6e8", "silly", spin=6 * t)
        return
    if n in ("twins", "same"):
        k = ease(L(10) + 1.6, Lw(10, 8), t)
        germ(m, LAB + V(-0.15, 1.15, 0.4), 0.55, "#c9b6e8", "silly", spin=0.4 * sin(2 * t), wob=sin(5 * t))
        germ(m, LAB + V(0.98, 1.5, 0.4), 0.95, C_POX, "angry", spin=0.3 * sin(1.7 * t), wob=sin(4 * t))
        m.box(LAB + V(0.4, 0.4, 0.4), V(3.4, 0.8, 1.0), 44)
        return
    if n in ("practice", "smash"):
        g = GUARD_O
        if n == "practice":
            u = sat((t - L(11)) / 1.0)
            hit = Lw(11, 4)
            swing = ease(hit - 0.25, hit + 0.05, t)
            P(m, t, guard, g, yaw=pi * 0.85, lean=0.2, hands=[g + V(-0.3, 1.3, -0.4), g + V(0.1, 1.3, -0.4)],
              expression=face(t, "determined", [(hit, 50, "happy")]), id="guard")
            bat(m, g + V(-0.1, 1.3, -0.4), 0.3 - 2.0 * swing)
            if t < hit:
                pos = LAB + V(-3.0, 1.0, -1.8 + 2.6 * sat((t - L(11)) / (hit - L(11))))
            else:
                w = t - hit
                pos = g + V(-1.0 - 4 * w, 1.6 + 2.5 * w - 2 * w * w, -1.0 - 3 * w)
            germ(m, pos, 0.5, "#c9b6e8", "silly", spin=8 * t)
            if t > hit:
                m.air.powder(g + V(-0.5, 1.4, -0.9), sat((t - hit) / 0.6), 0.4)
        else:
            hit = Lw(11, 14)
            swing = ease(hit - 0.3, hit + 0.02, t)
            P(m, t, guard, g, yaw=pi * 0.85, lean=0.2, hands=[g + V(-0.3, 1.3, -0.4), g + V(0.1, 1.3, -0.4)],
              expression=face(t, "sly", [(hit, 60, "excited")]), id="guard")
            bat(m, g + V(-0.1, 1.3, -0.4), 0.3 - 2.0 * swing)
            if t < hit:
                pos = LAB + V(-3.0, 1.3, -2.4 + 1.6 * sat((t - 50.90) / (hit - 50.90)))
                germ(m, pos, 0.95, C_POX, "angry", spin=2 * t)
            else:
                age = sat((t - hit) / 0.8)
                for i in range(18):
                    r = np.random.default_rng(i).uniform(-1, 1, 3)
                    p = g + V(-0.4, 1.4, -1.2) + V(r[0], 0.5 + abs(r[1]), r[2]) * 2.2 * age
                    blob(m, p, (0.12 * (1 - 0.5 * age),) * 3, 81, C_POX)
                m.air.powder(g + V(-0.4, 1.4, -1.2), age, 1.0)
        return
    if n in ("vacca", "vaccine"):
        c = LAB + V(3.6, 0, -0.6)
        cow(m, c, yaw=pi * 0.5 + 0.9, moo=gesture(t, Lw(12, 9), Lw(12, 9) + 0.8))
        exc = ease(Lw(12, 12) - 0.1, Lw(12, 12) + 0.2, t)
        P(m, t, hero, LAB + V(2.0, 0, 0.9), yaw=0.5, nod=0.05 * sin(6 * t),
          hands=[LAB + V(1.4, 1.4 + 0.9 * exc, 1.2), LAB + V(2.6, 1.4 + 0.9 * exc, 1.2)],
          expression=face(t, "happy", [(Lw(12, 12) - 0.1, 60, "excited")]), id="hero")
        if n == "vaccine" and exc > 0.3:
            m.uniforms["glint"] = 0.7 * gesture(t, Lw(12, 12), Lw(12, 12) + 0.8)
        return


def clinic_scene(m, t, n):
    o = CLINIC + V(-0.6, 0, 0.1)
    poke = gesture(t, Lw(14, 3) - 0.1, Lw(14, 4) + 0.4)
    kh, KH = P(m, t, kid2, o + V(0, 0.15, 0), yaw=0.6, turn=-0.3, hands=[None, o + V(0.6, 1.4, 0.2)],
               expression=face(t, "worried", [(Lw(14, 3), Lw(14, 4) + 0.5, "scared"), (Lw(14, 4) + 0.5, 70, "happy")]), id="kid2")
    hand = o + V(0.55, 1.45 + 0.05 * poke, 0.3)
    P(m, t, nurse, CLINIC + V(0.55, 0, -0.1), yaw=-pi / 2 + 0.5, lean=0.12, hands=[hand, None],
      expression="happy", id="nurse")
    m.rod(hand, hand + V(-0.22, -0.02, 0), 0.03, 49)
    m.rod(hand + V(-0.22, -0.02, 0), hand + V(-0.32, -0.03, 0), 0.008, 25)


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "vil")
    if z == "vil":
        village_scene(m, t, n)
    elif z == "town":
        town_scene(m, t, n)
    elif z == "hall":
        hall_scene(m, t, n)
    elif z == "lab":
        lab_scene(m, t, n)
    else:
        clinic_scene(m, t, n)


CUES = [
    (0.15, "click"), (Lw(0, 7), "chime"), (Lw(0, 9), "pass"), (Lw(0, 13), "chime"),
    (Lw(1, 2), "rumble"), (Lw(1, 6), "thump"), (Lw(2, 2), "pass"), (Lw(2, 11), "chime"),
    (Lw(3, 1), "click"), (Lw(3, 9), "pass"), (Lw(4, 2), "thump"), (Lw(4, 7), "click"), (Lw(4, 11), "chime"),
    (Lw(5, 6), "rumble"), (Lw(5, 8), "click"), (Lw(5, 10), "chime"), (Lw(5, 10) + 0.4, "thump"),
    (Lw(6, 5), "pass"), (Lw(6, 13), "crack"), (Lw(7, 7), "pass"), (Lw(7, 18), "thump"), (Lw(7, 19) + 0.85, "click"),
    (Lw(8, 5), "wind"), (Lw(8, 10), "rumble"), (Lw(9, 0), "chime"), (Lw(9, 8), "pass"),
    (Lw(10, 3), "pass"), (Lw(10, 8), "thump"), (Lw(10, 12), "click"), (Lw(11, 4), "crack"), (Lw(11, 14), "crack"),
    (Lw(11, 14) + 0.1, "thump"), (Lw(12, 3), "click"), (Lw(12, 12), "chime"), (Lw(13, 7), "rumble"),
    (Lw(13, 18), "chime"), (Lw(14, 3), "click"), (Lw(14, 9), "pass"), (Lw(14, 13), "chime"),
]

scene = Scene(length=round(END, 2), fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=("VACCA = COW", "DOCTOR", "300 MILLION"))

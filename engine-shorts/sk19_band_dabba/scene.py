"""Sachchi Kahaani #19: Band Dabba (the pressure cooker). Built on the NoCodeHack animation engine."""

import json
from math import pi, sin, cos
from pathlib import Path

import numpy as np

from engine.animation import gesture, turn, walk
from engine.camera import Shot
from engine.characters import pose
from engine.characters.presets import CharacterSpec
from engine.core import V, ease, lerp, rot, roll, tilt, up, sat
from engine.environments import bank, house, lantern, pine, terrain
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words_full.json").read_text(encoding="utf-8"))
LINES = json.loads((HERE / "lines.json").read_text())
END = round(LINES[-1][1] + 1.0, 2)


def Lw(line, k):
    return [w for w in WORDS if w["line"] == line][k]["s"]


def L(i):
    return LINES[i][0]


SHOP = V(0, 0, 0)
STREET = V(60, 0, 0)
HALL = V(0, 0, 60)
LAB = V(-60, 0, 0)
HOME = V(0, 0, -60)
STORE = V(60, 0, -60)

DIG = SHOP + V(0, 0.8, 0)            # digester base on the brick stove
DIGTOP = DIG + up * 0.88
HERO_O = SHOP + V(0, 0, -0.95)
BENCH = SHOP + V(-1.9, 0, -0.5)
LIDREST = BENCH + V(0.15, 1.02, 0.0)

hero = CharacterSpec("Hero", "swept", "#ffe0bd", "#7a4a2a", "#f3e2c0", hair="#2b1a12", expression="smile")
dost = CharacterSpec("Dost", "scarf", expression="smile")
rival = CharacterSpec("Rival", "baker", expression="smile")
mayor = CharacterSpec("Mayor", "mayor", expression="smile")
bowler = CharacterSpec("Bowler", "bowler", expression="smile")
owner = CharacterSpec("Owner", "owner", expression="smile")
brim = CharacterSpec("Brim", "brim", expression="smile")
aurat = CharacterSpec("Aurat", "knit", "#ffd9b8", "#4f6d3a", "#efe0c0", hat="#a33b2b", expression="neutral")
maa = CharacterSpec("Maa", "curl", "#e8b98f", "#d4588a", "#f2c14e", hair="#1c1010", expression="smile")
crowd = [CharacterSpec(n, s, expression="smile") for n, s in
         [("C1", "flat"), ("C2", "driver"), ("C3", "waiter"), ("C4", "guest"), ("C5", "fur")]]
CAST = (hero, dost, rival, mayor, bowler, owner, brim, aurat, maa, *crowd)

# ---------------------------------------------------------------- props


def steam(m, t, o, spread=0.3, height=1.6, n=40, amt=0.6, seed=0.0, speed=0.7):
    a = np.arange(n) / n
    u = (a + t * speed + seed) % 1
    pts = o + np.stack((spread * np.sin(13 * a + seed) * (0.3 + u), height * u,
                        spread * np.cos(7 * a + seed) * (0.3 + u)), 1)
    m.air.emit(pts, 0.05 + 0.2 * u, amt * np.sin(pi * u), 2, a)


def jet(m, t, o, d=up, n=36, amt=0.8, length=1.4):
    a = np.arange(n) / n
    u = (a + t * 2.3) % 1
    side = np.stack((0.08 * np.sin(17 * a), 0 * a, 0.08 * np.cos(11 * a)), 1) * (0.3 + 2 * u)[:, None]
    pts = o + np.outer(u * length, d) + side
    m.air.emit(pts, 0.03 + 0.14 * u, amt * (1 - u), 2, a)


def bone(m, c, yaw=0.0, L_=0.75, soft=0.0, t=0.0):
    R = rot(yaw)
    e1, e2 = c + R @ V(-L_ / 2, 0, 0), c + R @ V(L_ / 2, 0, 0)
    sq = 1 - 0.45 * soft
    if soft > 0.02:
        mid = c - up * (0.2 * soft) + up * 0.03 * soft * sin(7 * t)
        e1 = e1 - up * 0.06 * soft
        e2 = e2 - up * 0.06 * soft
        m.rod(e1, mid, 0.065 * (1 + 0.3 * soft), 31)
        m.rod(mid, e2, 0.065 * (1 + 0.3 * soft), 31)
    else:
        m.rod(e1, e2, 0.065, 31)
    for e, s in ((e1, -1), (e2, 1)):
        for d in (-1, 1):
            m.ball(e + R @ V(0.03 * s, 0, 0.06 * d), (0.09, 0.09 * sq, 0.09), 31, n=12, m=8)


def digester(m, t, base, open_k=0.0, valve=None, shake=0.0, clamp=True):
    """Papin's pot: iron body, brass lid, screw clamp, weighted lever valve. Returns the valve tip."""
    m.shape(base, [0.40, 0.44, 0.44, 0.40], [0, 0.08, 0.8, 0.86], 35, n=28)
    m.shape(base + up * 0.38, [0.455, 0.455], [0, 0.09], 48, n=28)
    for d in (-1, 1):
        m.box(base + V(0.5 * d, 0.62, 0), V(0.14, 0.08, 0.16), 48)
    jit = shake * 0.025 * sin(47 * t)
    lid = base + up * (0.86 + jit + 0.9 * sat(open_k / 0.3))
    if open_k > 0.3:
        lid = lerp(base + up * 1.76, LIDREST, ease(0.3, 1.0, open_k))
    m.shape(lid, [0.45, 0.45, 0.30, 0.08, 0.0], [0, 0.06, 0.12, 0.17, 0.18], 48, n=28)
    tip = None
    if clamp and open_k < 0.02:
        for d in (-1, 1):
            m.rod(base + V(0.47 * d, 0.55, 0), base + V(0.47 * d, 1.22, 0), 0.035, 35)
        m.rod(base + V(-0.5, 1.22, 0), base + V(0.5, 1.22, 0), 0.05, 35)
        m.rod(base + V(0, 1.22, 0), lid + up * 0.15, 0.03, 48)
        m.rod(base + V(-0.16, 1.32, 0), base + V(0.16, 1.32, 0), 0.025, 48)
        m.rod(base + V(0, 1.22, 0), base + V(0, 1.32, 0), 0.025, 48)
    if valve is not None:
        a = valve
        P = lid + V(0.18, 0.17, 0.2)
        d = V(cos(a), sin(a), 0)
        tip = P + 0.72 * d
        m.rod(P - up * 0.1, P, 0.025, 48)
        m.rod(P, tip, 0.03, 48)
        m.ball(tip, (0.1, 0.1, 0.1), 35, n=14, m=10)
        m.ball(P, (0.05, 0.05, 0.05), 48)
    return lid, tip


def fire(m, o, t, s=1.0):
    for i, a in enumerate((0.3, 1.9, 3.3)):
        m.rod(o + V(cos(a) * 0.6 * s, 0.08, sin(a) * 0.6 * s), o + V(-cos(a) * 0.6 * s, 0.12, -sin(a) * 0.6 * s),
              0.08 * s, 22)
    for i in range(5):
        a = i * 1.3
        r = s * (0.22 + 0.08 * sin(9 * t + 2 * i))
        m.ball(o + V(0.25 * s * cos(a), 0.25 * s + 0.1 * s * sin(7 * t + i), 0.25 * s * sin(a)),
               (r, r * 1.5, r), 46, n=10, m=8)


def cauldron(m, o):
    for a in (0.0, 2.1, 4.2):
        m.rod(o + V(1.1 * cos(a), 0, 1.1 * sin(a)), o + V(1.0 * cos(a), 0.9, 1.0 * sin(a)), 0.07, 35)
    m.shape(o + up * 0.75, [0.55, 1.15, 1.38, 1.42, 1.3], [0, 0.4, 1.0, 1.12, 1.1], 35, n=32)
    m.ball(o + up * 1.72, (1.3, 0.03, 1.3), 49, n=28, m=8)


def coal(m, o, n=6, s=1.0):
    rng = np.random.default_rng(9)
    for i in range(n):
        x, z = rng.uniform(-0.18, 0.18, 2) * s
        m.ball(o + V(x, 0.05 * s, z), (0.07 * s, 0.05 * s, 0.07 * s), 35 if i % 2 else 32, n=8, m=6)


def therm(m, o, fill, label=None):
    m.box(o + up * 1.35, V(0.36, 2.5, 0.12), 35)
    m.box(o + V(0, 1.4, 0.07), V(0.16, 2.2, 0.06), 31)
    h = 0.05 + 2.0 * fill
    m.box(o + V(0, 0.32 + h / 2, 0.11), V(0.09, h, 0.05), 32)
    m.ball(o + V(0, 0.25, 0.08), (0.18, 0.18, 0.12), 32, n=14, m=10)
    if label:
        m.box(o + up * 2.95, V(1.5, 0.55, 0.12), label)


def cooker(m, o, s=1.0, whistle=0.0, t=0.0, lid=True):
    m.shape(o, [0.36 * s, 0.4 * s, 0.4 * s, 0.37 * s], [0, 0.05 * s, 0.55 * s, 0.6 * s], 13, n=24)
    if lid:
        m.shape(o + up * 0.6 * s, [0.38 * s, 0.3 * s, 0.1 * s, 0.0], [0, 0.07 * s, 0.11 * s, 0.12 * s], 13, n=24)
        m.box(o + V(0.55 * s, 0.66 * s, 0), V(0.8 * s, 0.07 * s, 0.13 * s), 35)
        m.box(o + V(-0.5 * s, 0.4 * s, 0), V(0.4 * s, 0.07 * s, 0.13 * s), 35)
        lift = 0.06 * s * whistle * (0.5 + 0.5 * sin(40 * t))
        m.shape(o + up * (0.72 * s + lift), [0.07 * s, 0.07 * s, 0.03 * s], [0, 0.1 * s, 0.14 * s], 35, n=12)
        return o + up * (0.8 * s + lift)
    return o + up * 0.6 * s


# ---------------------------------------------------------------- worlds


def shop_world(m):
    m.box(SHOP + V(0, 0.01, 0), V(10, 0.02, 8), 44, 0.3)
    m.box(SHOP + V(0, 2.4, -3.0), V(10, 4.8, 0.3), 44)
    m.box(SHOP + V(-4.6, 2.4, 0), V(0.3, 4.8, 6.0), 44, 0.6)
    for y in (2.3, 3.2):
        m.box(SHOP + V(-1.0, y, -2.7), V(3.2, 0.08, 0.5), 44, 0.8)
        for j in range(5):
            m.ball(SHOP + V(-2.2 + 0.6 * j, y + 0.22, -2.7), (0.17, 0.2, 0.17), (31, 12, 48, 30, 31)[j], n=12, m=8)
    m.box(SHOP + V(2.6, 2.6, -2.84), V(1.5, 1.4, 0.1), 46)  # window glow
    m.box(SHOP + V(0, 0.4, 0), V(1.3, 0.8, 1.1), 38)  # brick stove
    m.box(SHOP + V(0, 0.32, 0.56), V(0.5, 0.3, 0.04), 46)
    m.box(BENCH + V(0, 0.95, 0), V(1.8, 0.1, 1.0), 44)
    for x in (-0.8, 0.8):
        m.box(BENCH + V(x, 0.45, 0), V(0.1, 0.9, 0.9), 44)
    m.ball(BENCH + V(-0.5, 1.05, 0.1), (0.35, 0.04, 0.35), 31, n=16, m=6)  # plate
    for j in range(3):
        m.box(BENCH + V(0.55, 1.05 + 0.1 * j, -0.25), V(0.3, 0.1, 0.2), 35)  # iron weights
    lantern(m, SHOP + V(3.6, 0, -2.2))


def street_world(m):
    house(m, STREET + V(-9, 0, -8), w=7, h=6, c=0.5)
    house(m, STREET + V(9, 0, -8.5), w=7, h=6.5, c=0.2)
    house(m, STREET + V(-11, 0, 6), w=7, h=6, c=0.8)
    house(m, STREET + V(0, 0, -14), w=8, h=7, c=0.35)
    rng = np.random.default_rng(4)
    for i in range(14):
        pine(m, STREET + V(rng.uniform(-20, 20), 0, rng.uniform(-26, -18)), rng.uniform(5, 9), i)
    for x, z in ((-5, -3), (5.5, -3.5), (-2.0, 5.5)):
        bank(m, STREET + V(x, 0.05, z), (1.4, 0.5, 1.1))
    cauldron(m, STREET + V(0, 0, -2))
    m.box(STREET + V(2.6, 0.5, -3.2), V(1.6, 1.0, 1.0), 22)  # woodpile
    for j in range(6):
        m.rod(STREET + V(1.9, 1.05 + 0.15 * (j % 2), -3.6 + 0.15 * j), STREET + V(3.3, 1.05 + 0.15 * (j % 2), -3.6 + 0.15 * j),
              0.08, 22)
    # the woman's small pot (era shot)
    P2 = STREET + V(-4.5, 0, 3.0)
    for a in (0.0, 2.1, 4.2):
        m.rod(P2 + V(0.5 * cos(a), 0, 0.5 * sin(a)), P2 + V(0.45 * cos(a), 0.6, 0.45 * sin(a)), 0.04, 35)
    m.shape(P2 + up * 0.5, [0.3, 0.55, 0.6, 0.55], [0, 0.25, 0.65, 0.7], 35, n=24)
    m.ball(P2 + up * 1.12, (0.52, 0.02, 0.52), 49, n=20, m=6)
    lantern(m, STREET + V(-6.8, 0, 1.2))
    lantern(m, STREET + V(4.5, 0, 0))


def hall_world(m):
    m.box(HALL + V(0, 0.01, 0), V(14, 0.02, 10), 44, 0.7)
    m.box(HALL + V(0, 3.2, -3.4), V(14, 6.4, 0.3), 47, 0.4)
    for x in (-4.5, -1.5, 1.5, 4.5):
        m.box(HALL + V(x, 3.6, -3.22), V(1.4, 2.2, 0.08), 34)
        m.box(HALL + V(x, 3.6, -3.18), V(0.08, 2.2, 0.06), 44)
    m.box(HALL + V(0, 0.7, 0), V(9.4, 1.4, 1.5), 44)
    m.box(HALL + V(0, 1.42, 0), V(9.6, 0.05, 1.7), 31)
    for x in (-3.8, -0.2, 3.9):
        m.shape(HALL + V(x, 1.45, 0.3), [0.12, 0.12, 0.05], [0, 0.4, 0.45], 48, n=10)
        m.ball(HALL + V(x, 1.98, 0.3), (0.05, 0.1, 0.05), 46, n=8, m=6)
    for j, x in enumerate((-3.2, -1.8, -0.4, 1.0)):
        m.ball(HALL + V(x, 1.47, 0.25), (0.32, 0.03, 0.32), 31, n=16, m=6)
    lantern(m, HALL + V(-6, 0, -2.5))
    lantern(m, HALL + V(6, 0, -2.5))


def lab_world(m):
    m.box(LAB + V(0, 4, -3), V(16, 9, 0.3), 13)
    m.box(LAB + V(0, 0.01, 0), V(16, 0.02, 10), 13)
    M = LAB + V(-2.6, 0, -0.6)
    m.shape(M, [2.3, 1.7, 0.95, 0.35, 0.01], [0, 0.9, 2.0, 2.7, 2.9], 21, n=32)
    m.shape(M + up * 1.95, [1.0, 0.62, 0.3, 0.01], [0, 0.42, 0.78, 0.97], 24, n=32)
    m.box(LAB + V(2.4, 0.5, 0), V(2.6, 1.0, 1.2), 44)
    m.box(LAB + V(2.4, 1.0, 0), V(2.7, 0.04, 1.3), 31)


def home_world(m):
    m.box(HOME + V(0, 0.01, 0), V(12, 0.02, 8), 31, 0.2)
    m.box(HOME + V(0, 3, -2.6), V(12, 6, 0.3), 12, 0.3)
    for i in range(10):
        for j in range(3):
            m.box(HOME + V(-4.5 + i, 1.6 + 0.5 * j, -2.42), V(0.92, 0.42, 0.04), 13)
    m.box(HOME + V(0, 0.6, -1.8), V(6, 1.2, 1.2), 44, 0.5)
    m.box(HOME + V(0, 1.22, -1.8), V(6.1, 0.06, 1.3), 31)
    m.box(HOME + V(0.6, 1.3, -1.8), V(1.6, 0.12, 0.8), 35)
    m.box(HOME + V(2.9, 3.0, -2.4), V(1.6, 1.4, 0.06), 46)


def store_world(m):
    S = STORE
    m.box(S + V(0, 0.01, 0), V(14, 0.02, 10), 31, 0.4)
    m.box(S + V(0, 3.5, -1.4), V(9, 7, 0.3), 47, 0.6)
    for col, x0 in enumerate((-3.0, 0.0, 3.0)):
        for y in (0.45, 1.35, 2.25, 3.15):
            m.box(S + V(x0, y, -0.8), V(2.8, 0.06, 1.0), 44)
            for j in range(3):
                cooker(m, S + V(x0 - 0.85 + 0.85 * j, y + 0.03, -0.75), s=0.55)
        for x in (-1.42, 1.42):
            m.box(S + V(x0 + x, 1.9, -0.8), V(0.08, 3.8, 1.0), 44)
    m.box(S + V(0, 4.9, -1.15), V(0.2, 1.3, 6.4), 37, R=rot(pi / 2))


def world(m):
    a = np.linspace(-110, 110, 89)
    terrain(m, a, a, lambda x, z: 0 * x)
    shop_world(m)
    street_world(m)
    hall_world(m)
    lab_world(m)
    home_world(m)
    store_world(m)


# ---------------------------------------------------------------- cameras


def F(p, h, dist, yaw_deg, elev, fov):
    """Frame a point: aim at p+h up, camera dist away at yaw (0 = from +Z), raised by elev."""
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


CAUL = STREET + V(0, 0, -2)
RIVAL_O = CAUL + V(0, 0, -1.9)
POT2 = STREET + V(-4.5, 0, 3.0)
TABLE = HALL + V(0, 1.45, 0)
HDIG = HALL + V(3.3, 1.45, 0.15)       # the digester on the dinner table
MAYOR_O = HALL + V(-1.8, 0, -1.2)
MTN = LAB + V(-2.6, 0, -0.6)
LDIG = LAB + V(2.4, 1.02, 0)
COOK = HOME + V(0.6, 1.36, -1.8)
OPEN_FRAME = F(DIGTOP + V(0, 0, 0.1), 0.75, 5.0, 16, 1.6, 44)


def build_shots():
    S = []

    def add(name, t0, fr, light="dawn", punch=None):
        S.append((name, t0, fr, light, punch))

    noon, dusk, night = "noon", "dusk", "dusk"
    add("bones", 0.0, OPEN_FRAME, punch=Lw(0, 5))
    add("lid", 2.0, F(DIGTOP, 0.6, 4.0, -42, 1.0, 42), punch=Lw(0, 10))
    add("kaha", 3.6, F(HERO_O, 2.9, 3.3, 10, 0.1, 36), punch=Lw(0, 16))
    add("era", L(1), F(POT2 + V(0.6, 0, -0.3), 1.8, 8.5, 18, 1.6, 46), noon, Lw(1, 6))
    add("hard", 8.0, F(POT2 + V(0.25, 1.6, 0.3), 0.1, 2.8, 40, 1.2, 40), noon, Lw(1, 9))
    add("dost", L(2), F(SHOP + V(1.4, 0, 0.0), 2.0, 7.2, 10, 0.8, 46), punch=Lw(2, 2))
    add("halwa", 10.8, F(SHOP + V(2.6, 0, 0.6), 2.8, 3.4, -45, 0.1, 38), punch=Lw(2, 7))
    add("rival", L(3), F(RIVAL_O, 2.6, 7.5, 8, 0.8, 46), noon, Lw(3, 3))
    add("bewakoof", 13.95, F(RIVAL_O, 2.9, 3.4, -18, 0.2, 38), noon, Lw(3, 5))
    add("bigfire", 15.25, F(CAUL, 1.6, 10.0, 24, 3.6, 46), noon, Lw(3, 10))
    add("crowd", L(4), F(CAUL + V(0, 0, 1.2), 2.2, 10.0, -12, 1.4, 48), noon, Lw(4, 3))
    add("dayfire", 18.55, F(CAUL + V(1.6, 0, -0.6), 1.4, 5.2, 40, 0.8, 44), dusk, Lw(4, 9))
    add("hiss", L(5), F(DIGTOP, 0.3, 3.0, 14, 0.5, 38), punch=Lw(5, 2))
    add("run", 22.4, F(SHOP + V(0.8, 0, 0.3), 1.9, 9.0, -10, 1.0, 52), punch=Lw(5, 10))
    add("weight", L(6), F(DIGTOP + V(0.2, 0, 0), 0.9, 3.6, 24, 0.7, 40), punch=Lw(6, 6))
    add("valve", 26.0, F(DIGTOP + V(0.6, 0, 0.2), 0.4, 3.2, 30, 1.0, 40), punch=Lw(6, 12))
    add("calm", 27.7, F(SHOP + V(0.6, 0, -0.2), 2.2, 6.4, -18, 0.8, 44), punch=Lw(6, 14))
    add("hall", L(7), F(HALL + V(0, 0, -0.6), 2.2, 11.0, 6, 2.0, 50), night, Lw(7, 3))
    add("guests", 30.2, F(HALL + V(-1.1, 0, -1.0), 2.6, 6.2, -14, 0.3, 46), night, Lw(7, 7))
    add("serve", L(8), F(MAYOR_O + V(-0.3, 0, 0.6), 2.2, 5.6, 24, 0.9, 44), night, Lw(8, 7))
    add("bite", 35.25, F(MAYOR_O, 2.6, 4.0, 8, 0.2, 40), night, Lw(8, 11))
    add("tooth", 36.6, F(MAYOR_O + V(0.7, 0, 0), 2.6, 5.4, 12, 0.6, 44), night, Lw(8, 14))
    add("open", L(9), F(HDIG + V(-0.3, 0, -0.4), 1.0, 4.6, -16, 0.9, 42), night, Lw(9, 4))
    add("soft", 39.45, F(HDIG + V(-0.8, 0.1, 0.35), -0.05, 2.1, 0, 1.0, 38), night, Lw(9, 7))
    add("coal", 40.75, F(HDIG + V(0.9, 0, 0.2), 0.2, 2.6, 30, 0.8, 38), night, Lw(9, 12))
    add("ruko", L(10), F(LAB, 1.6, 9.0, 0, 1.6, 52), noon, Lw(10, 1))
    add("mountain", 43.6, F(MTN, 2.4, 5.6, 10, 0.8, 46), noon, Lw(10, 4))
    add("boil", 45.3, F(MTN + V(1.4, 0, 0.9), 1.9, 6.6, 0, 0.4, 50), noon, Lw(10, 10))
    add("closed", L(11), F(LDIG, 0.8, 4.4, -10, 0.6, 42), noon, Lw(11, 4))
    add("pressure", 49.6, F(LDIG, 0.6, 3.0, 12, 0.4, 38), noon, Lw(11, 8))
    add("therm", 50.9, F(LAB + V(0.2, 0, 0.9), 1.9, 7.4, 0, 0.3, 50), noon, Lw(11, 15))
    add("melt", L(12), F(LDIG + V(-0.6, 0, 0.35), 0.1, 2.0, -10, 1.3, 38), noon, Lw(12, 5))
    add("store", L(13), F(STORE + V(0, 0, -0.6), 2.4, 9.0, 8, 0.6, 50), noon, Lw(13, 4))
    add("sign", 58.5, F(STORE + V(0, 0, -1.0), 4.0, 9.5, -6, -0.6, 50), noon, Lw(13, 10))
    add("kitchen", L(14), F(HOME + V(-0.3, 0, -1.2), 2.2, 7.0, 14, 0.8, 48), noon, Lw(14, 4))
    add("whistle", 61.9, F(COOK, 0.6, 2.6, -10, 0.4, 38), noon, Lw(14, 7))
    add("end", 63.45, F(SHOP + V(0, 0, -0.4), 2.0, 7.4, 10, 1.2, 46), punch=None)
    shots = []
    he, ha, hf = OPEN_FRAME
    h0 = (he - (ha - he) * 0.10, ha, hf * 1.12)
    h1 = (he + (ha - he) * 0.16 * 0.05, ha, hf)
    for i, (name, t0, fr, light, punch) in enumerate(S):
        t1 = S[i + 1][1] if i + 1 < len(S) else END
        extra = None
        if name == "end":
            extra = [(END - 1.5, *F(SHOP + V(0, 0, -0.2), 1.6, 6.0, 14, 1.1, 44)),
                     (END - 0.45, *h0), (END + 0.24, *h1)]
        shots.append(cam2(name, t0, t1, fr, light, punch, extra=extra))
    return shots


SHOTS = build_shots()
ZONE = {}
for z, names in {
    "shop": "bones lid kaha dost halwa hiss run weight valve calm end",
    "street": "era hard rival bewakoof bigfire crowd dayfire",
    "hall": "hall guests serve bite tooth open soft coal",
    "lab": "ruko mountain boil closed pressure therm melt",
    "store": "store sign",
    "home": "kitchen whistle",
}.items():
    for n in names.split():
        ZONE[n] = z


def SHOT(t):
    best = SHOTS[0].name
    for s in SHOTS:
        if s.start <= t + 1e-6:
            best = s.name
    return best


# ---------------------------------------------------------------- acting


def face(t, base, beats=()):
    for a, b, f in beats:
        if a <= t < b:
            return f
    for a, b, f in beats:  # blink just before a new face
        if a - 0.09 <= t < a:
            return "blink"
    return base


def hold(c):
    return [c + V(-0.42, 0.05, 0.05), c + V(0.42, 0.05, 0.05)]


def shop_scene(m, t):
    n = SHOT(t)
    o = HERO_O
    if t < L(1) or n == "end":
        # opening (and the loop end): two bones above the open pot, dropped in, lid on, screwed shut
        if n == "end":
            k = ease(64.2, END - 0.3, t)
            lid_k = 1 - 0.0
            open_k = k
            above = DIGTOP + up * 0.55
            if k < 0.02:
                hands = [DIGTOP + V(-0.2, 0.25 + 0.04 * sin(9 * t), 0.1), None]
                digester(m, t, DIG)
                head, H = pose(m, t, hero, o, yaw=0.0, lean=0.12, nod=0.05 * sin(5 * t), hands=hands,
                               expression=face(t, "smile", [(63.5, 64.1, "determined")]), id="hero")
                return head, H
            lidE, _ = digester(m, t, DIG, open_k=k, clamp=False)
            bones_c = lerp(BENCH + V(-0.5, 1.15, 0.1), above, ease(0.45, 1.0, k))
            if k > 0.45:
                bone(m, bones_c + V(0, 0, 0.12), 0.2)
                bone(m, bones_c + V(0, 0.05, -0.12), -0.25)
                hands = hold(bones_c)
            else:
                hands = [lidE + V(-0.4, 0.08, 0), lidE + V(0.4, 0.08, 0)]
            bone(m, BENCH + V(-0.5, 1.12, 0.1), 0.5) if k < 0.45 else None
            if k < 0.45:
                bone(m, BENCH + V(-0.45, 1.16, 0.0), -0.3)
            head, H = pose(m, t, hero, o, yaw=0.0, lean=0.3 * ease(0.5, 1.0, k), nod=0.18 * ease(0.5, 1, k),
                           hands=hands, expression="smile", id="hero")
            return head, H
        drop = ease(0.7, 1.75, t)
        lidk = 1 - ease(2.0, 2.75, t)
        above = DIGTOP + up * (0.55 - 0.85 * drop)
        lid0, _ = digester(m, t, DIG, open_k=lidk, clamp=t > 2.8)
        if t < 1.9:
            if above[1] > DIGTOP[1] - 0.05:
                bone(m, above + V(0, 0, 0.12), 0.2)
                bone(m, above + V(0, 0.05, -0.12), -0.25)
            hands = hold(DIGTOP + up * (0.55 - 0.45 * drop))
            ex = face(t, "smile", [(1.0, 1.9, "determined")])
            head, H = pose(m, t, hero, o, yaw=0.0, lean=0.3 + 0.1 * drop, nod=0.18 + 0.1 * drop, hands=hands,
                           expression=ex, id="hero")
            if 1.5 < t < 2.3:
                steam(m, t, DIGTOP, 0.25, 0.8, 20, 0.5 * gesture(t, 1.5, 2.3))
            return head, H
        if t < 3.5:
            if t < 2.8:
                lidp = lid0
                hands = [lidp + V(-0.45, 0.05, 0), lidp + V(0.45, 0.05, 0)]
            else:
                c = DIG + V(0, 1.36, 0)
                a = 12 * t
                hands = [c + V(-0.16 + 0.05 * cos(a), 0, 0.05 * sin(a)), c + V(0.16 - 0.05 * cos(a), 0, -0.05 * sin(a))]
            head, H = pose(m, t, hero, o, yaw=0.0, lean=0.25, nod=0.2, hands=hands,
                           expression=face(t, "determined", [(2.9, 3.5, "squint")]), id="hero")
            return head, H
        hands = [DIG + V(-0.3, 1.3, 0.05), o + V(0.55, 2.9 + 0.1 * sin(6 * t), 0.4)] if t > 4.3 else \
            [DIG + V(-0.3, 1.3, 0.05), None]
        head, H = pose(m, t, hero, o, yaw=0.0, lean=0.05, nod=0.06 * sin(8 * t),
                       hands=hands, expression=face(t, "determined", [(4.35, 5.8, "smile")]), id="hero")
        return head, H

    if n in ("dost", "halwa"):
        digester(m, t, DIG)
        head, H = pose(m, t, hero, o + V(-0.3, 0, 0.2), yaw=turn(t, L(2) + 0.2, L(2) + 0.7, 0, 0.9),
                       nod=0.04 * sin(5 * t), expression=face(t, "neutral", [(10.4, 12.6, "sad")]), id="hero")
        fo = SHOP + V(2.9, 0, 0.7)
        laugh = gesture(t, 10.0, 12.6)
        pose(m, t, dost, fo, yaw=-pi / 2 - 0.2, nod=0.2 * sin(16 * t) * laugh, lean=-0.14 * laugh,
             hands=[None, fo + V(-0.7, 2.2, 0.5)] if t > 10.9 else None,
             expression=face(t, "smile", [(10.0, 12.6, "squint")]), id="dost")
        bone(m, BENCH + V(-0.5, 1.12, 0.1), 0.5)
        return head, H

    if n in ("hiss", "run"):
        shake = ease(L(5), L(5) + 0.5, t)
        lid, _ = digester(m, t, DIG, shake=shake)
        for d in (-1, 1):
            jet(m, t, lid + V(0.42 * d, 0.05, 0), V(0.6 * d, 1, 0.1), amt=0.7, length=1.1)
        head, H = pose(m, t, hero, SHOP + V(-0.8, 0, -1.2), yaw=0.4, lean=-0.15 * shake,
                       expression=face(t, "surprised", [(20.2, 20.6, "neutral")]), id="hero")
        if n == "run":
            for i, (spec, z) in enumerate(((dost, 0.8), (crowd[0], -0.2), (crowd[1], 1.6))):
                walk(m, t - 22.4 + 0.25 * i, spec, SHOP + V(-0.9, 0, z), yaw=pi / 2, stride=0.8, cadence=3.0,
                     running=True, expression="surprised", id=f"run{i}")
        return head, H

    if n in ("weight", "valve", "calm"):
        place = ease(24.3, 25.6, t)
        lift = gesture(t, 27.0, 27.95)
        shake = 1 - ease(25.7, 26.4, t)
        valve = None if place < 0.05 else 0.08 + 0.55 * lift
        lid, tip = digester(m, t, DIG, valve=valve, shake=shake)
        if shake > 0.05:
            for d in (-1, 1):
                jet(m, t, lid + V(0.42 * d, 0.05, 0), V(0.6 * d, 1, 0.1), amt=0.6 * shake, length=1.0)
        if tip is not None and lift > 0.1:
            jet(m, t, lid + V(0.2, 0.2, 0.2), V(0.1, 1, 0.2), amt=0.9 * lift, length=1.5)
        if place < 1:
            w = lerp(BENCH + V(0.55, 1.15, -0.25), lid + V(0.9, 0.3, 0.2), place)
            if place < 0.05:
                m.ball(w, (0.1, 0.1, 0.1), 35)
            hands = [None, (w if place < 0.05 else lid + V(0.9, 0.25, 0.2)) + V(0.05, 0.05, 0)]
        else:
            hands = [None, lid + V(0.75, 0.6 + 0.1 * lift, 0.25)] if t < 26.5 else None
        head, H = pose(m, t, hero, o, yaw=0.15, lean=0.15 * (1 - ease(26.5, 27.2, t)), nod=0.1,
                       hands=hands, expression=face(t, "determined", [(27.4, 29.0, "smile")]), id="hero")
        if n == "calm":
            fo = SHOP + V(3.4, 0, 0.9)
            peek = ease(27.8, 28.5, t)
            pose(m, t, dost, fo + V(0.8 * (1 - peek), 0, 0), yaw=-pi / 2, lean=0.15 * peek,
                 expression=face(t, "surprised", [(28.3, 29.0, "smile")]), id="dost")
        return head, H
    return None, None


def street_scene(m, t):
    n = SHOT(t)
    if n in ("era", "hard"):
        steam(m, t, POT2 + up * 1.15, 0.3, 1.8, 40, 0.7)
        fire(m, POT2, t, 0.6)
        o = POT2 + V(0, 0, -1.2)
        k = ease(8.05, 8.4, t)
        knock = gesture(t, 8.4, 8.75)
        c = lerp(POT2 + up * 1.15, POT2 + V(0.25, 1.75, 0.3), k) + V(0, -0.12 * knock, 0)
        if n == "hard":
            bone(m, c, 0.3)
            m.rod(o + V(0.4, 2.0, 0.5), c + V(0.1, 0.05, 0), 0.03, 44)
            hands = [None, o + V(0.4, 2.0, 0.5)]
        else:
            m.rod(o + V(0.35, 2.0, 0.5), POT2 + V(0.1, 1.1, 0), 0.03, 44)
            hands = [None, o + V(0.35, 2.0 + 0.1 * sin(5 * t), 0.5)]
        pose(m, t, aurat, o, yaw=0.0, lean=0.1, nod=0.1 * sin(3 * t), hands=hands,
             expression=face(t, "neutral", [(7.9, 9.3, "sad")]), id="aurat")
        m.air.snow(m.eye, t, count=300)
        return None, None
    # rival and the big cauldron
    fire(m, CAUL + up * 0.05, t, 1.3)
    steam(m, t, CAUL + up * 1.75, 0.8, 2.6, 60, 0.7)
    m.air.smoke(CAUL + V(0, 0.6, 1.0), t, r=0.8)
    o = RIVAL_O
    stir = sin(3 * t)
    ladle = CAUL + V(0.3 * stir, 1.6, 0.2)
    if n == "rival":
        hands = [ladle + V(0, 0.9, 0), ladle + V(0, 1.3, 0)]
        m.rod(ladle, ladle + V(0, 1.5, 0), 0.04, 44)
        ex = "smile"
    elif n == "bewakoof":
        hands = [None, o + V(0.4, 2.6, 0.9)]
        ex = face(t, "squint", [(14.4, 15.3, "determined")])
    elif n == "bigfire":
        spread = ease(15.4, 16.0, t)
        hands = [o + V(-0.3 - 0.8 * spread, 2.2 + 0.7 * spread, 0.3), o + V(0.3 + 0.8 * spread, 2.2 + 0.7 * spread, 0.3)]
        ex = "smile"
    elif n == "crowd":
        hands = [None, o + V(0.7, 2.8 + 0.1 * sin(5 * t), 0.4)]
        ex = "smile"
    else:  # dayfire: throws logs
        thr = (t * 1.1) % 1
        hands = [CAUL + V(1.3, 0.9 + 0.8 * sin(pi * thr), -0.8), CAUL + V(1.6, 0.9 + 0.8 * sin(pi * thr), -0.6)]
        m.rod(CAUL + V(1.1, 0.9 + 0.8 * sin(pi * thr), -0.9), CAUL + V(1.8, 0.9 + 0.8 * sin(pi * thr), -0.5), 0.08, 22)
        ex = face(t, "determined", ())
        o = CAUL + V(1.6, 0, -1.6)
    yaw = 0.0 if n != "dayfire" else 0.6
    pose(m, t, rival, o, yaw=yaw, turn=0.12 * sin(1.3 * t), nod=0.05 * sin(7 * t), hands=hands, expression=ex,
         id="rival")
    if n in ("crowd", "bigfire"):
        cheer = n == "crowd"
        for i, c in enumerate(crowd):
            x, z = [(-2.9, 0.6), (2.9, 0.9), (-3.6, -0.9), (3.5, -0.6), (-2.3, 2.0)][i]
            p = CAUL + V(x, 0, z)
            a = np.arctan2(-x, -z)
            jump = 0.12 * abs(sin(6 * t + i)) * cheer
            pose(m, t, c, p, yaw=a, nod=0.08 * sin(10 * t + i) * cheer, bob=jump,
                 hands=[p + V(-0.5, 3.0 + 0.12 * sin(12 * t + i), 0), p + V(0.5, 3.0 + 0.12 * sin(12 * t + i + 1), 0)]
                 if cheer else None, expression="smile", id=c.name)
    m.air.snow(m.eye, t, count=300)
    return None, None


def hall_scene(m, t):
    n = SHOT(t)
    guests = ((brim, -3.2), (mayor, -1.8), (bowler, -0.4), (owner, 1.0))
    bit = Lw(8, 11)
    for spec, x in guests:
        p = HALL + V(x, 0, -1.2)
        ex = "smile"
        hands = None
        nod = 0.04 * sin(3 * t + x)
        if spec is mayor:
            if n in ("bite", "tooth") or (n == "serve" and t > 34.9):
                k = ease(35.0, 35.9, t)
                mouth = p + V(0.05, 2.65, 0.8)
                c = lerp(HALL + V(x, 1.55, 0.25), mouth, k)
                if t < 36.4:
                    bone(m, c, 0.15)
                    hands = hold(c)
                else:
                    bone(m, HALL + V(x + 0.2, 1.55, 0.3), 0.6)
                    hands = [p + V(-0.35, 2.55, 0.45), p + V(0.35, 2.55, 0.45)]
                ex = face(t, "smile", [(35.9, 36.4, "squint"), (36.4, 38.2, "surprised")])
                nod = -0.15 * ease(36.4, 36.8, t)
            elif n == "serve":
                bone(m, HALL + V(x, 1.55, 0.25), 0.15)
                ex = face(t, "smile", [(34.5, 35.3, "neutral")])
        elif n == "tooth":
            ex = "squint"
            nod = 0.18 * sin(15 * t)
        elif n in ("open", "soft"):
            ex = "surprised" if t > 38.6 else "smile"
        pose(m, t, spec, p, yaw=0.0 if spec is not owner else -0.4, nod=nod, hands=hands, expression=ex, id=spec.name)
    ro = HALL + V(-3.6, 0, 0.9)
    if n in ("serve",):
        k = ease(L(8) + 0.2, L(8) + 1.3, t)
        pl = lerp(ro + V(0.6, 2.0, 0), HALL + V(-1.8, 1.55, 0.25), k)
        if k < 1:
            bone(m, pl, 0.15)
        pose(m, t, rival, ro + V(0.9 * k, 0, -0.1 * k), yaw=1.1, hands=[None, pl + V(0, 0.05, 0)] if k < 1 else None,
             expression=face(t, "smile", ()), id="rival")
    elif n in ("hall", "guests"):
        pose(m, t, rival, ro, yaw=0.9, nod=0.04 * sin(4 * t), hands=[None, ro + V(0.6, 2.0, 0.4)], expression="smile",
             id="rival")
    elif n in ("tooth", "open", "soft", "coal"):
        sh = ease(38.5, 39.0, t)
        pose(m, t, rival, ro + V(0.9, 0, -0.1), yaw=1.1 + 0.4 * sh, nod=-0.1 * sh,
             expression=face(t, "smile", [(36.7, 38.4, "sad"), (38.4, 43.0, "surprised")]), id="rival")
    # the hero and his pot at the end of the table
    ho = HALL + V(3.3, 0, -1.2)
    openk = ease(L(9) + 0.1, L(9) + 0.7, t)
    lid_pos = None
    if t < L(9):
        digester(m, t, HDIG)
    else:
        base = HDIG
        lid = lerp(base + up * 0.86, base + V(0.25, 0.0, -0.58), openk) + up * 0.55 * sin(pi * openk)
        m.shape(base, [0.40, 0.44, 0.44, 0.40], [0, 0.08, 0.8, 0.86], 35, n=28)
        m.shape(base + up * 0.38, [0.455, 0.455], [0, 0.09], 48, n=28)
        m.shape(lid, [0.45, 0.45, 0.30, 0.08, 0.0], [0, 0.06, 0.12, 0.17, 0.18], 48, n=28)
        lid_pos = lid
        steam(m, t, base + up * 0.9, 0.35, 1.6, 40, 0.8 * (1 - 0.6 * ease(39.5, 41, t)))
        # soft bones on a plate beside the pot
        soft = ease(39.5, 40.5, t)
        pc = HDIG + V(-0.8, 0.05, 0.35)
        m.ball(pc, (0.34, 0.03, 0.34), 31, n=16, m=6)
        if t > L(9) + 0.5:
            bone(m, pc + up * 0.12, 0.3, soft=soft, t=t)
            if n == "soft" and t > 40.1:
                sp = pc + V(0.25, 0.35 - 0.2 * ease(40.1, 40.6, t), 0.1)
                m.rod(sp, sp + V(0.25, 0.45, 0.25), 0.025, 48)
    coal(m, HDIG + V(0.9, 0.02, 0.3), n=5, s=0.9)
    if t >= L(9):
        hands = [lid_pos + V(-0.35, 0.05, 0), lid_pos + V(0.35, 0.05, 0)] if openk < 1 else None
        ex = face(t, "determined", [(38.9, 43.0, "smile")])
    else:
        hands = None
        ex = face(t, "smile", [(36.6, 38.2, "neutral")])
    pose(m, t, hero, ho, yaw=-0.2, nod=0.05 * sin(4 * t), hands=hands, expression=ex, id="hero")
    if n == "coal":
        m.ball(HDIG + V(0.9, 0.1, 0.3), (0.2, 0.08, 0.2), 46, n=10, m=6)
    return None, None


def lab_scene(m, t):
    n = SHOT(t)
    # mountain pot: water boils with little heat
    top = MTN + up * 2.88
    m.shape(top, [0.22, 0.28, 0.28], [0, 0.05, 0.32], 35, n=16)
    m.ball(top + up * 0.28, (0.25, 0.02, 0.25), 49, n=14, m=6)
    steam(m, t, top + up * 0.3, 0.2, 1.0, 24, 0.6)
    k = ease(L(10) + 3.0, L(10) + 3.8, t)
    therm(m, MTN + V(2.2, 0, 1.2), 0.25 + 0.15 * k)
    # the closed pot on the table
    press = ease(L(11) + 0.6, Lw(11, 9), t)
    shake = press * (n in ("closed", "pressure"))
    lid, _ = digester(m, t, LDIG, shake=shake)
    if n in ("closed", "pressure"):
        rng = np.random.default_rng(3)
        cnt = int(16 + 50 * press)
        P = rng.uniform(-1, 1, (cnt, 3))
        ph = rng.uniform(0, 6.28, (cnt, 3))
        sp = 3 + 5 * press
        pts = LDIG + V(0, 0.45, 0) + np.stack((0.35 * np.sin(sp * t + ph[:, 0]), 0.38 * np.sin(sp * 1.3 * t + ph[:, 1]),
                                               0.35 * np.cos(sp * 0.9 * t + ph[:, 2])), 1)
        pts[:, 2] += 0.5   # in front of the pot, read as the steam inside
        m.air.emit(pts, 0.05, 0.55, 2, np.arange(cnt) / cnt)
    if n in ("therm", "melt", "pressure", "closed"):
        rise = ease(Lw(11, 11), Lw(11, 16), t)
        therm(m, LAB + V(-0.6, 0, 1.0), 0.62, label=50)
        therm(m, LAB + V(0.8, 0, 1.0), 0.62 + 0.3 * rise, label=51)
    if n == "ruko":
        ho = LAB + V(1.1, 0, 1.7)
        pt = ease(42.9, 43.4, t)
        pose(m, t, hero, ho, yaw=0.2 - 0.5 * pt, nod=0.05 * sin(6 * t),
             hands=[None, ho + V(-0.7 * pt, 2.4 + 0.4 * pt, 0.5)] if pt > 0.05 else None,
             expression=face(t, "surprised", [(42.9, 44.0, "determined")]), id="hero")
    if n == "melt":
        soft = ease(L(12) + 0.4, Lw(12, 6), t)
        pc = LDIG + V(-0.6, 0.06, 0.35)
        m.ball(pc, (0.34, 0.03, 0.34), 31, n=16, m=6)
        bone(m, pc + up * 0.12, 0.2, soft=soft, t=t)
        steam(m, t, pc + up * 0.2, 0.2, 0.8, 16, 0.4)
    return None, None


def store_scene(m, t):
    S = STORE
    walk(m, t - L(13), maa, S + V(-4.0, 0, 1.6), yaw=pi / 2, stride=0.6, cadence=1.8, expression="smile", id="maa")
    pose(m, t, crowd[2], S + V(1.6, 0, 0.9), yaw=pi + 0.3, hands=[None, S + V(1.4, 1.9, 0.2)],
         expression=face(t, "smile", [(59.6, 60.6, "surprised")]), id="shopper")
    pose(m, t, crowd[3], S + V(3.6, 0, 1.4), yaw=-0.6, nod=0.05 * sin(5 * t), expression="smile", id="shopper2")
    return None, None


def home_scene(m, t):
    wk = ease(Lw(14, 6), Lw(14, 7), t)
    tip = cooker(m, COOK, s=1.0, whistle=wk, t=t)
    if wk > 0.05:
        jet(m, t, tip, up, amt=0.9 * wk, length=1.8)
    o = HOME + V(-0.9, 0, -0.9)
    pose(m, t, maa, o, yaw=0.5, turn=turn(t, 61.9, 62.4, 0, 0.3), nod=0.05 * sin(4 * t),
         hands=[None, o + V(0.5, 2.6, 0.5)] if t > 62.4 else None,
         expression=face(t, "smile", [(62.3, 63.4, "surprised")]), id="maa")
    pose(m, t, crowd[4], HOME + V(-2.6, 0, -0.6), yaw=0.9, nod=0.06 * sin(6 * t), expression="smile", id="kid")
    return None, None


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "shop")
    if z == "shop":
        head, H = shop_scene(m, t)
    elif z == "street":
        street_scene(m, t)
    elif z == "hall":
        hall_scene(m, t)
    elif z == "lab":
        lab_scene(m, t)
    elif z == "store":
        store_scene(m, t)
    else:
        home_scene(m, t)


CUES = [
    (0.2, "click"), (Lw(0, 5), "pass"), (1.75, "thump"), (2.75, "thump"), (2.95, "click"), (3.2, "click"),
    (Lw(0, 16), "chime"), (Lw(1, 0), "pass"), (Lw(1, 6), "wind"), (8.55, "thump"), (8.7, "click"),
    (Lw(2, 2), "chime"), (Lw(2, 7), "click"), (Lw(3, 0), "pass"), (Lw(3, 3), "rumble"), (Lw(3, 5), "thump"),
    (Lw(3, 10), "chime"), (Lw(4, 3), "chime"), (Lw(4, 9), "thump"), (19.9, "thump"), (Lw(5, 0), "pass"),
    (Lw(5, 2), "wind"), (Lw(5, 10), "crack"), (22.6, "step"), (22.9, "step"), (23.2, "step"),
    (Lw(6, 6), "click"), (Lw(6, 12), "wind"), (Lw(6, 14), "chime"), (Lw(7, 0), "pass"), (Lw(7, 3), "chime"),
    (Lw(8, 7), "thump"), (Lw(8, 11), "crack"), (Lw(8, 14), "thump"), (Lw(9, 1), "wind"), (Lw(9, 7), "chime"),
    (Lw(9, 12), "click"), (Lw(10, 0), "chime"), (Lw(10, 1), "pass"), (Lw(10, 4), "click"), (Lw(11, 0), "rumble"),
    (Lw(11, 8), "rumble"), (Lw(11, 15), "chime"), (Lw(12, 5), "chime"), (Lw(13, 0), "pass"), (Lw(13, 5), "thump"),
    (Lw(13, 10), "chime"), (Lw(14, 0), "pass"), (Lw(14, 7), "wind"), (Lw(14, 10), "pass"), (64.4, "click"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=("110 MILLION SOLD", "100°C", "120°C"))

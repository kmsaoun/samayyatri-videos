"""Sachchi Kahaani #21: Rubber Ka Jhaadu (the windshield wiper, 1903). NoCodeHack animation engine + our bean cast."""

import json
from math import pi, sin, cos
from pathlib import Path

import numpy as np

from engine.animation import gesture, turn
from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube
from engine.core import V, ease, lerp, rot, roll, tilt, up, sat, unit
from engine.environments import bank, house, lantern, pine, terrain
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


STREET = V(0, 0, 0)
TR = V(0, 0, 0)          # tram origin (front platform ends at x=2.7, faces +X)
ROAD = V(0, 0, -60)      # the road where the car drives and crashes
OFFICE = V(60, 0, 0)
LAB = V(-60, 0, 0)
HOME = V(-60, 0, 45)
MOD = V(60, 0, 45)

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#6a3fa0", hair="bun", haircol="#3a2216", hat="bowler", hatcol="#3b2450", hatband="#ff9ec4",
         scarf="#f0b429", earrings=True, buttons="", collar="#fff3dc")
friend = B("Friend", "#ff9ec4", hair="curly", haircol="#2a1d16", fat=1.16, apron="#fff3dc", buttons="", collar="")
motor = B("Motorman", "#2b4aa6", hat="peaked", hatcol="#1d2a5c", hatband="#c9a227", mustache="walrus",
          beardcol="#5a3a28", buttons="#c9a227", fat=1.1, belt="#33221f")
rival = B("Rival", "#3fa34d", hat="flat", hatcol="#6b4a34", glasses=True, scarf="#e5262f", mustache="handlebar",
          beardcol="#3a2a20", tall=1.05, buttons="")
boss = B("Boss", "#6b3f22", hair="balding", haircol="#a9a3a3", beard="goatee", beardcol="#c8c2bd", bowtie="#b3222f",
         glasses=True, fat=1.22, buttons="#c9a227")
girl = B("Girl", "#35a7d8", hair="braid", haircol="#1f1716", bindi=True, earrings=True, tall=0.85, fat=0.95, buttons="")
crowd = [B("C1", "#d8342c", hat="peaked", hatcol="#2b4aa6", stubble=True),
         B("C2", "#f4f6f8", hair="balding", haircol="#a9a3a3", apron="#3b74c4", beard="full", beardcol="#b9b3b0", fat=1.12),
         B("C3", "#c4ea1f", hair="long", haircol="#c98a2b", earrings=True, tall=0.95),
         B("C4", "#f2c21c", hat="trapper", hatcol="#5a3a28", hatband="#fff3dc", fat=1.2),
         B("C5", "#1f8f8a", hair="topknot", haircol="#3a2a20", tall=0.9, fat=0.95)]
CAST = (hero, friend, motor, rival, boss, girl, *crowd)

C_SNOW, C_RUB, C_GLASS = "#f4f6f8", "#231c22", "#bfe3f2"


# ---------------------------------------------------------------- props

def wiper(m, piv, ang, L_=1.25, out=V(1, 0, 0), col=C_RUB, arm="#3a3a44"):
    """Arm hanging from a pivot, swinging in the plane facing `out` (blade on the outside of the glass)."""
    side = unit(np.cross(up, out))
    d = -up * cos(ang) + side * sin(ang)
    tip = piv + d * L_
    tube(m, [piv, tip], 0.035, 81, arm, 0.012)
    blob(m, piv + d * L_ * 0.62 + out * 0.03, (0.06, 0.06, 0.06), 81, col)
    # rubber blade along the arm's last 60 %
    tube(m, [piv + d * L_ * 0.35 + out * 0.04, tip + out * 0.04], 0.045, 81, col, 0.01)
    blob(m, piv, (0.08, 0.08, 0.08), 81, "#c9a227", edge=0.012)
    return tip


def snow_on_glass(m, c, w, h, out, amount, seed=1, cleared=None):
    """Snow lumps on a pane centred at c (width w along side, height h). cleared(y_side, y_up) -> True hides a lump."""
    if amount <= 0.01:
        return
    side = unit(np.cross(up, out))
    rng = np.random.default_rng(seed)
    for i in range(34):
        a, b = rng.uniform(-0.5, 0.5, 2)
        if cleared is not None and cleared(a, b):
            continue
        r = rng.uniform(0.11, 0.2) * (0.5 + 0.5 * amount)
        blob(m, c + side * a * w + up * b * h + out * 0.05, (r, r * 0.8, 0.05), 81, C_SNOW)


def tram(m, o, wipe_ang=None, snow=0.0, cleared=None):
    """A red tram, front platform open on the sides. Windshield at x=2.68, centre height 3.4."""
    m.box(o + V(-1.6, 0.35, 0), V(8.4, 0.5, 2.2), 35)
    for x in (-4.4, -1.0, 1.6):
        for z in (-1.05, 1.05):
            blob(m, o + V(x, 0.42, z), (0.42, 0.42, 0.1), 81, "#2b2630")
    m.box(o + V(-2.6, 2.65, 0), V(6.2, 4.1, 2.6), 32)
    for z in (-1.31, 1.31):
        for x in (-4.6, -3.2, -1.8, -0.4):
            m.box(o + V(x, 3.2, z), V(1.1, 1.2, 0.03), 34)
    m.box(o + V(-2.6, 4.05, 1.33), V(2.6, 0.5, 0.04), 50)      # TRAM sign
    m.box(o + V(-1.5, 4.85, 0), V(8.6, 0.3, 2.9), 31)
    m.box(o + V(1.6, 0.62, 0), V(2.2, 0.12, 2.6), 44)
    m.box(o + V(2.65, 1.45, 0), V(0.12, 1.6, 2.6), 32)
    for z in (-1.25, 1.25):
        m.rod(o + V(2.65, 0.65, z), o + V(2.65, 4.7, z), 0.06, 48)
    m.box(o + V(2.68, 3.35, 0), V(0.05, 1.7, 1.7), 49)
    m.box(o + V(2.7, 4.25, 0), V(0.08, 0.1, 1.8), 48)
    m.box(o + V(2.7, 2.45, 0), V(0.08, 0.1, 1.8), 48)
    lantern_ = o + V(2.78, 1.6, 0)
    blob(m, lantern_, (0.08, 0.17, 0.17), 81, "#ffe08a", edge=0.012)
    snow_on_glass(m, o + V(2.68, 3.35, 0), 1.6, 1.6, V(1, 0, 0), snow, 3, cleared)
    if wipe_ang is not None:
        wiper(m, o + V(2.75, 4.15, 0), wipe_ang, 1.45)
        m.rod(o + V(2.55, 4.15, 0.25), o + V(2.4, 3.6, 0.35), 0.03, 48)     # handle inside


def car(m, o, yaw=0.0, pitch=0.0, col="#b3222f", modern=False, wipe=None):
    """An early motor car facing +X (before yaw). Returns the seat position (for the driver's origin)."""
    R = rot(yaw) @ roll(pitch)
    P = lambda x, y, z: o + R @ V(x, y, z)
    E = 0.018
    blob(m, P(0, 0.9, 0), (1.75, 0.48, 0.9), 81, col, R, E)
    blob(m, P(1.35, 1.0, 0), (0.75, 0.36, 0.72), 81, col, R, E)
    blob(m, P(2.05, 1.0, 0), (0.08, 0.3, 0.55), 81, "#c9a227", R, E)
    for x in (-1.1, 1.15):
        for z in (-0.92, 0.92):
            blob(m, P(x, 0.47, z), (0.47, 0.47, 0.13), 81, "#2b2630", R, E)
            blob(m, P(x, 0.47, z * 1.06), (0.16, 0.16, 0.06), 81, "#c9a227", R)
    for z in (-0.5, 0.5):
        blob(m, P(2.1, 1.05, z), (0.07, 0.13, 0.13), 81, "#ffe08a", R, E)
    if modern:
        blob(m, P(-0.4, 1.75, 0), (1.15, 0.5, 0.86), 81, col, R, E)
        gl = P(0.62, 1.75, 0)
        blob(m, gl, (0.05, 0.42, 0.66), 81, C_GLASS, R @ roll(0.55), E)
        if wipe is not None:
            ug = V(-sin(0.55), cos(0.55), 0)
            for z in (-0.32, 0.3):
                piv = P(0.86, 1.36, z)
                d = R @ (ug * cos(wipe) + V(0, 0, 1) * sin(wipe))
                tip = piv + d * 0.62 + R @ V(0.06, 0, 0)
                tube(m, [piv, tip], 0.03, 81, C_RUB, 0.01)
    else:
        m.box(P(0.55, 1.62, 0), V(0.05, 0.55, 0.95), 49, R=R)
        m.rod(P(0.35, 1.25, 0), P(0.1, 1.65, 0), 0.03, 44)
        blob(m, P(0.08, 1.68, 0), (0.05, 0.22, 0.22), 81, "#3a2a20", R @ roll(0.5), E)
        blob(m, P(-0.75, 1.5, 0), (0.22, 0.55, 0.78), 81, "#5a3418", R, E)
    return P(-0.2, -0.55, 0)


def paper(m, p, a=0.0, sketch=False, R=None):
    R = rot(a) @ tilt(0.25 * sin(a)) if R is None else R
    m.box(p, V(0.5, 0.015, 0.64), 31, R=R)
    if sketch:
        # a little wiper drawn on the paper: frame, arm and blade
        for (x0, z0, x1, z1) in ((-0.18, -0.24, 0.18, -0.24), (0.18, -0.24, 0.18, 0.2), (0.18, 0.2, -0.18, 0.2),
                                 (-0.18, 0.2, -0.18, -0.24), (0.0, 0.18, 0.13, -0.12)):
            m.rod(p + R @ V(x0, 0.012, z0), p + R @ V(x1, 0.012, z1), 0.008, 84)


def mop(m, hand, ang, col="#e9d6a8"):
    d = unit(V(sin(ang), -cos(ang), 0.1))
    m.rod(hand + d * -0.5, hand + d * 1.1, 0.035, 44)
    q = hand + d * 1.15
    for i in range(7):
        a = -0.6 + 0.2 * i
        tube(m, [q, q + V(0.12 * sin(a), -0.35, 0.12 * cos(a))], 0.03, 81, col)


def squeegee(m, hand, base):
    m.rod(hand, base, 0.03, 44)
    m.box(base, V(0.08, 0.06, 0.9), 44, R=rot(0.0))
    blob(m, base + V(0.05, -0.05, 0), (0.03, 0.03, 0.45), 81, C_RUB)


def letter(m, p, a=0.0, stamp=0.0, R=None):
    R = rot(a) @ tilt(0.2) if R is None else R
    m.box(p, V(0.5, 0.015, 0.64), 31, R=R)
    if stamp > 0.05:
        blob(m, p + R @ V(0, 0.02, 0.05), (0.18 * stamp, 0.01, 0.12 * stamp), 81, "#c8282e", R)


def coin(m, p, s=1.0):
    blob(m, p, (0.16 * s, 0.16 * s, 0.03 * s), 81, "#e0b43a", edge=0.012)


# ---------------------------------------------------------------- worlds

def street(m):
    rng = np.random.default_rng(3)
    for i, (x, z, w, h) in enumerate([(-12, -9, 7, 6.5), (-3, -10, 6, 6), (6, -9.5, 7, 7), (15, -9, 6, 6), (-20, -8, 6, 6)]):
        house(m, STREET + V(x, 0, z), w=w, h=h, c=0.15 * i + 0.1)
    for i in range(24):
        pine(m, STREET + V(rng.uniform(-34, 34), 0, rng.uniform(-30, -17)), rng.uniform(5, 10), i)
    for x in np.arange(-14, 16, 1.4):
        m.box(STREET + V(x, 0.03, -1.6), V(0.25, 0.06, 0.25), 44)
    m.box(STREET + V(0, 0.02, 0.0), V(40, 0.02, 0.15), 48)
    m.box(STREET + V(0, 0.02, -0.9), V(40, 0.02, 0.15), 48)
    lantern(m, STREET + V(-6, 0, 3.0))
    lantern(m, STREET + V(7.5, 0, 3.2))
    bank(m, STREET + V(10, 0.05, 3.6), (1.6, 0.6, 1.2))
    bank(m, STREET + V(-9, 0.05, 3.4), (1.4, 0.5, 1.0))


def road(m):
    rng = np.random.default_rng(5)
    for i, (x, z, w, h) in enumerate([(-10, -8, 7, 6), (2, -9, 6, 5.5), (12, -8, 7, 6.5)]):
        house(m, ROAD + V(x, 0, z), w=w, h=h, c=0.2 * i + 0.3)
    for i in range(22):
        pine(m, ROAD + V(rng.uniform(-34, 34), 0, rng.uniform(-28, -14)), rng.uniform(5, 10), i + 40)
    for x in (-8, 6):
        pine(m, ROAD + V(x, 0, -4), 6, x)
    bank(m, ROAD + V(7.6, 0.05, 0.0), (2.4, 1.5, 2.2))     # the crash bank
    bank(m, ROAD + V(-7, 0.05, 2.0), (1.6, 0.6, 1.2))
    lantern(m, ROAD + V(-2, 0, -2.6))


def office(m):
    m.box(OFFICE + V(0, 4, -3.2), V(14, 8, 0.3), 38)
    m.box(OFFICE + V(0, 0.01, 0), V(14, 0.02, 10), 44)
    m.box(OFFICE + V(-1.6, 4.7, -3.0), V(3.0, 0.9, 0.12), 51)     # NO VALUE board
    m.box(OFFICE + V(2.8, 3.8, -3.0), V(1.8, 2.0, 0.08), 34)
    m.box(OFFICE + V(0, 0.6, -0.6), V(3.4, 1.2, 1.3), 44)
    m.box(OFFICE + V(0, 1.22, -0.6), V(3.6, 0.06, 1.45), 35)
    for i in range(4):
        m.box(OFFICE + V(1.1, 1.3 + 0.05 * i, -0.8), V(0.5, 0.04, 0.64), 31)
    lantern(m, OFFICE + V(-4.5, 0, -1.8))


def lab(m):
    m.box(LAB + V(0, 4, -3), V(16, 9, 0.3), 13)
    m.box(LAB + V(0, 0.01, 0), V(16, 0.02, 12), 13)
    # the demo windshield on a stand, facing +Z
    m.box(LAB + V(0.6, 2.6, -0.6), V(2.4, 2.0, 0.06), 49)
    m.box(LAB + V(0.6, 3.65, -0.6), V(2.6, 0.12, 0.12), 48)
    m.box(LAB + V(0.6, 1.55, -0.6), V(2.6, 0.12, 0.12), 48)
    for x in (-0.65, 1.85):
        m.rod(LAB + V(x, 0, -0.6), LAB + V(x, 3.7, -0.6), 0.05, 48)
    m.box(LAB + V(-4.2, 3.6, -2.8), V(0.2, 1.1, 3.4), 37, R=rot(pi / 2))   # PATENT board


def home(m):
    m.box(HOME + V(0, 4, -3), V(12, 8, 0.3), 31)
    m.box(HOME + V(0, 0.01, 0), V(12, 0.02, 10), 47)
    for x in np.arange(-5.5, 6, 1.0):
        m.box(HOME + V(x, 0.025, 0), V(0.03, 0.01, 10), 13)
    for z in np.arange(-4.5, 5, 1.0):
        m.box(HOME + V(0, 0.025, z), V(12, 0.01, 0.03), 13)
    m.box(HOME + V(3.2, 3.0, -2.8), V(1.6, 1.6, 0.08), 34)
    m.box(HOME + V(-3.0, 0.5, -2.4), V(1.6, 1.0, 0.8), 44)


def modern(m):
    for i, x in enumerate((-12, 0, 12)):
        house(m, MOD + V(x, 0, -10), w=7, h=7, c=0.25 * i + 0.2)
    m.box(MOD + V(0, 0.015, 0), V(60, 0.02, 7), 35)
    for x in np.arange(-20, 21, 3):
        m.box(MOD + V(x, 0.03, 0.4), V(1.4, 0.02, 0.15), 31)
    lantern(m, MOD + V(-5, 0, -4.2))
    lantern(m, MOD + V(6, 0, -4.2))


def world(m):
    a = np.linspace(-110, 110, 89)
    terrain(m, a, a, lambda x, z: 0 * x)
    street(m)
    road(m)
    office(m)
    lab(m)
    home(m)
    modern(m)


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


PLAT = TR + V(0, 0.68, 0)           # platform floor height
HERO_O = PLAT + V(0.85, 0, 0.5)
MOTOR_O = PLAT + V(2.1, 0, -0.4)
FRIEND_O = STREET + V(4.6, 0, 3.2)
CAR_O = ROAD + V(-1.0, 0, 0.0)
RIVAL_POS = STREET + V(-4.5, 0, 3.0)      # rival beside his parked car in the street
CARP = STREET + V(-7.6, 0, 3.4)
BOSS_O = OFFICE + V(0, 0, -1.7)
DEMO = LAB + V(0.6, 2.6, -0.55)          # demo pane centre (front face)
FL0 = Lw(6, 0)
FL_END = Le(6, 21)                      # "karna."
BEAT_END = L(7)
OPEN = F(HERO_O + V(0.55, 0, -0.35), 2.35, 8.0, 32, 0.45, 42)


def build_shots():
    S = []
    add = lambda name, t0, fr, light="dawn", punch=None: S.append((name, t0, fr, light, punch))
    dusk = "dusk"
    add("open", 0.0, OPEN, punch=Lw(0, 2))
    add("sketch", 1.3, F(HERO_O + V(0.45, 0, 0.4), 2.1, 5.0, 40, 1.4, 38), punch=Lw(0, 7))
    add("glass", 2.55, F(TR + V(2.7, 0, -0.35), 3.2, 6.6, 78, 0.1, 40), punch=Lw(0, 11))
    add("tramwide", L(1), F(TR + V(0.2, 0, 0.0), 2.6, 15.5, 38, 1.4, 46), punch=Lw(1, 6))
    add("squint", 5.75, F(MOTOR_O + V(0.2, 0, 0), 2.5, 5.4, 60, 0.1, 38), punch=Lw(1, 8))
    add("wipehand", 6.95, F(MOTOR_O + V(0.6, 0, 0.6), 2.6, 7.0, 40, 0.4, 42), punch=Lw(1, 15))
    add("friend", L(2), F(FRIEND_O + V(-0.2, 0, 0), 2.25, 6.0, 8, 0.3, 40), "noon", Lw(2, 3))
    add("pochha", 10.25, F(FRIEND_O + V(0.1, 0, 0), 2.1, 7.2, -6, 0.5, 44), "noon", Lw(2, 7))
    add("rival", L(3), F(RIVAL_POS + V(-0.6, 0, 0), 2.2, 7.6, 18, 0.4, 44), "noon", Lw(3, 3))
    add("danda", 14.0, F(RIVAL_POS, 2.45, 5.6, 4, 0.2, 38), "noon", Lw(3, 8))
    add("accident", 15.95, F(RIVAL_POS + V(0.3, 0, -0.2), 2.4, 6.2, -14, 0.3, 40), "noon", Lw(3, 11))
    add("agree", L(4), F(RIVAL_POS + V(0.2, 0, -0.6), 2.3, 11.5, 6, 1.0, 46), "noon", Lw(4, 3))
    add("headout", 19.15, F(MOTOR_O + V(0.4, 0, 1.4), 2.8, 7.4, 70, 0.6, 42), punch=Lw(4, 9))
    add("patent", L(5), F(HERO_O + V(0.15, 0, 0.3), 2.3, 6.6, 18, 0.3, 40), punch=Lw(5, 2))
    add("boss", 22.55, F(BOSS_O + V(0, 0, 0.3), 2.0, 7.4, 0, 0.6, 42), "noon", Lw(5, 6))
    add("novalue", 24.1, F(BOSS_O + V(-0.6, 0, 0.6), 2.6, 9.4, 8, 0.4, 46), "noon", Lw(5, 10))
    add("hansi", FL0, F(HERO_O + V(-0.2, 0, 0.6), 1.9, 9.4, 18, -0.2, 44), punch=Lw(6, 4))
    add("jhaadu", Lw(6, 7) - 0.06, F(TR + V(2.7, 0, 0), 3.25, 5.6, 64, 0.2, 40), punch=Lw(6, 11))
    add("agar", Lw(6, 12) - 0.05, F(HERO_O + V(0.1, 0, 0.3), 2.2, 6.0, 22, 0.1, 40), punch=Lw(6, 16))
    add("stare", Lw(6, 17) - 0.04, F(HERO_O + V(-0.3, 0, 0.3), 2.45, 7.6, 22, 0.0, 40), punch=Lw(6, 19))
    add("storm", L(7), F(CAR_O + V(-0.8, 0, 0.3), 2.0, 11.5, 25, 1.2, 46), dusk, Lw(7, 4))
    add("eyes", 35.95, F(CAR_O + V(0.55, 0, 1.45), 2.2, 6.4, 50, 0.2, 40), dusk, Lw(7, 11))
    add("dhadaam", L(8), F(ROAD + V(5.0, 0, 0.4), 2.0, 12.5, 15, 1.0, 46), dusk, Lw(8, 1))
    add("popout", 39.75, F(ROAD + V(6.9, 0, 0.9), 1.9, 7.2, 4, 0.4, 42), dusk, Lw(8, 4))
    add("ruko", L(9), F(LAB + V(-1.0, 0, 0.6), 2.0, 8.0, 8, 0.6, 46), "noon", Lw(9, 1))
    add("patti", 42.2, F(LAB + V(-1.4, 0, 0.8), 2.35, 5.0, 12, 0.1, 38), "noon", Lw(9, 5))
    add("floor", L(10), F(HOME + V(0, 0, 0.4), 1.6, 8.6, 20, 2.0, 48), "noon", Lw(10, 3))
    add("edge", 46.45, F(HOME + V(1.6, 0, 0.35), 0.5, 4.4, 35, 2.0, 40), "noon", Lw(10, 13))
    add("weight", L(11), F(DEMO + V(0, -2.6, 0.2), 2.6, 6.8, 8, 0.2, 42), "noon", Lw(11, 4))
    add("saaf", 51.35, F(DEMO + V(-0.9, -2.6, 0.6), 2.4, 9.0, 10, 0.4, 46), "noon", Lw(11, 14))
    add("paisa", L(12), F(HERO_O + V(-0.3, 0, 0.5), 2.35, 5.8, 10, 0.2, 38), dusk, Lw(12, 4))
    add("cars", L(13), F(MOD + V(0.5, 0, 0.9), 1.6, 16.0, 14, 3.6, 40), "noon", Lw(13, 3))
    add("closewipe", 57.85, F(MOD + V(3.4, 0, -0.25), 1.7, 5.6, 40, 0.8, 40), "noon", Lw(13, 7))
    add("dance", L(14), F(FRIEND_O + V(0.4, 0, 0.6), 2.2, 6.4, 20, 0.3, 40), "noon", Lw(14, 2))
    add("back", Lw(14, 7) - 0.05, F(TR + V(1.6, 0, 0.0), 2.6, 11.0, 30, 1.0, 48), punch=None)
    shots = []
    he, ha, hf = OPEN
    h0 = (he - (ha - he) * 0.10, ha, hf * 1.12)
    h1 = (he + (ha - he) * 0.16 * 0.05, ha, hf)
    for i, (name, t0, fr, light, punch) in enumerate(S):
        t1 = S[i + 1][1] if i + 1 < len(S) else END
        extra = None
        if name == "back":
            extra = [(END - 1.6, *F(HERO_O + V(0.5, 0, 0.2), 2.3, 8.6, 26, 0.6, 44)), (END - 0.45, *h0), (END + 0.24, *h1)]
        shots.append(cam2(name, t0, t1, fr, light, punch, extra=extra))
    return shots


SHOTS = build_shots()
ZONE = {}
for z, names in {"tram": "open sketch glass tramwide squint wipehand headout patent hansi jhaadu agar stare paisa back",
                 "street": "friend pochha rival danda accident agree dance",
                 "road": "storm eyes dhadaam popout", "office": "boss novalue", "lab": "ruko patti weight saaf",
                 "home": "floor edge", "mod": "cars closewipe"}.items():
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

def tram_scene(m, t, n):
    snowy = n in ("open", "sketch", "glass", "tramwide", "squint", "wipehand", "headout", "patent", "hansi", "paisa", "back", "agar", "stare")
    if n == "jhaadu":
        # the strange thing on its word: the rubber broom swings on the tram's glass and clears it
        ang = 0.75 * sin(7.0 * (t - FL0))
        tram(m, TR, wipe_ang=ang, snow=1.0, cleared=lambda a, b: b < 0.35 and abs(a) < 0.45)
        P(m, t, motor, MOTOR_O, yaw=pi / 2 - 0.25, nod=0.04 * sin(9 * t), expression=face(t, "happy", [(Lw(6, 10), 40, "laugh")]),
          id="motor")
        m.air.snow(m.eye, t, count=260, span=14)
        return
    if n == "back" and t < END - 1.0:
        tram(m, TR, wipe_ang=0.75 * sin(7.0 * t), snow=1.0, cleared=lambda a, b: b < 0.35 and abs(a) < 0.45)
    else:
        tram(m, TR, wipe_ang=None, snow=1.0 if snowy else 0.6)
    if snowy:
        m.air.snow(m.eye, t, count=320 if n in ("tramwide", "squint", "wipehand", "headout") else 200, span=14)
    if n in ("open", "sketch", "glass", "back") or (n == "paisa" and False):
        # the opening picture: she draws the rubber broom on paper; the motorman squints at the snowy glass
        k = 0.5 + 0.5 * sin(9 * t)
        pp = HERO_O + V(0.55, 1.62, 0.5)
        pen = pp + V(-0.1 + 0.12 * k, 0.05, 0.05 * sin(13 * t))
        P(m, t, hero, HERO_O, yaw=0.55, nod=0.22, lean=0.08, hands=[pp + V(-0.05, -0.04, -0.2), pen],
          expression=face(t, "determined" if t < 5 else "content", [(1.2, 2.3, "thinking"), (Lw(0, 10), 4.3, "sly")]), id="hero")
        paper(m, pp, R=rot(0.55) @ tilt(0.55), sketch=True)
        m.rod(pen, pen + V(0.05, 0.25, 0.04), 0.015, 44)
        P(m, t, motor, MOTOR_O, yaw=pi / 2 - 0.1, lean=0.12, nod=-0.05, hands=[MOTOR_O + V(0.45, 1.35, -0.3), MOTOR_O + V(0.45, 1.35, 0.3)],
          expression="squint" if t < 5 else "worried", id="motor")
        return
    if n == "tramwide":
        P(m, t, motor, MOTOR_O, yaw=pi / 2, lean=0.15, hands=[MOTOR_O + V(0.45, 1.35, -0.3), MOTOR_O + V(0.45, 1.35, 0.3)],
          expression=face(t, "worried", [(Lw(1, 6), 40, "confused")]), id="motor")
        P(m, t, hero, HERO_O, yaw=0.9, expression="thinking", id="hero")
        return
    if n == "squint":
        k = ease(Lw(1, 8) - 0.1, Lw(1, 8) + 0.3, t)
        P(m, t, motor, MOTOR_O, yaw=pi / 2 - 0.35, lean=0.2 + 0.1 * k, nod=-0.08 * k, turn=0.25 * sin(3 * t),
          hands=[MOTOR_O + V(0.45, 1.35, -0.3), MOTOR_O + V(0.45, 1.35, 0.3)],
          expression=face(t, "squint", [(Lw(1, 8), 40, "confused")]), id="motor")
        return
    if n == "wipehand":
        # he steps out beside the glass and wipes it with his hand
        out = ease(L(1) + 2.95, L(1) + 3.45, t)
        o = lerp(MOTOR_O, MOTOR_O + V(0.15, 0, 1.15), out)
        rub = 0.25 * sin(11 * t) * out
        hand = lerp(o + V(0.5, 1.5, 0.2), TR + V(2.85, 3.3 + rub, 0.55 + rub), out)
        P(m, t, motor, o, yaw=pi / 2 - 0.6 * out, lean=0.1, hands=[None, hand],
          expression=face(t, "tired", [(Lw(1, 15), 40, "angry")]), id="motor")
        P(m, t, hero, HERO_O, yaw=0.9, expression=face(t, "thinking", [(Lw(1, 15), 40, "sly")]), id="hero")
        return
    if n == "headout":
        # everyone does it his way: head out of the side, scraping snow off with the hand
        rub = 0.3 * sin(10 * t)
        P(m, t, motor, MOTOR_O + V(0, 0, 0.9), yaw=pi / 2 - 0.2, bank=-0.25, lean=0.15,
          hands=[None, TR + V(2.9, 3.4 + rub, 0.35)], expression=face(t, "tired", [(Lw(4, 9), 40, "squint")]), id="motor")
        return
    if n == "patent":
        show = ease(L(5) + 0.15, L(5) + 0.6, t)
        pp = HERO_O + lerp(V(0.6, 1.3, 0.4), V(0.6, 2.25, 0.75), show)
        P(m, t, hero, HERO_O, yaw=0.15, nod=-0.05, hands=[None, pp + V(-0.05, -0.15, 0)],
          expression=face(t, "happy", [(Lw(5, 2), 40, "excited")]), id="hero")
        paper(m, pp, R=rot(0.15) @ tilt(1.35), sketch=True)
        blob(m, pp + V(0.12, -0.14, 0.04), (0.07, 0.07, 0.02), 81, "#c9a227")
        return
    if n in ("hansi", "agar", "stare"):
        if n == "hansi":
            # the strange true thing: she stands proud; people laugh in the back (sky clear above)
            P(m, t, hero, HERO_O + V(-0.2, 0, 0.6), yaw=0.2, nod=0.04 * sin(4 * t), expression="smirk", id="hero")
            for i, c in enumerate(crowd[:4]):
                p = HERO_O + V(-2.5 + 0.95 * i, -0.68, -2.8 - 0.4 * (i % 2))
                P(m, t, c, p, yaw=0.1 * (1.5 - i), nod=0.15 * sin(14 * t + i), lean=-0.12, expression="laugh", id=c.name)
        elif n == "agar":
            up_ = ease(Lw(6, 12), Lw(6, 12) + 0.35, t)
            P(m, t, hero, HERO_O, yaw=0.35, turn=0.10 * sin(5 * t), nod=0.05 * sin(7 * t), lean=0.10 * up_,
              hands=[None, lerp(HERO_O + V(0.7, 1.2, 0.3), HERO_O + V(0.9, 1.95, 0.65), up_)],
              expression=face(t, "smirk", [(Lw(6, 15), 90, "sly")]), id="hero")
        else:
            end = FL_END + 0.05
            shake = 0.26 * sin(13 * t) * ease(Lw(6, 18), Lw(6, 19), t) * (1 - ease(end - 0.2, end, t))
            stop = ease(Lw(6, 17), Lw(6, 17) + 0.25, t) * (1 - ease(end - 0.05, end + 0.2, t))
            P(m, t, hero, HERO_O, yaw=0.38, turn=shake, lean=0.05 * (1 - ease(end, end + 0.3, t)),
              hands=[None, lerp(HERO_O + V(0.7, 1.2, 0.3), HERO_O + V(0.75, 2.05, 0.8), stop)],
              expression=face(t, "sly", [(end, 90, "neutral"), (end + 0.42, 90, "blink"), (end + 0.52, 90, "neutral")]), id="hero")
            k = ease(end + 0.05, end + 0.35, t)
            if k > 0.01:
                # the laughing friend slides in with her mop and stares too
                fo = HERO_O + V(2.8 - 1.45 * k, 0, 0.25)
                P(m, t, friend, fo, yaw=-0.35, expression="neutral" if t < end + 0.6 else "blink" if t < end + 0.7 else "neutral",
                  hands=[fo + V(-0.55, 1.4, 0.35), None], id="friend")
                mop(m, fo + V(-0.55, 1.4, 0.35), -0.15)
        return
    if n == "paisa":
        k = ease(Lw(12, 1), Lw(12, 1) + 0.8, t)
        pp = HERO_O + V(0.6 + 1.8 * k, 1.9 + 1.4 * k, 0.6 + 0.8 * k)
        P(m, t, hero, HERO_O, yaw=0.2, nod=0.18 * ease(Lw(12, 3), Lw(12, 4), t), hands=[None, HERO_O + V(0.6, 1.6 + 0.2 * (1 - k), 0.6)],
          expression=face(t, "sad", [(Lw(12, 4), 60, "cry")]), id="hero")
        paper(m, pp, 6 * k, sketch=True)
        # an empty open purse
        blob(m, HERO_O + V(0.65, 1.45, 0.62), (0.22, 0.16, 0.12), 81, "#8a4a24", edge=0.015)
        return


def street_scene(m, t, n):
    if n in ("friend", "pochha"):
        laugh = 1.0
        hand = FRIEND_O + V(0.7, 1.6 + 0.12 * sin(14 * t), 0.4)
        if n == "pochha":
            sw = ease(Lw(2, 6), Lw(2, 7), t)
            hand = FRIEND_O + V(0.65, 1.5, 0.5)
        P(m, t, friend, FRIEND_O, yaw=-0.15, nod=0.16 * sin(15 * t) * laugh, lean=-0.12,
          hands=[FRIEND_O + V(-0.55, 1.2, 0.35), hand], talk=talk_shape(WORDS, t, line=2),
          expression=face(t, "laugh", [(Lw(2, 3) - 0.05, Lw(2, 4), "smirk")] if n == "friend" else [(Lw(2, 7), 40, "excited")]),
          id="friend")
        if n == "pochha":
            mop(m, hand, -0.4 + 0.5 * sin(6 * t) * sw)
        else:
            P(m, t, hero, FRIEND_O + V(-2.1, 0, -0.6), yaw=0.55, expression="confused", id="hero")
        m.air.snow(m.eye, t, count=120, span=12)
        return
    if n in ("rival", "danda", "accident", "agree"):
        car(m, CARP, yaw=0.15, col="#b3222f")
        wag = 0.0
        hands = [None, RIVAL_POS + V(0.75, 2.2 + 0.1 * sin(5 * t), 0.45)]
        if n == "danda":
            wag = sin(9 * t)
            hands = [None, RIVAL_POS + V(0.55 + 0.25 * wag, 2.2, 0.6)]
        if n == "accident":
            k = ease(Lw(3, 11) - 0.1, Lw(3, 11) + 0.2, t)
            hands = [RIVAL_POS + V(-0.6, 1.8 + 0.8 * k, 0.4), RIVAL_POS + V(0.6, 1.8 + 0.8 * k, 0.4)]
        P(m, t, rival, RIVAL_POS, yaw=-0.05, turn=0.12 * sin(1.3 * t), lean=-0.06, hands=hands,
          talk=talk_shape(WORDS, t, line=3),
          expression=face(t, "smirk", [(Lw(3, 8), Lw(3, 11), "sly"), (Lw(3, 11), 40, "scared")]) if n != "agree" else "smirk",
          id="rival")
        if n == "danda":
            tip = hands[1]
            m.rod(tip, tip + V(0.25 * wag, 0.9, 0.05), 0.03, 44)
        if n in ("rival", "agree"):
            for i, c in enumerate(crowd[:5]):
                x, z = [(-1.4, -1.5), (1.4, -1.5), (-0.75, -0.3), (0.8, -0.3), (2.1, -0.6)][i]
                p = RIVAL_POS + V(x + 0.6, 0, z)
                cheer = n == "agree" and t > Lw(4, 3) - 0.2
                P(m, t, c, p, yaw=-0.15 * (x), nod=(0.12 * sin(10 * t + i) if cheer else 0.05 * sin(3 * t + i)),
                  hands=[p + V(-0.5, 2.8 + 0.12 * sin(12 * t + i), 0), p + V(0.5, 2.8 + 0.12 * sin(12 * t + i + 1), 0)]
                  if cheer else None, expression="happy" if cheer else ("thinking" if i % 2 else "neutral"), id=c.name)
        m.air.snow(m.eye, t, count=100, span=12)
        return
    if n == "dance":
        # the friend sees a wiper dancing on a car's glass, like her mop
        car(m, FRIEND_O + V(-2.2, 0, -1.8), yaw=0.6, col="#2b4aa6", modern=True, wipe=0.8 * sin(8 * t))
        k = ease(Lw(14, 2), Lw(14, 2) + 0.4, t)
        P(m, t, friend, FRIEND_O, yaw=-0.55 + 0.3 * k, nod=0.12 * sin(14 * t) * k,
          hands=[FRIEND_O + V(-0.5, 1.4, 0.4), FRIEND_O + V(0.6, 1.5 + 0.4 * k, 0.45)],
          expression=face(t, "shock", [(Lw(14, 2), 60, "laugh")]), id="friend")
        mop(m, FRIEND_O + V(0.6, 1.5 + 0.4 * k, 0.45), 0.6 * sin(8 * t) * k)
        return


def road_scene(m, t, n):
    m.air.snow(m.eye, t, count=650, span=13)
    if n in ("storm", "eyes"):
        x = -3.0 + 0.9 * (t - L(7))
        o = ROAD + V(x, 0, 0) if n == "storm" else CAR_O
        seat = car(m, o, yaw=0.0, col="#b3222f")
        P(m, t, rival, seat + V(0, 0, 0.7), yaw=pi / 2 - 0.3, bank=-0.38, lean=0.1, nod=-0.08,
          hands=[o + V(0.1, 1.68, 0.15), o + V(0.3, 2.1, 0.9)],
          expression=face(t, "squint", [(Lw(7, 11) - 0.1, 60, "scared")]) if n == "eyes" else "determined", id="rival")
        return
    if n in ("dhadaam", "popout"):
        hit = Lw(8, 1)
        if t < hit:
            u = (t - L(8)) / max(0.1, hit - L(8))
            o = ROAD + V(2.2 + 3.0 * u, 0, 0)
            seat = car(m, o, yaw=0.0)
            P(m, t, rival, seat + V(0, 0, 0.55), yaw=pi / 2 - 0.3, bank=-0.3, lean=0.1, expression="scared", id="rival")
        else:
            o = ROAD + V(5.4, 0, 0)
            car(m, o, yaw=0.12, pitch=-0.22, col="#b3222f")
            age = sat((t - hit) / 0.9)
            if age < 1:
                m.air.powder(ROAD + V(7.0, 1.2, 0), age, 1.6)
            m.uniforms["flash"] = 0.5 * gesture(t, hit, hit + 0.25)
            # he pops out of the bank, covered in snow
            k = ease(hit + 0.5, hit + 1.1, t) if n == "popout" else 0.0
            if n == "popout":
                hd, HD = P(m, t, rival, ROAD + V(7.2, -2.0 + 1.6 * k, 0.9), yaw=-0.1, nod=0.1 * sin(6 * t),
                           expression=face(t, "shock", [(hit + 1.4, 60, "tired")]), id="rival")
                if hd is not None:
                    blob(m, hd + HD @ V(0, 0.72, 0.05), (0.42, 0.22, 0.4), 81, C_SNOW, HD)
                    for i in range(4):
                        blob(m, hd + HD @ V(-0.3 + 0.2 * i, -0.2 + 0.1 * (i % 2), 0.58), (0.08, 0.07, 0.03), 81, C_SNOW, HD)
        return


def office_scene(m, t, n):
    stamp = ease(Lw(5, 9) - 0.1, Lw(5, 9) + 0.05, t)
    hand = lerp(BOSS_O + V(0.7, 2.4, 0.8), BOSS_O + V(0.65, 1.4, 1.0), stamp)
    if t > Lw(5, 9) + 0.25:
        hand = BOSS_O + V(0.75, 2.2 + 0.1 * sin(6 * t), 0.8)
    P(m, t, boss, BOSS_O, yaw=0.0, nod=0.12 if n == "boss" else -0.05, lean=0.08,
      hands=[BOSS_O + V(-0.4, 1.4, 1.0), hand], expression=face(t, "thinking", [(Lw(5, 7), Lw(5, 9), "squint"),
                                                                                    (Lw(5, 9), 40, "angry")]), id="boss")
    m.box(hand + V(0, -0.15, 0), V(0.18, 0.3, 0.18), 44)
    letter(m, BOSS_O + V(-0.1, 1.33, 1.05), a=0.1, stamp=sat((t - Lw(5, 9)) / 0.15))
    if n == "novalue":
        P(m, t, crowd[1], OFFICE + V(-3.2, 0, 0.6), yaw=0.4, nod=0.14 * sin(13 * t) * (t > Lw(5, 10)),
          expression=face(t, "smirk", [(Lw(5, 10), 40, "laugh")]), id="C2")


def lab_scene(m, t, n):
    if n in ("ruko", "patti"):
        hp = LAB + V(-1.2, 0, 0.8)
        lift = ease(L(9) + 0.3, L(9) + 0.8, t)
        strip = hp + V(0.7, 1.6 + 0.6 * lift, 0.45)
        P(m, t, hero, hp, yaw=0.3, turn=turn(t, L(9), L(9) + 0.4, -0.4, 0.15), nod=0.05 * sin(5 * t),
          hands=[strip + V(-0.4, 0, 0), strip + V(0.35, 0, 0)],
          expression=face(t, "shock", [(Lw(9, 2), 40, "confused"), (Lw(9, 5), 40, "thinking")]), id="hero")
        blob(m, strip, (0.55, 0.05, 0.06), 81, C_RUB, edge=0.012)
        snow_on_glass(m, DEMO + V(0, 0, 0.0), 2.2, 1.8, V(0, 0, 1), 1.0, 9)
        return
    if n in ("weight", "saaf"):
        piv = DEMO + V(0, 0.95, 0.06)
        go = ease(Lw(11, 11), Lw(11, 11) + 0.2, t)
        ang = (0.9 * sin(6.0 * (t - Lw(11, 11)))) * go if n == "saaf" else -0.2 + 0.1 * sin(2 * t)
        tip = wiper(m, piv, ang, 1.7, out=V(0, 0, 1))
        # the weight that presses the blade on the glass (glows on its word)
        wt = piv + V(0, 0.18, 0.12)
        glow = gesture(t, Lw(11, 4) - 0.1, Lw(11, 4) + 1.0)
        blob(m, wt, (0.17 + 0.05 * glow, 0.17 + 0.05 * glow, 0.17 + 0.05 * glow), 81, "#e0b43a" if glow < 0.3 else "#ffd75e", edge=0.015)
        m.rod(piv, wt, 0.02, 48)
        if n == "weight":
            for i in range(3):
                y = 0.35 - 0.25 * i
                a = DEMO + V(0.95 + 0.0, y, 0.42)
                tube(m, [a, a + V(-0.0, 0, -0.3)], 0.03, 81, "#e23a6a")
        swept = sat((t - Lw(11, 11)) / 0.6) if n == "saaf" else 0.0
        snow_on_glass(m, DEMO, 2.2, 1.8, V(0, 0, 1), 1.0, 9, cleared=(lambda a, b: True) if swept > 0.99 else
                      (lambda a, b: (b > -0.5 + 1.0 * (1 - swept)) and swept > 0) if swept > 0 else None)
        hp = LAB + V(-1.2, 0, 0.7)
        turnh = ease(Lw(11, 11) - 0.1, Lw(11, 11) + 0.2, t) if n == "saaf" else 0.0
        P(m, t, hero, hp, yaw=0.45, nod=0.05 * sin(6 * t),
          hands=[None, hp + V(0.75, 2.0 + 0.25 * sin(12 * t) * turnh, 0.2)] if n == "saaf" else [None, hp + V(0.7, 1.6, 0.5)],
          expression=face(t, "content", [(Lw(11, 14) - 0.1, 60, "excited")]) if n == "saaf" else face(t, "thinking", [(Lw(11, 4), 60, "smirk")]),
          id="hero")
        if n == "saaf" and t > Lw(11, 14) - 0.1:
            m.uniforms["glint"] = 0.7 * gesture(t, Lw(11, 14), Lw(11, 14) + 0.8)
        return


def home_scene(m, t, n):
    u = sat((t - L(10)) / (L(11) - L(10)))
    x = -2.6 + 4.4 * u
    o = HOME + V(x, 0, 0.2)
    base = o + V(1.35, 0.06, 0.15)
    hand = o + V(0.55, 1.45, 0.25)
    P(m, t, girl, o, yaw=pi / 2 - 0.5, lean=0.15, hands=[hand, hand + V(0.1, 0.25, -0.1)],
      expression=face(t, "content", [(Lw(10, 3), Lw(10, 3) + 1.4, "happy"), (Lw(10, 13), 60, "smirk")]), id="girl")
    squeegee(m, hand + V(0.1, 0, 0), base)
    # water: a wet film behind nothing, a wave of drops pushed ahead of the blade
    rng = np.random.default_rng(2)
    for i in range(40):
        a, b = rng.uniform(0.1, 2.6), rng.uniform(-0.9, 0.9)
        p = base + V(a, -0.035, b)
        near = a < 0.35
        r = (0.11 if near else 0.08) * rng.uniform(0.7, 1.2)
        blob(m, p + V(0, 0, 0), (r, 0.025, r), 81, "#9fd6f0")
    for i in range(12):
        b = -0.45 + 0.08 * i
        blob(m, base + V(0.1, -0.03, b), (0.08, 0.04, 0.07), 81, "#7cc4e8")


def mod_scene(m, t, n):
    cols = ["#b3222f", "#f2c21c", "#2b4aa6", "#ffffff"]
    for i, x in enumerate((-6.5, -1.8, 2.9, 7.6)):
        o = MOD + V(x, 0, 0.2 + 0.9 * (i % 2) - 0.45)
        car(m, o, yaw=0.0, col=cols[i], modern=True, wipe=0.8 * sin(7 * t))
    if n == "closewipe":
        P(m, t, crowd[2], MOD + V(1.0, 0, 2.6), yaw=-0.6, expression=face(t, "happy", [(Lw(13, 7), 60, "laugh")]),
          hands=[None, MOD + V(1.6, 2.6, 2.9)], id="C3")
    else:
        P(m, t, crowd[4], MOD + V(0.6, 0, 3.2), yaw=0.3, expression="excited",
          hands=[MOD + V(0.0, 2.7, 3.4), MOD + V(1.2, 2.7, 3.4)], id="C5")
    m.air.snow(m.eye, t, count=80, span=12)


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "tram")
    {"tram": tram_scene, "street": street_scene, "road": road_scene, "office": office_scene, "lab": lab_scene,
     "home": home_scene, "mod": mod_scene}[z](m, t, n)


CUES = [
    (0.15, "click"), (Lw(0, 2), "pass"), (Lw(0, 7), "click"), (Lw(0, 11), "chime"),
    (Lw(1, 6), "wind"), (Lw(1, 8), "click"), (Lw(1, 15), "pass"),
    (Lw(2, 3), "click"), (Lw(2, 7), "pass"), (Lw(3, 3), "thump"), (Lw(3, 8), "click"), (Lw(3, 11), "crack"),
    (Lw(4, 3), "chime"), (Lw(4, 9), "wind"), (Lw(5, 2), "chime"), (Lw(5, 6), "click"), (Lw(5, 9), "thump"),
    (Lw(6, 4), "click"), (Lw(6, 7), "pass"), (Lw(6, 19), "thump"), (FL_END + 0.1, "click"),
    (L(7), "wind"), (Lw(7, 4), "rumble"), (Lw(7, 11), "wind"), (Lw(8, 1), "thump"), (Lw(8, 1) + 0.05, "crack"),
    (Lw(8, 4), "pass"), (Lw(9, 0), "chime"), (Lw(9, 5), "click"), (Lw(10, 3), "pass"), (Lw(10, 13), "click"),
    (Lw(11, 4), "chime"), (Lw(11, 11), "pass"), (Lw(11, 14), "chime"), (Lw(12, 4), "thump"),
    (Lw(13, 3), "pass"), (Lw(13, 7), "chime"), (Lw(14, 2), "click"), (Lw(14, 9), "chime"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=("PATENT", "TRAM", "NO VALUE"))

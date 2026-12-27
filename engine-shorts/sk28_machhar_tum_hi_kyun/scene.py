"""Sachchi Kahaani #28 (Aisa Kyun? #1): Machhar sirf tumhe hi kyun kaatta hai?
Animation engine + our bean cast. Built from sk27's scene.py (F(), cam2(), face(), sbox(), eyes())."""

import json
from math import pi, sin, cos, atan2
from pathlib import Path

import numpy as np

from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube, put, ring, LEG
from engine.core import V, ease, lerp, rot, roll, tilt, sat, unit, roundmesh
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


ROOM = V(0, 0, 0)          # the bedroom at night, five friends on floor mattresses
BALC = V(90, 0, 0)         # balcony with the blue bucket
KIT = V(-90, 0, 0)         # the tiffin joke (kitchen wall)
CLOSE = V(0, 0, 90)        # close-up table for the bucket water (top view)

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#6cc04a", hair="sidepart", haircol="#1f1716", buttons="", collar="", tall=0.96, fat=1.0)
joker = B("Joker", "#f2c21c", hair="curly", haircol="#3a2414", buttons="", collar="", tall=0.86, fat=1.22)
pinky = B("Pinky", "#e23a6a", hair="bun", haircol="#1f1716", glasses=True, earrings=True, buttons="", collar="", tall=0.92, fat=0.88)
baldy = B("Baldy", "#7d3fb5", hair="bald", mustache="walrus", beardcol="#2a1d16", buttons="", collar="", tall=1.06, fat=1.0)
sikh = B("Turban", "#ff7a1a", hat="turban", hatcol="#2a5fd0", beard="full", beardcol="#1f1716", buttons="", collar="", tall=1.0, fat=1.1)
CAST = (hero, joker, pinky, baldy, sikh)

INK = "#24242c"


# ---------------------------------------------------------------- helpers
def sbox(m, pos, size, col, R=np.eye(3), edge=0.012, e=0.22):
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(22, 16)
    b = np.sign(q) * np.abs(q) ** e
    nn = unit(np.sign(q) * np.abs(q) ** (2 - e) / size) @ R.T
    put(m, (b * size) @ R.T + pos, 81, col, edge, n=nn)


def eyes(m, c, R, s=1.0, look=0.0, blink=False, lash=False):
    for x in (-0.09, 0.09):
        e = c + R @ V(x * s, 0, 0)
        blob(m, e, (0.07 * s, 0.085 * s if not blink else 0.012 * s, 0.03 * s), 81, "#fdfcf6", R, 0.008)
        if not blink:
            blob(m, e + R @ V(0.025 * s * look, -0.01, 0.025 * s), (0.032 * s, 0.038 * s, 0.01 * s), 81, "#16161c", R)
        if lash:
            for k in (-1, 0, 1):
                a = e + R @ V((0.05 * k + 0.02 * np.sign(x)) * s, 0.085 * s, 0.01 * s)
                tube(m, [a, a + R @ V(0.025 * k * s + 0.02 * np.sign(x) * s, 0.06 * s, 0)], 0.008 * s, 81, "#16161c")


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


P = pose


# ---------------------------------------------------------------- the mosquito (the star)
def mozzie(m, c, t, R=np.eye(3), s=1.0, hat=False, bow=False, lens=False, look=0.0, blink=False, flap=True, belly=0.0,
           sad=False, card=False):
    """cartoon Aedes mosquito facing R's +z: striped body, big eyes, long nose, six legs, fast wings.
    hat = detective cap, bow = pink bow + lashes (she is female), lens = magnifying glass, belly = 0..1 round tummy."""
    body = "#2c2c36"
    w = sin(60 * t) if flap else 0.3
    # abdomen behind (toward -z), striped
    ab = c + R @ V(0, -0.05 * s, -0.42 * s)
    blob(m, ab, ((0.17 + 0.09 * belly) * s, (0.15 + 0.08 * belly) * s, 0.34 * s), 81, body, R, 0.012)
    for k in range(3):
        blob(m, ab + R @ V(0, 0.0, (-0.18 + 0.15 * k) * s), ((0.175 + 0.09 * belly) * s, (0.155 + 0.08 * belly) * s, 0.025 * s), 81,
             "#f4f4f6", R)
    # thorax and head
    blob(m, c, (0.16 * s, 0.16 * s, 0.17 * s), 81, body, R, 0.012)
    hd = c + R @ V(0, 0.12 * s, 0.22 * s)
    blob(m, hd, (0.15 * s, 0.14 * s, 0.13 * s), 81, body, R, 0.012)
    eyes(m, hd + R @ V(0, 0.04 * s, 0.11 * s), R, 1.25 * s, look=look, blink=blink, lash=bow)
    # the long nose
    tube(m, [hd + R @ V(0, -0.06 * s, 0.11 * s), hd + R @ V(0, -0.2 * s, 0.42 * s)], 0.014 * s, 81, "#3a3a44", 0.006)
    # six legs
    for side in (-1, 1):
        for k, z in enumerate((0.08, 0.0, -0.08)):
            a = c + R @ V(side * 0.12 * s, -0.08 * s, z * s)
            kn = a + R @ V(side * 0.28 * s, 0.1 * s, (z * 1.5 + 0.08 * (1 - k)) * s)
            ft = kn + R @ V(side * 0.12 * s, -0.42 * s, (0.05 - 0.05 * k) * s)
            tube(m, [a, kn, ft], 0.012 * s, 81, body)
    # wings (pale blue, fast flap)
    for side in (-1, 1):
        Rw = R @ roll(side * (0.35 + 0.55 * w)) @ tilt(0.25)
        blob(m, c + R @ V(side * 0.08 * s, 0.14 * s, -0.12 * s) + Rw @ V(side * 0.26 * s, 0.02 * s, -0.08 * s),
             (0.26 * s, 0.02 * s, 0.11 * s), 81, "#cfe6f7", Rw, 0.006)
    if hat:   # detective cap
        blob(m, hd + R @ V(0, 0.12 * s, 0), (0.15 * s, 0.09 * s, 0.15 * s), 81, "#8a5a2a", R, 0.01)
        blob(m, hd + R @ V(0, 0.08 * s, 0.07 * s), (0.17 * s, 0.02 * s, 0.17 * s), 81, "#6a4220", R, 0.008)
    if bow:
        for sx in (-1, 1):
            blob(m, hd + R @ V(sx * 0.08 * s, 0.16 * s, -0.02 * s), (0.08 * s, 0.05 * s, 0.03 * s), 81, "#ff5aa8", R @ roll(sx * 0.4), 0.008)
        blob(m, hd + R @ V(0, 0.16 * s, -0.02 * s), (0.035 * s,) * 3, 81, "#e0307f", R)
    if lens:  # magnifying glass held out front
        lc = c + R @ V(0.3 * s, 0.05 * s, 0.38 * s)
        a = np.linspace(0, 2 * pi, 25)
        tube(m, [lc + R @ V(0.13 * s * cos(u), 0.13 * s * sin(u), 0) for u in a], 0.018 * s, 81, "#c9a227", 0.006)
        blob(m, lc, (0.12 * s, 0.12 * s, 0.008 * s), 81, "#dff1ff", R)
        tube(m, [lc + R @ V(0, -0.13 * s, 0), lc + R @ V(-0.05 * s, -0.33 * s, -0.05 * s)], 0.022 * s, 81, "#6a4220", 0.006)
    if card:  # a little card with the hero's photo (green face)
        cc = c + R @ V(-0.05 * s, -0.36 * s, 0.42 * s)
        sbox(m, cc, (0.16 * s, 0.2 * s, 0.01 * s), "#fbf6e8", R, 0.006, e=0.3)
        blob(m, cc + R @ V(0, 0.04 * s, 0.012 * s), (0.07 * s, 0.07 * s, 0.01 * s), 81, "#6cc04a", R)
        blob(m, cc + R @ V(0, 0.09 * s, 0.014 * s), (0.065 * s, 0.025 * s, 0.01 * s), 81, "#1f1716", R)
        tube(m, [cc + R @ V(-0.1 * s, -0.1 * s, 0.012 * s), cc + R @ V(0.1 * s, -0.1 * s, 0.012 * s)], 0.008 * s, 81, INK)


def fly_path(t, a, b, t0, t1, wob=0.25):
    u = ease(t0, t1, t)
    p = lerp(a, b, u) + V(wob * sin(5.1 * t), wob * 0.6 * sin(7.3 * t + 1), wob * 0.5 * cos(4.2 * t))
    d = unit(b - a + V(1e-4, 0, 0))
    return p, rot(atan2(float(d[0]), float(d[2])) + 0.3 * sin(3 * t))


# ---------------------------------------------------------------- props
def slipper(m, c, R=np.eye(3), col="#2a7bd8"):
    sbox(m, c, (0.17, 0.035, 0.38), "#f2e6c8", R, 0.01, e=0.35)
    sbox(m, c + R @ V(0, -0.035, 0), (0.18, 0.02, 0.4), col, R, 0.008, e=0.35)
    tube(m, [c + R @ V(-0.15, 0.02, 0.12), c + R @ V(0, 0.1, 0.18), c + R @ V(0.15, 0.02, 0.12)], 0.03, 81, col, 0.008)


def puff(m, p, r, col="#e8eef5"):
    blob(m, p, (r, r * 0.8, r * 0.8), 81, col, edge=0.008)


def wavy(m, a, t, h=1.8, col="#8fd14f", ph=0.0, r=0.035):
    pts = [a + V(0.18 * sin(5 * k / 10 * 2 + 4 * t + ph), h * k / 10, 0) for k in range(11)]
    tube(m, pts, r, 81, col)


def halo(m, c, rad, col, R=np.eye(3), r=0.03, n=33):
    a = np.linspace(0, 2 * pi, n)
    tube(m, [c + R @ V(rad * cos(u), rad * sin(u), 0) for u in a], r, 81, col)


def bucket(m, c, water=True):
    tube(m, [c + V(0, 0.15, 0), c + V(0, 1.05, 0)], 0.62, 81, "#2f6fd8", 0.014)
    halo(m, c + V(0, 1.18, 0), 0.62, "#2559b8", tilt(pi / 2), 0.05)
    if water:
        blob(m, c + V(0, 1.12, 0), (0.6, 0.05, 0.6), 81, "#58b8e8")
    a = np.linspace(0, pi, 13)
    tube(m, [c + V(0.6 * cos(u), 1.2 + 0.45 * sin(u), 0) for u in a], 0.025, 81, "#9aa0aa")


def eggs(m, c, n, s=1.0):
    rng = np.random.default_rng(5)
    for i in range(n):
        x, z = rng.uniform(-0.38, 0.38), rng.uniform(-0.38, 0.38)
        blob(m, c + V(x * s, 0.03, z * s), (0.022 * s, 0.018 * s, 0.05 * s), 81, "#16161c", rot(rng.uniform(0, 3)))


def larva(m, p, t, i, s=1.0):
    pts = [p + V(0.04 * s * sin(9 * t + i + k), -0.05 * s * k, 0) for k in range(5)]
    tube(m, pts, 0.025 * s, 81, "#3a3a44")
    eyes(m, pts[0] + V(0, 0.03 * s, 0.02 * s), np.eye(3), 0.35 * s, blink=(int(t * 3 + i) % 7 == 0))


def tiffin(m, c, open_top=True):
    for k in range(3):
        tube(m, [c + V(0, 0.05 + 0.75 * k, 0), c + V(0, 0.72 + 0.75 * k, 0)], 0.95, 81, "#c8ccd4", 0.012)
        halo(m, c + V(0, 0.73 + 0.75 * k, 0), 0.97, "#9aa0aa", tilt(pi / 2), 0.04)
    for sx in (-1, 1):
        tube(m, [c + V(sx * 1.0, 0.4, 0), c + V(sx * 1.08, 2.3, 0), c + V(sx * 1.08, 3.0, 0)], 0.05, 81, "#9aa0aa")
    tube(m, [c + V(-1.08, 3.0, 0), c + V(-0.6, 3.5, 0), c + V(0.6, 3.5, 0), c + V(1.08, 3.0, 0)], 0.06, 81, "#9aa0aa")


def flower(m, c, R=np.eye(3)):
    tube(m, [c, c + R @ V(0, 0.45, 0)], 0.018, 81, "#3b8a3a")
    top = c + R @ V(0, 0.5, 0)
    for k in range(6):
        a = 2 * pi * k / 6
        blob(m, top + R @ V(0.08 * cos(a), 0.0, 0.08 * sin(a)), (0.07, 0.03, 0.07), 81, "#ff4f6a", R)
    blob(m, top + R @ V(0, 0.02, 0), (0.05, 0.04, 0.05), 81, "#f6c337", R)


def lamp(m, c, on=True):
    tube(m, [c, c + V(0, 0.9, 0)], 0.04, 81, "#6a4220")
    blob(m, c + V(0, 1.05, 0), (0.32, 0.25, 0.32), 81, "#ffd27a" if on else "#b9a27a", edge=0.01)


# ---------------------------------------------------------------- worlds
WALL_ROOM = "#7a78c4"     # soft blue bedroom wall (night, still bright)


def room(m, o):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), "#d8b88a", edge=0.0, e=0.4)       # floor
    sbox(m, o + V(0, 7, -4.8), (13, 7, 0.2), WALL_ROOM, edge=0.0, e=0.4)          # back wall
    for sx in (-1, 1):
        sbox(m, o + V(sx * 7.5, 7, 2), (0.2, 7, 8), "#6c69b4", edge=0.0, e=0.4)
    # window with the night sky and the moon
    sbox(m, o + V(2.6, 4.3, -4.55), (1.3, 1.1, 0.06), "#1d2a52", edge=0.012, e=0.3)
    for p, q in ((V(1.3, 3.2, -4.5), V(1.3, 5.4, -4.5)), (V(3.9, 3.2, -4.5), V(3.9, 5.4, -4.5)), (V(2.6, 3.2, -4.5), V(2.6, 5.4, -4.5)),
                 (V(1.3, 3.2, -4.5), V(3.9, 3.2, -4.5)), (V(1.3, 5.4, -4.5), V(3.9, 5.4, -4.5))):
        tube(m, [o + p, o + q], 0.06, 81, "#f2efe6")
    blob(m, o + V(3.3, 4.9, -4.45), (0.22, 0.22, 0.03), 81, "#fff3c0")
    # a shelf and a poster (bright colours)
    sbox(m, o + V(-3.0, 4.6, -4.5), (0.9, 0.65, 0.04), "#ffcc33", edge=0.01, e=0.3)
    blob(m, o + V(-3.0, 4.6, -4.44), (0.35, 0.35, 0.02), 81, "#e5262f")
    sbox(m, o + V(-5.2, 3.3, -4.4), (1.0, 0.06, 0.3), "#8a5a2a", edge=0.01)
    for i, col in enumerate(("#e23a6a", "#2a7bd8", "#3b8a3a")):
        sbox(m, o + V(-5.7 + 0.35 * i, 3.65, -4.4), (0.13, 0.3, 0.22), col, edge=0.008)
    lamp(m, o + V(4.6, 0, -3.2))
    # five floor mattresses
    for i, x in enumerate(MATX):
        sbox(m, o + V(x, 0.12, MZ - 0.55), (0.62, 0.12, 1.95), ["#f4f1ea", "#ffe2a8", "#f4f1ea", "#d9ecff", "#ffe2a8"][i], edge=0.01, e=0.35)


def balcony(m, o):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), "#c98f5a", edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, -4.8), (13, 7, 0.2), "#f2b38a", edge=0.0, e=0.4)
    m.box(o + V(-3.2, 2.4, -4.62), V(1.8, 4.8, 0.12), 44)                           # the door
    for x in np.arange(-6, 6.1, 0.6):                                               # railing on the side
        tube(m, [o + V(6.0, 0, x - 1), o + V(6.0, 2.2, x - 1)], 0.04, 81, "#3a3d44")
    tube(m, [o + V(6.0, 2.2, -7), o + V(6.0, 2.2, 5)], 0.07, 81, "#3a3d44")
    for i, x in enumerate((-5.2, 3.6, 4.6)):                                        # plant pots
        p = o + V(x, 0, -3.8)
        tube(m, [p + V(0, 0.1, 0), p + V(0, 0.8, 0)], 0.42, 81, "#b5562e", 0.012)
        blob(m, p + V(0, 1.4, 0), (0.6, 0.6, 0.5), 81, ["#3b7a45", "#4a9a3a", "#2f6a3a"][i], edge=0.012)
    # a clothes line with a towel and a shirt
    tube(m, [o + V(-6, 4.2, -2.5), o + V(6, 4.2, -2.5)], 0.02, 81, "#f4f4f6")
    sbox(m, o + V(-1.2, 3.6, -2.5), (0.5, 0.6, 0.02), "#ff5aa8", edge=0.008)
    sbox(m, o + V(1.0, 3.7, -2.5), (0.45, 0.5, 0.02), "#2a9fd8", edge=0.008)


def kitchen(m, o):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), "#e8d9b8", edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, -4.8), (13, 7, 0.2), "#ffd84a", edge=0.0, e=0.4)
    sbox(m, o + V(0, 1.0, -3.6), (5, 1.0, 0.9), "#3b7a45", edge=0.012)            # counter
    for i in range(4):                                                              # steel plates on a rack
        halo(m, o + V(-3 + 0.8 * i, 4.4, -4.5), 0.32, "#c8ccd4", np.eye(3), 0.05)
        blob(m, o + V(-3 + 0.8 * i, 4.4, -4.55), (0.3, 0.3, 0.02), 81, "#dfe2e8")


def close_set(m, o):
    sbox(m, o + V(0, -0.02, 0), (8, 0.04, 8), "#c98f5a", edge=0.0, e=0.4)
    sbox(m, o + V(0, 5, -3.0), (8, 5, 0.2), "#f2b38a", edge=0.0, e=0.4)


def world(m):
    a = np.linspace(-200, 200, 161)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    room(m, ROOM)
    balcony(m, BALC)
    kitchen(m, KIT)
    close_set(m, CLOSE)


# ---------------------------------------------------------------- places
MATX = (-2.6, -1.3, 0.0, 1.3, 2.6)
MZ = 0.8                                   # hip line of the sleepers (heads toward +z, ~1.65 further)
SLEEP = {"Baldy": MATX[0], "Joker": MATX[1], "Hero": MATX[2], "Pinky": MATX[3], "Turban": MATX[4]}
HEAD_Z = MZ + 1.62
HHEAD = ROOM + V(0, 0.78, HEAD_Z)          # hero's head (about)
JHEAD = ROOM + V(MATX[1], 0.78, HEAD_Z)
BUCK = BALC + V(1.2, 0, 0.6)
GRAVE = BALC + V(-1.0, 0, 0.8)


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


OPEN = F(ROOM + V(-0.4, 0, HEAD_Z - 0.4), 0.85, 7.6, 34, 1.9, 46)
NIGHT = "dusk"


def build_shots():
    S = []
    add = lambda name, t0, fr, light=NIGHT, punch=None: S.append((name, t0, fr, light, punch))
    add("room", 0.0, OPEN, NIGHT, Lw(0, 9))
    add("mozzie", Lw(0, 9) - 0.06, F(HHEAD + V(0.6, 1.6, -0.6), 0.0, 2.6, 18, 0.2, 38), NIGHT, Lw(0, 11))
    add("hero", Lw(0, 12) - 0.06, F(HHEAD, 0.25, 4.6, 8, 1.8, 38), NIGHT, Lw(0, 15))
    add("joke", L(1) - 0.04, F(JHEAD + V(0.2, 0.6, -0.6), 0.6, 6.0, -12, 1.0, 40), NIGHT, Lw(1, 4))
    add("galat", Lw(1, 6) - 0.05, F(HHEAD + V(-0.6, 1.5, 0.2), 0.0, 2.5, -10, 0.1, 38), NIGHT, Lw(1, 10))
    add("detective", L(2) - 0.04, F(ROOM + V(-4.2, 2.8, 0.0), 0.0, 2.6, 25, 0.1, 38), NIGHT, Lw(2, 3))
    add("breath", Lw(2, 5) - 0.05, F(ROOM + V(-0.5, 1.5, HEAD_Z - 0.5), 0.0, 6.8, 8, 1.2, 44), NIGHT, Lw(2, 10))
    add("smell", L(3) - 0.04, F(HHEAD + V(0, 0.6, 0), 0.0, 4.8, 18, 1.2, 40), NIGHT, Lw(3, 3))
    add("nahaye", Lw(3, 4) - 0.05, F(ROOM + V(0.5, 0.8, HEAD_Z), 0.0, 7.4, 6, 1.6, 40), NIGHT, Lw(3, 8))
    add("skin", L(4) - 0.04, F(HHEAD + V(0.12, 0.35, 0.1), 0.0, 4.6, 10, 0.8, 38), NIGHT, Lw(4, 8))
    add("years", Lw(4, 11) - 0.05, F(ROOM + V(-0.8, 2.0, HEAD_Z - 1.4), 0.0, 8.6, 8, 0.6, 44), NIGHT, Lw(4, 13))
    add("vip", Lw(4, 16) - 0.05, F(HHEAD + V(0, 0.9, 0), 0.0, 5.0, 4, 0.8, 40), NIGHT, Lw(4, 19))
    add("heat", L(5) - 0.04, F(HHEAD + V(0, 0.4, -0.3), 0.0, 5.4, -10, 1.6, 40), NIGHT, Lw(5, 5))
    add("lock", Lw(5, 6) - 0.05, F(HHEAD + V(0, 0.1, 0), 0.0, 3.2, 0, 0.9, 36), NIGHT, Lw(5, 7))
    add("bite", L(6) - 0.04, F(HHEAD + V(0.12, 0.1, -0.2), 0.0, 4.6, 18, 1.4, 38), NIGHT, Lw(6, 1))
    add("slipper", Lw(6, 2) - 0.05, F(ROOM + V(-0.65, 0.9, HEAD_Z - 0.2), 0.0, 6.2, -6, 1.6, 42), NIGHT, Lw(6, 5))
    add("escape", Lw(6, 6) - 0.05, F(ROOM + V(-0.75, 1.1, HEAD_Z - 0.2), 0.0, 6.4, -8, 0.9, 42), NIGHT, Lw(6, 10))
    add("allq", L(7) - 0.04, F(ROOM + V(0, 1.3, HEAD_Z - 0.8), 0.0, 6.4, 6, 0.6, 40), NIGHT, Lw(7, 4))
    add("detq", Lw(7, 10) - 0.05, F(ROOM + V(0.4, 1.6, HEAD_Z - 0.8), 0.0, 5.0, 10, 0.4, 40), NIGHT, Lw(7, 11))
    add("agar", Lw(7, 14) - 0.05, F(ROOM + V(0, 2.25, HEAD_Z - 0.8), 0.0, 5.6, 6, 0.0, 40), NIGHT, Lw(7, 17))
    add("stare", Lw(7, 19) - 0.05, F(ROOM + V(0.2, 2.45, HEAD_Z - 0.8), 0.0, 6.6, 4, -0.2, 42), NIGHT, None)
    add("asli", L(8) - 0.04, F(ROOM + V(-4.2, 2.8, 0.0), 0.0, 2.3, 10, 0.1, 38), NIGHT, Lw(8, 6))
    add("eggs", Lw(8, 9) - 0.05, F(ROOM + V(-4.2, 2.8, 0.0), 0.1, 3.4, -18, 0.2, 40), NIGHT, Lw(8, 13))
    add("mother", L(9) - 0.04, F(KIT + V(-0.25, 2.85, 0.15), 0.0, 5.0, 52, 0.5, 40), "noon", Lw(9, 2))
    add("tiffin", Lw(9, 6) - 0.05, F(KIT + V(0, 2.0, 0.0), 0.0, 8.2, 8, 0.6, 44), "noon", Lw(9, 12))
    add("balcony", L(10) - 0.04, F(BUCK, 1.3, 7.2, -18, 1.6, 44), "dawn", Lw(10, 5))
    add("eggs100", Lw(10, 7) - 0.05, F(CLOSE + V(0, 1.12, 0.0), 0.0, 3.0, 4, 2.6, 40), "dawn", Lw(10, 8))
    add("return", L(11) - 0.04, F(HHEAD + V(0, 0.9, -0.6), 0.0, 5.6, 14, 0.8, 40), NIGHT, Lw(11, 2))
    add("smack2", Lw(11, 3) - 0.05, F(HHEAD + V(0, 1.0, -0.6), 0.0, 4.0, -12, 0.3, 38), NIGHT, Lw(11, 3))
    add("win", Lw(11, 8) - 0.05, F(ROOM + V(0, 1.6, HEAD_Z - 0.6), 0.0, 10.4, 4, 1.2, 44), NIGHT, Lw(11, 10))
    add("funeral", L(12) - 0.04, F(GRAVE + V(0, 0, -0.5), 1.6, 9.6, 8, 1.4, 44), "noon", Lw(12, 3))
    add("phool", Lw(12, 4) - 0.05, F(GRAVE + V(0, 1.05, 0), 0.0, 3.0, 6, 1.3, 38), "noon", Lw(12, 6))
    add("bucket2", L(13) - 0.04, F(BUCK, 1.2, 6.0, -22, 1.4, 42), "dusk", Lw(13, 3))
    add("grow", Lw(13, 4) - 0.05, F(CLOSE + V(0, 1.4, 0.0), 0.0, 2.9, 6, 1.3, 40), "dusk", Lw(13, 5))
    add("night", L(14) - 0.04, F(ROOM + V(0.4, 0, HEAD_Z - 0.4), 0.85, 7.6, -34, 1.9, 46), "night", Lw(14, 3))
    add("window", Lw(14, 5) - 0.05, F(ROOM + V(2.6, 4.3, -4.5), 0.0, 4.4, 4, -0.4, 40), "night", Lw(14, 5) + 0.5)
    add("mummy", Lw(14, 6) - 0.05, F(HHEAD + V(0.3, 0.3, 0.2), 0.0, 4.6, 14, 0.8, 40), "night", None)
    add("card", Lw(14, 7) - 0.05, F(ROOM + V(-4.2, 2.62, 0.3), 0.0, 2.5, 6, 0.35, 38), "night", Lw(14, 10))
    add("back", Le(14, 12) - 0.12, OPEN, NIGHT, None)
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


FL_END = Le(7, 20)          # "karna."
BEAT0 = 38.48
BEAT1 = L(8)


# ---------------------------------------------------------------- acting
def sleeper(m, t, spec, x, expr="tired", sit=0.0, hands=None, turn=0.0, nod=0.0, talk=0, blanket=None, bob=0.0, lean_extra=0.0):
    """lying on a floor mattress, head toward +z (camera side); sit 0..1 sits him up."""
    c = ROOM + V(x, 0, MZ)
    hip = c + V(0, 0.55 + 0.05 * sit, 0)
    tall = LEG * spec.tall
    o = hip - V(0, tall, 0)
    lean = lerp(-1.45, -0.12, sit) + lean_extra
    feet = [(c + V(0.25 * d, 0.14, -1.35 + 0.25 * sit), None) for d in (-1, 1)]
    ph = sum(map(ord, spec.name)) % 5
    if hands is None:
        hands = [c + V(0.42 * d, 0.62 + 0.05 * sin(1.8 * t + ph) + 0.6 * sit, 0.15 + 0.3 * sit) for d in (1, -1)]
    head, H = P(m, t, spec, o, yaw=pi, lean=lean, feet=feet, hands=hands, turn=pi + turn, nod=nod, talk=talk,
                bob=0.025 * sin(1.8 * t + ph) + bob, expression=expr, id=spec.name)
    blob(m, V(head[0], 0.32, head[2] + 0.05), (0.7, 0.16, 0.42), 81, "#fbfbf7", edge=0.01)       # pillow
    col = blanket or {"Hero": "#2a7bd8", "Joker": "#e5262f", "Pinky": "#3b8a3a", "Baldy": "#f6c337", "Turban": "#7d3fb5"}[spec.name]
    blob(m, c + V(0, 0.42 - 0.1 * sit, -0.75 - 0.2 * sit), (0.72, 0.28, 1.15), 81, col, edge=0.012)
    return head, H


def all_sleep(m, t, skip=(), exprs=None):
    exprs = exprs or {}
    out = {}
    for sp in CAST:
        if sp.name in skip:
            continue
        out[sp.name] = sleeper(m, t, sp, SLEEP[sp.name], exprs.get(sp.name, "tired"))
    return out


def room_scene(m, t, n):
    if n in ("room", "back"):
        all_sleep(m, t)
        # the mosquito comes in through the window and heads for the hero
        if n == "room":
            p, R = fly_path(t, ROOM + V(2.6, 4.2, -4.2), HHEAD + V(0.5, 1.4, -0.2), 0.0, 2.4, 0.3)
        else:
            p, R = fly_path(t, HHEAD + V(0.5, 1.4, -0.2), ROOM + V(2.6, 4.2, -4.2), n_start("back"), END, 0.3)
        mozzie(m, p, t, R, 1.0)
        return
    if n == "mozzie":
        all_sleep(m, t)
        p, R = fly_path(t, HHEAD + V(1.6, 1.8, -1.2), HHEAD + V(0.5, 1.5, -0.5), n_start(n), n_start(n) + 1.0, 0.08)
        mozzie(m, p, t, rot(-0.4), 1.0, look=-0.5)
        return
    if n == "hero":
        all_sleep(m, t, skip=("Hero",))
        ex = face(t, "tired", [(Lw(0, 15) - 0.1, 90, "confused")])
        sleeper(m, t, hero, SLEEP["Hero"], ex)
        a = 1.6 * (t - n_start(n))
        mozzie(m, HHEAD + V(0.85 * cos(a), 0.95 + 0.1 * sin(3 * a), 0.4 * sin(a)), t, rot(a + pi / 2), 0.85, look=-0.8)
        return
    if n == "joke":
        all_sleep(m, t, skip=("Joker",))
        sit = ease(L(1), L(1) + 0.4, t)
        sleeper(m, t, joker, SLEEP["Joker"], face(t, "laugh", [(Lw(1, 2), Lw(1, 6), "laugh"), (Lw(1, 6), 90, "smirk")]), sit=sit,
                talk=talk_shape(WORDS, t, line=1) if Lw(1, 2) <= t < Lw(1, 6) else 0, turn=0.25, nod=0.08 * sin(10 * t))
        # a red candy (sweet) pops up beside him on "meetha"
        k = ease(Lw(1, 4) - 0.1, Lw(1, 4) + 0.2, t)
        if k > 0.02:
            cc = JHEAD + V(0.9, 0.9, 0.2)
            blob(m, cc, (0.22 * k, 0.16 * k, 0.16 * k), 81, "#ff4f6a", edge=0.01)
            for sx in (-1, 1):
                blob(m, cc + V(sx * 0.27 * k, 0, 0), (0.1 * k, 0.12 * k, 0.04 * k), 81, "#ff9ab0", rot(pi / 2), 0.008)
        return
    if n == "galat":
        all_sleep(m, t)
        shake = 0.45 * sin(14 * t) * ease(Lw(1, 6), Lw(1, 6) + 0.3, t) * (1 - ease(Lw(1, 6) + 1.2, Lw(1, 6) + 1.5, t))
        p = HHEAD + V(-0.6, 1.5, 0.2)
        mozzie(m, p + V(0, 0.04 * sin(9 * t), 0), t, rot(0.15 + shake * 0.5), 1.0, look=shake)
        return
    if n in ("detective", "asli", "eggs"):
        # close-up "studio": the mosquito on the shelf with the books behind her
        p = ROOM + V(-4.2, 2.8, 0.0) + V(0, 0.05 * sin(7 * t), 0)
        if n == "detective":
            k = ease(L(2), Lw(2, 3), t)
            mozzie(m, p, t, rot(0.35), 1.0, hat=k > 0.3, lens=k > 0.6, look=0.3 * sin(2 * t))
        elif n == "asli":
            off = ease(Lw(8, 4), Lw(8, 6), t)
            mozzie(m, p, t, rot(0.2), 1.0, hat=off < 0.5, bow=off >= 0.5, look=0.2)
            if 0.02 < off < 0.98:      # the cap flies off
                blob(m, p + V(0.3 * off, 0.4 + 0.8 * off, 0.2), (0.15, 0.09, 0.15), 81, "#8a5a2a", rot(5 * off), 0.01)
        else:
            mozzie(m, p, t, rot(-0.25), 1.0, bow=True, look=-0.3)
            # a thought cloud with eggs in it
            k = ease(Lw(8, 9), Lw(8, 13), t)
            cc = p + V(-0.55, 0.75, 0.0)
            blob(m, cc, (0.55 * k + 0.01, 0.35 * k + 0.01, 0.05), 81, "#fbfbf7", edge=0.012)
            for i in range(5):
                if k > 0.2 * i:
                    blob(m, cc + V(-0.3 + 0.15 * i, -0.02 + 0.05 * (i % 2), 0.06), (0.05, 0.07, 0.03), 81, "#f4e9c8", edge=0.006)
            for i, d in enumerate((0.25, 0.14)):
                blob(m, p + V(-0.2 - 0.12 * i, 0.32 + 0.12 * i, 0), (d * 0.4,) * 3, 81, "#fbfbf7", edge=0.008)
        # the shelf she stands on and books behind
        sbox(m, ROOM + V(-4.2, 2.35, 0.0), (1.1, 0.06, 0.45), "#8a5a2a", edge=0.01)
        for i, col in enumerate(("#e23a6a", "#2a7bd8", "#f6c337", "#3b8a3a")):
            sbox(m, ROOM + V(-4.95 + 0.25 * i, 2.75, -0.25), (0.1, 0.35, 0.18), col, edge=0.008)
        return
    if n == "breath":
        all_sleep(m, t)
        # breath puffs drift from the hero's mouth to the far mosquito, who follows them
        t0 = n_start(n)
        far = ROOM + V(-1.7, 2.7, HEAD_Z - 0.9)
        for i in range(7):
            u = ((t - t0) * 0.45 + i / 7) % 1
            puff(m, lerp(HHEAD + V(0, 0.5, 0.3), far, u) + V(0, 0.25 * sin(pi * u), 0), 0.09 + 0.05 * u)
        k = ease(Lw(2, 10), Lw(2, 11) + 0.4, t)
        p = lerp(far, far + V(0.9, -0.5, 0.3), k) + V(0, 0.06 * sin(8 * t), 0)
        mozzie(m, p, t, rot(1.0), 1.0, hat=True, lens=True, look=0.5)
        return
    if n in ("smell", "skin"):
        all_sleep(m, t, skip=("Hero",))
        sleeper(m, t, hero, SLEEP["Hero"], "tired" if n == "smell" else face(t, "content", [(Lw(4, 8), 90, "smile")]))
        for i in range(4):
            wavy(m, HHEAD + V(-0.6 + 0.4 * i, 0.4, -0.2 - 0.3 * (i % 2)), t, 1.6, "#8fd14f", i * 1.3)
        if n == "smell":
            k = ease(L(3), Lw(3, 3), t)
            p = lerp(HHEAD + V(1.6, 1.9, -0.6), HHEAD + V(0.7, 1.25, -0.2), k)
            mozzie(m, p + V(0, 0.04 * sin(9 * t), 0), t, rot(-1.2), 0.9, hat=True, look=-0.6)
        else:
            p = HHEAD + V(0.75, 1.05 + 0.05 * sin(6 * t), 0.15)
            mozzie(m, p, t, rot(-1.3), 0.9, hat=True, look=-0.7)
            if t > Lw(4, 8) - 0.1:         # little hearts
                for i in range(3):
                    u = ((t - Lw(4, 8)) * 0.8 + i / 3) % 1
                    blob(m, p + V(0.15 * (i - 1), 0.35 + 0.5 * u, 0.1), (0.06, 0.06, 0.03), 81, "#ff4f6a")
        return
    if n == "nahaye":
        all_sleep(m, t, skip=("Hero", "Pinky"))
        sleeper(m, t, hero, SLEEP["Hero"], face(t, "tired", [(Lw(3, 8), 90, "worried")]), sit=0.0, turn=0.2)
        sit = ease(Lw(3, 4), Lw(3, 4) + 0.4, t)
        ph = SLEEP["Pinky"]
        hn = ROOM + V(ph, 1.9, HEAD_Z - 0.35)           # hand pinching the nose
        sleeper(m, t, pinky, ph, face(t, "angry", [(Lw(3, 8), 90, "furious")]), sit=sit, turn=0.45,
                hands=[hn + V(0.1, 0, 0.35), ROOM + V(ph + 0.6, 1.2, MZ + 0.4)] if sit > 0.6 else None)
        for i in range(3):
            wavy(m, HHEAD + V(-0.3 + 0.3 * i, 0.4, -0.3), t, 1.3, "#8fd14f", i * 1.7)
        return
    if n == "years":
        all_sleep(m, t)
        # a wall calendar loses its pages one after another; the mosquito keeps coming back to him
        cal = ROOM + V(-1.6, 3.6, -4.5)
        sbox(m, cal, (0.6, 0.75, 0.04), "#fbfbf7", edge=0.01, e=0.3)
        sbox(m, cal + V(0, 0.6, 0.03), (0.6, 0.18, 0.03), "#e5262f", edge=0.008, e=0.3)
        for i in range(6):
            u = sat((t - n_start(n) - 0.3 * i) / 0.7)
            if 0 < u < 1:
                sbox(m, cal + V(0.8 * u, -0.1 - 1.5 * u * u, 0.1 + 0.6 * u), (0.55, 0.6, 0.01), "#f4efe2", rot(2 * u) @ roll(1.5 * u), 0.008, e=0.3)
        a = 2.4 * (t - n_start(n))
        mozzie(m, HHEAD + V(0.9 * cos(a), 1.3 + 0.1 * sin(2 * a), 0.4 * sin(a)), t, rot(a + pi / 2), 0.9, hat=True)
        return
    if n == "vip":
        all_sleep(m, t, skip=("Hero",))
        sleeper(m, t, hero, SLEEP["Hero"], face(t, "tired", [(Lw(4, 18), 90, "confused")]), turn=0.15)
        k = ease(Lw(4, 16), Lw(4, 19), t)
        sp = HHEAD + V(0, 1.4 + 0.3 * k, -0.1)
        if k > 0.03:     # a gold "VIP" card over his head
            c0 = sp + V(0, 0, 0.6)
            sbox(m, c0, (0.75 * k, 0.32 * k, 0.03), "#e5262f", edge=0.012, e=0.3)
            g = "#ffd23a"
            S_ = 0.22 * k
            for a_, b_ in (((-2.6, 1), (-2.0, -1)), ((-2.0, -1), (-1.4, 1)), ((-0.2, 1), (-0.2, -1)), ((1.3, -1), (1.3, 1))):
                tube(m, [c0 + V(a_[0] * S_, a_[1] * S_, 0.05), c0 + V(b_[0] * S_, b_[1] * S_, 0.05)], 0.05 * k, 81, g)
            tube(m, [c0 + V(1.3 * S_, S_, 0.05), c0 + V(2.2 * S_, 0.85 * S_, 0.05), c0 + V(2.4 * S_, 0.3 * S_, 0.05),
                     c0 + V(2.1 * S_, -0.05 * S_, 0.05), c0 + V(1.3 * S_, -0.05 * S_, 0.05)], 0.05 * k, 81, g)
        for i in range(6 if k > 0.05 else 0):
            a = 2 * pi * i / 6 + 2 * t
            blob(m, sp + V(0.8 * cos(a), 0.35 * sin(a), 0.2), (0.06 * k, 0.06 * k, 0.06 * k), 81, "#ffd23a")
        mozzie(m, HHEAD + V(-0.85, 1.2 + 0.05 * sin(7 * t), 0.2), t, rot(0.9), 0.9, hat=True, look=0.5)
        return
    if n in ("heat", "lock"):
        all_sleep(m, t, skip=("Hero",))
        sleeper(m, t, hero, SLEEP["Hero"], "tired")
        if n == "heat":
            for i in range(4):
                u = ((t - L(5)) * 0.9 + i / 4) % 1
                halo(m, HHEAD + V(0, 0.1, 0.1), 0.6 + 1.1 * u, ["#ff7a1a", "#e5262f", "#ffb43a", "#ff4f2a"][i], np.eye(3), 0.04 * (1 - u) + 0.01)
            mozzie(m, HHEAD + V(1.15, 1.0 + 0.05 * sin(6 * t), 0.3), t, rot(-1.4), 0.9, hat=True, look=-0.6)
        else:
            k = ease(Lw(5, 6), Lw(5, 7) + 0.1, t)
            c = HHEAD + V(0, 0.05, 0.75)
            r = lerp(1.0, 0.45, k)
            halo(m, c, r, "#e5262f", np.eye(3), 0.035)
            halo(m, c, r * 0.5, "#e5262f", np.eye(3), 0.025)
            for a in range(4):
                d = V(cos(a * pi / 2), sin(a * pi / 2), 0)
                tube(m, [c + d * r * 0.6, c + d * r * 1.25], 0.03, 81, "#e5262f")
        return
    if n == "bite":
        all_sleep(m, t, skip=("Hero",))
        ex = face(t, "tired", [(Lw(6, 1), 90, "shock")])
        sleeper(m, t, hero, SLEEP["Hero"], ex, sit=0.3 * ease(Lw(6, 1), Lw(6, 1) + 0.3, t))
        k = ease(L(6), Lw(6, 1), t)
        p = lerp(HHEAD + V(1.1, 1.2, 0.1), HHEAD + V(0.85, 0.3, 0.05), k)
        mozzie(m, p, t, rot(-1.2) @ tilt(0.5 * k), 0.9, hat=True, look=-0.6)
        if t > Lw(6, 1):
            for i in range(5):      # "ouch" sparks
                a = 2 * pi * i / 5
                tube(m, [HHEAD + V(0.5, 0.5, 0.4) + V(0.2 * cos(a), 0.2 * sin(a), 0), HHEAD + V(0.5, 0.5, 0.4) + V(0.4 * cos(a), 0.4 * sin(a), 0)],
                     0.025, 81, "#ffd23a")
        return
    if n in ("slipper", "escape"):
        all_sleep(m, t, skip=("Hero", "Joker"))
        tc = Lw(6, 5)
        # hero sits up and swings the slipper; it lands on the sleeping friend's face
        sit = ease(Lw(6, 2), Lw(6, 2) + 0.35, t) if n == "slipper" else 1.0
        u = ease(Lw(6, 3), tc - 0.05, t)
        hc = ROOM + V(0, 0.0, MZ)
        hand = lerp(hc + V(0.5, 1.4, 0.5), hc + V(0.35, 2.7, 0.2), ease(Lw(6, 3), Lw(6, 4), t))
        hand = lerp(hand, JHEAD + V(0.3, 0.45, 0.25), ease(Lw(6, 4) + 0.2, tc - 0.05, t))
        hx = face(t, "angry", [(tc, tc + 0.7, "shock"), (tc + 0.7, 90, "scared")]) if n == "slipper" else face(t, "scared", [(Lw(6, 10), 90, "worried")])
        sleeper(m, t, hero, SLEEP["Hero"], hx, sit=sit, turn=0.6 if n == "slipper" else 0.3,
                hands=[hand if t < tc + 0.3 else hc + V(0.3, 1.5, 0.6), hc + V(-0.4, 1.3, 0.4)])
        if t < tc + 0.3:
            slipper(m, hand + V(-0.1, 0.05, 0.1), rot(0.4) @ roll(1.2 * u))
        else:
            if n == "slipper":
                slipper(m, JHEAD + V(0.0, 0.45, 0.42), rot(0.2) @ tilt(-1.3))     # lands on his face
            else:
                slipper(m, ROOM + V(MATX[1] + 0.55, 0.3, HEAD_Z - 0.2), rot(0.9))   # fallen on the mattress
        jsit = ease(Lw(6, 9), Lw(6, 9) + 0.35, t) if n == "escape" else 0.0
        jx = face(t, "tired", [(tc, tc + 0.5, "shock")]) if n == "slipper" else face(t, "angry", [(Lw(6, 10), 90, "furious")])
        jh, _ = sleeper(m, t, joker, SLEEP["Joker"], jx, sit=jsit, turn=-0.3 * jsit)
        if n == "escape":
            if jsit > 0.5:      # a red slipper mark on his face
                slipper(m, jh + V(0.15, 0.5, 0.35), rot(0.1) @ tilt(-0.4), col="#e5262f")
            p, R = fly_path(t, HHEAD + V(-0.2, 1.4, 0.4), ROOM + V(2.4, 3.8, -2.0), n_start(n), n_start(n) + 1.6, 0.2)
            mozzie(m, p, t, R, 0.9, hat=True, look=0.4)
            if t > tc:
                for i in range(4):
                    a = 2 * pi * i / 4 + 4 * t
                    blob(m, jh + V(0.5 * cos(a), 0.75, 0.5 * sin(a)), (0.06, 0.06, 0.06), 81, "#ffd23a")
        else:
            if t < tc:
                mozzie(m, JHEAD + V(0.15, 0.75, 0.45) + V(0.4 * ease(tc - 0.3, tc, t), 0.5 * ease(tc - 0.3, tc, t), 0), t, rot(0.3), 0.8, hat=True)
            else:
                mozzie(m, JHEAD + V(0.6, 1.4, 0.4) + V(0.3 * (t - tc), 0.2 * (t - tc), 0), t, rot(0.6), 0.8, hat=True, look=0.6)
        return
    if n in ("allq", "detq", "agar", "stare"):
        all_sleep(m, t, skip=("Hero",))
        hc = ROOM + V(0, 0, MZ)
        hip = hc + V(0, 0.6, 0)
        if n == "allq":
            sleeper(m, t, hero, 0.0, face(t, "happy", [(Lw(7, 4), 90, "excited")]), sit=1.0, turn=0.1 * sin(3 * t),
                    hands=[hip + V(-0.7, 1.1 + 0.15 * abs(sin(4 * t)), 0.7), hip + V(0.7, 1.1 + 0.15 * abs(sin(4 * t + 1)), 0.7)])
            k = ease(Lw(7, 4) - 0.1, Lw(7, 5), t)        # a big question mark pops up
            if k > 0.02:
                q = hip + V(0.72, 2.45, 0.5)
                a = np.linspace(pi * 1.1, -pi * 0.45, 12)
                tube(m, [q + V(0.25 * k * cos(u), 0.3 * k + 0.25 * k * sin(u), 0) for u in a] + [q + V(0, -0.1 * k, 0)], 0.07 * k, 81, "#ffd23a", 0.01)
                blob(m, q + V(0, -0.38 * k, 0), (0.08 * k,) * 3, 81, "#ffd23a", edge=0.01)
            return
        if n == "detq":
            sleeper(m, t, hero, 0.0, face(t, "excited", [(Lw(7, 11), 90, "laugh")]), sit=1.0, turn=0.25)
            k = ease(Lw(7, 10), Lw(7, 11), t)
            mozzie(m, lerp(hip + V(1.8, 2.6, 0.6), hip + V(0.9, 1.6, 0.6), k), t, rot(-0.6), 1.0, hat=True, lens=True, look=-0.4)
            return
        if n == "agar":
            up_ = ease(Lw(7, 14), Lw(7, 14) + 0.35, t)
            shake = 0.3 * sin(13 * t) * ease(Lw(7, 18), Lw(7, 19), t)
            sleeper(m, t, hero, 0.0, face(t, "smirk", [(Lw(7, 16), 90, "sly")]), sit=1.0, turn=shake, lean_extra=0.18 * up_,
                    hands=[None, hip + V(0.7, 0.9 + 0.5 * up_, 0.7)])
            return
        end = FL_END + 0.05
        shake = 0.26 * sin(13 * t) * (1 - ease(end - 0.15, end, t))
        sleeper(m, t, hero, 0.0, face(t, "sly", [(end, 90, "neutral"), (end + 0.55, end + 0.65, "blink")]), sit=1.0, turn=shake)
        k = ease(end + 0.05, end + 0.45, t)
        if k > 0.01:     # the detective mosquito slides in and stares too
            bl = end + 0.8 < t < end + 0.9
            mozzie(m, hip + V(2.15 - 1.1 * k, 1.75, 0.9), t, np.eye(3), 0.9, hat=True, blink=bl, look=0.0)
        return
    if n in ("return", "smack2", "win"):
        all_sleep(m, t, skip=("Hero",))
        hc = ROOM + V(0, 0, MZ)
        hip = hc + V(0, 0.6, 0)
        if n == "return":
            sleeper(m, t, hero, 0.0, face(t, "determined", [(Lw(11, 2), 90, "sly")]), sit=0.8, turn=0.35 * sin(1.5 * t),
                    hands=[hip + V(-0.6, 1.0, 0.6), hip + V(0.6, 1.6, 0.6)])
            slipper(m, hip + V(0.6, 1.75, 0.65), rot(0.3) @ roll(1.3))
            p, R = fly_path(t, ROOM + V(2.4, 3.6, -1.5), hip + V(-0.4, 2.2, 0.8), n_start(n), Lw(11, 3), 0.15)
            mozzie(m, p, t, R, 0.9, bow=True, belly=0.2)
            return
        if n == "smack2":
            tc = Lw(11, 3)
            u = ease(tc - 0.35, tc, t)
            target = hip + V(-0.5, 2.05, 1.0)
            hand = lerp(hip + V(0.6, 2.6, 0.6), target + V(0.1, 0.05, 0.0), u)
            sleeper(m, t, hero, 0.0, face(t, "angry", [(tc, tc + 0.6, "determined"), (tc + 0.6, 90, "excited")]), sit=1.0, turn=0.3,
                    hands=[hip + V(-0.6, 1.0, 0.6), hand])
            slipper(m, hand + V(0, 0.05, 0.1), rot(0.2) @ tilt(-1.3 * u) @ roll(0.4))
            if t < tc:
                mozzie(m, target + V(0, 0.05 * sin(9 * t), 0), t, rot(0.4), 0.8, bow=True, belly=0.2)
            else:
                # flat mosquito falls with a tiny swirl of stars
                fall = sat((t - tc - 0.3) / 0.9)
                mozzie(m, target + V(0, -1.2 * fall * fall, 0.15), t, rot(0.4) @ tilt(pi * fall), 0.8, bow=True, flap=False, blink=True)
                if t < tc + 0.25:
                    for i in range(7):
                        a = 2 * pi * i / 7
                        tube(m, [target + V(0.3 * cos(a), 0.3 * sin(a), 0.2), target + V(0.6 * cos(a), 0.6 * sin(a), 0.2)], 0.035, 81, "#ffd23a")
            return
        # win: the hero jumps up, arms high; the friends sleep on
        jump = 0.4 * abs(sin(6 * (t - Lw(11, 8))))
        o = hc + V(0, jump, 0.6)
        h = hipof(hero, o)
        P(m, t, hero, o, yaw=0.0, hands=[h + V(-0.6, 2.2, 0.2), h + V(0.6, 2.3, 0.2)],
          expression=face(t, "excited", [(Lw(11, 10), 90, "laugh")]), id="Hero")
        slipper(m, h + V(0.65, 2.45, 0.25), rot(0.2) @ roll(1.4))
        blob(m, ROOM + V(0, 0.32, MZ + 1.7), (0.7, 0.16, 0.42), 81, "#fbfbf7", edge=0.01)
        blob(m, ROOM + V(0, 0.32, MZ - 0.75), (0.72, 0.18, 1.15), 81, "#2a7bd8", edge=0.012)
        return
    if n == "card":
        p = ROOM + V(-4.2, 2.8, 0.0) + V(0, 0.03 * sin(7 * t), 0)
        mozzie(m, p, t, np.eye(3), 1.0, card=True, look=0.0, blink=(Lw(14, 11) < t < Lw(14, 11) + 0.1))
        sbox(m, ROOM + V(-4.2, 2.35, 0.0), (1.1, 0.06, 0.45), "#8a5a2a", edge=0.01)
        return
    if n in ("night", "window", "mummy"):
        if n == "night":
            all_sleep(m, t)
            return
        if n == "window":
            # a hundred pairs of eyes in the dark window, blinking
            rng = np.random.default_rng(9)
            k = ease(Lw(14, 5), Lw(14, 5) + 0.8, t)
            nn = int(48 * k)
            for i in range(nn):
                x, y = rng.uniform(-1.15, 1.15), rng.uniform(-0.95, 0.95)
                bl = (int(t * 4 + i * 0.37) % 11) == 0
                eyes(m, ROOM + V(2.6 + x, 4.3 + y, -4.45), np.eye(3), 0.7, look=0.4 * sin(t + i), blink=bl)
            return
        all_sleep(m, t, skip=("Hero",))
        sleeper(m, t, hero, SLEEP["Hero"], face(t, "tired", [(Lw(14, 6) + 0.1, 90, "shock")]),
                sit=0.35 * ease(Lw(14, 6), Lw(14, 6) + 0.3, t))
        mozzie(m, HHEAD + V(0.6, 0.95 + 0.04 * sin(8 * t), 0.35), t, rot(-0.5), 0.75, card=True, look=-0.3)
        for i, d in enumerate((V(1.25, 1.35, -0.1), V(0.1, 1.55, -0.25), V(1.0, 0.6, 0.0))):
            mozzie(m, HHEAD + d + V(0, 0.05 * sin(7 * t + i), 0), t, rot(-0.6 - 0.3 * i), 0.55, look=-0.5)
        return


def kitchen_scene(m, t, n):
    o = KIT
    if n == "mother":
        # mother-to-be: round tummy, bow, hearts
        p = o + V(0, 2.9, 0.4) + V(0, 0.05 * sin(6 * t), 0)
        mozzie(m, p, t, rot(-0.05), 1.0, bow=True, belly=1.3 * ease(L(9), Lw(9, 2), t), look=0.3)
        for i in range(4):
            u = ((t - L(9)) * 0.7 + i / 4) % 1
            blob(m, p + V(-0.4 + 0.25 * i, 0.4 + 0.6 * u, 0.1), (0.06, 0.06, 0.03), 81, "#ff4f6a")
        sbox(m, o + V(0, 2.35, 0.4), (1.0, 0.06, 0.5), "#8a5a2a", edge=0.01)
        return
    # tiffin: the hero stands inside a giant steel tiffin, baby mosquitoes with spoons around
    tc = o + V(0, 0, 0.0)
    tiffin(m, tc)
    P(m, t, hero, tc, yaw=0.0, nod=0.05 * sin(4 * t), expression=face(t, "worried", [(Lw(9, 12), 90, "scared")]), id="Hero",
      hands=[tc + V(-0.7, 2.6, 0.7), tc + V(0.7, 2.6, 0.7)])
    for i, d in enumerate((V(-1.7, 3.0, 0.4), V(1.6, 3.4, 0.3), V(1.4, 1.6, 0.9))):
        p = tc + d + V(0, 0.08 * sin(6 * t + i), 0)
        mozzie(m, p, t, rot(pi / 2 * (-1 if d[0] > 0 else 1)), 0.6, look=0.3)
        tube(m, [p + V(0.12, -0.05, 0.2), p + V(0.2, 0.25, 0.3)], 0.02, 81, "#c8ccd4")       # a little spoon
        blob(m, p + V(0.2, 0.3, 0.3), (0.05, 0.03, 0.06), 81, "#c8ccd4")
    mozzie(m, tc + V(-1.4, 1.5, 0.9) + V(0, 0.05 * sin(5 * t), 0), t, rot(0.8), 0.8, bow=True, belly=0.6)


def balcony_scene(m, t, n):
    if n in ("balcony", "bucket2"):
        bucket(m, BUCK)
        if n == "balcony":
            k = ease(L(10), Lw(10, 5), t)
            p = lerp(BUCK + V(-2.4, 2.6, 1.2), BUCK + V(0, 1.45, 0), k)
            mozzie(m, p, t, rot(1.0 - 1.0 * k), 0.9, bow=True, belly=0.6 * (1 - k * 0.5))
            if t > Lw(10, 5):
                eggs(m, BUCK + V(0, 1.15, 0), int(min(40, (t - Lw(10, 5)) * 40)), 1.0)
        else:
            for i in range(9):
                larva(m, BUCK + V(-0.4 + 0.1 * i, 1.12, 0.3 * sin(i * 2.1)), t, i, 1.3)
            k = ease(Lw(13, 3) - 0.2, Lw(13, 3) + 0.3, t)
            if k > 0.02:
                m.box(BUCK + V(0, 2.25, 0.3), V(0.9 * k + 0.01, 0.42 * k + 0.01, 0.06), 51)     # "100"
        return
    # funeral on the balcony: a tiny grave in a flower pot (a little stone), two friends very serious
    pot = GRAVE
    tube(m, [pot + V(0, 0.1, 0), pot + V(0, 0.85, 0)], 0.5, 81, "#b5562e", 0.012)
    blob(m, pot + V(0, 0.9, 0), (0.45, 0.08, 0.45), 81, "#5a3a22")
    blob(m, pot + V(0, 0.95, 0.05), (0.18, 0.06, 0.1), 81, "#6a4428", edge=0.008)                   # the little mound
    sbox(m, pot + V(0, 1.08, -0.1), (0.1, 0.12, 0.025), "#9aa0aa", edge=0.008, e=0.3)              # tiny stone
    if n == "funeral":
        for sp, x in ((pinky, -0.95), (baldy, 0.95)):
            o = pot + V(x, 0, -0.7)
            h = hipof(sp, o)
            P(m, t, sp, o, yaw=-0.35 * np.sign(x), nod=0.35, hands=[h + V(-0.15, 0.35, 0.5), h + V(0.15, 0.35, 0.5)],
              expression=face(t, "sad", [(Lw(12, 3), 90, "cry")]), id=sp.name)
        o = pot + V(0, 0, -1.6)
        P(m, t, hero, o, yaw=0.0, nod=0.2, expression=face(t, "neutral", [(Lw(12, 3), 90, "sad")]), id="Hero",
          hands=[hipof(hero, o) + V(-0.2, 0.4, 0.5), hipof(hero, o) + V(0.2, 0.4, 0.5)])
        slipper(m, hipof(hero, o) + V(0.5, 0.3, 0.45), rot(0.3) @ roll(1.4))
        return
    k = ease(Lw(12, 4), Lw(12, 6), t)
    hand = lerp(pot + V(0.9, 1.8, 0.2), pot + V(0.12, 1.15, 0.15), k)
    blob(m, hand, (0.16, 0.16, 0.16), 81, pinky.body, edge=0.012)
    tube(m, [hand + V(0.1, 0.05, 0), hand + V(1.6, 0.5, 0)], 0.17, 81, pinky.body, 0.012)
    flower(m, hand + V(-0.05, -0.05, 0.05), roll(1.2 * (1 - k) + 0.25))


def close_scene(m, t, n):
    c = CLOSE + V(0, 1.12, 0)
    bucket(m, CLOSE)
    if n == "eggs100":
        eggs(m, c, 40 + int(sat((t - Lw(10, 7)) / 0.6) * 30), 1.0)
        k = ease(Lw(10, 7), Lw(10, 8), t)
        m.box(c + V(0, 0.55, -0.1), V(0.7 * k + 0.01, 0.32 * k + 0.01, 0.05), 51)          # "100"
        return
    # grow: wigglers turn into baby mosquitoes that rise out of the water
    for i in range(6):
        u = sat((t - Lw(13, 4) - 0.15 * i) / 1.0)
        a = 2 * pi * i / 6
        p = c + V(0.3 * cos(a), 0.05 + 1.0 * u, 0.3 * sin(a))
        if u < 0.15:
            larva(m, p + V(0, 0.15, 0), t, i, 1.0)
        else:
            mozzie(m, p, t, rot(a + 0.4), 0.35 + 0.15 * u, look=0.3 * sin(t + i))


ZONE = {}
for z, names in {"room": "room mozzie hero joke galat detective breath smell nahaye skin years vip heat lock bite slipper escape "
                         "allq detq agar stare asli eggs return smack2 win night window mummy card back",
                 "kit": "mother tiffin",
                 "balc": "balcony bucket2 funeral phool",
                 "close": "eggs100 grow"}.items():
    for nm in names.split():
        ZONE[nm] = z

_STARTS = {}


def n_start(n):
    if n not in _STARTS:
        _STARTS[n] = [s.start for s in SHOTS if s.name == n][0]
    return _STARTS[n]


def animate(m, t):
    n = SHOT(t)
    {"room": room_scene, "kit": kitchen_scene, "balc": balcony_scene, "close": close_scene}[ZONE[n]](m, t, n)


CUES = [
    (0.2, "pass"), (Lw(0, 9), "pass"), (Lw(0, 15), "click"), (Lw(1, 4), "chime"), (Lw(1, 6), "thump"),
    (Lw(2, 3), "chime"), (Lw(2, 10), "pass"), (Lw(3, 3), "pass"), (Lw(3, 8), "click"), (Lw(4, 8), "chime"),
    (Lw(4, 13), "pass"), (Lw(4, 19), "chime"), (Lw(5, 5), "rumble"), (Lw(5, 7), "click"), (Lw(6, 1), "click"),
    (Lw(6, 5), "crack"), (Lw(6, 5) + 0.05, "thump"), (Lw(6, 10), "pass"), (Lw(7, 4), "chime"), (Lw(7, 11), "pass"),
    (Lw(7, 18), "pass"), (FL_END + 0.1, "click"), (L(8), "pass"), (Lw(8, 6), "chime"), (Lw(8, 13), "click"),
    (Lw(9, 2), "chime"), (Lw(9, 12), "thump"), (Lw(10, 5), "pass"), (Lw(10, 8), "click"), (Lw(11, 2), "pass"),
    (Lw(11, 3), "crack"), (Lw(11, 3) + 0.05, "thump"), (Lw(11, 10), "chime"), (Lw(12, 6), "click"), (Lw(13, 3), "pass"),
    (Lw(13, 5), "chime"), (Lw(14, 5), "rumble"), (Lw(14, 10), "thump"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES, signs=("BUZZ", "VIP", "100"))

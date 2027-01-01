"""Sachchi Kahaani #33 (Aisa Kyun? #6): Gola khaate hi sir mein dard kyun hota hai? (why does a cold gola give you a headache? brain freeze)
Animation engine + our bean cast. Built from sk32's scene.py (F(), cam2(), face(), sbox(), eyes(), brain(), clipboard(), stopwatch(), shot name
from the renderer). New: gola() (ice-ball on a stick), cart() (gola cart with syrup bottles), icecube(), dryer() (hair dryer with hot air),
mound() (a tiny grave), bill() (a bill stuck on the forehead), pain() (red pain burst), cold puffs, envelope(), mouth room (palate with blood
pipes that narrow and open, teeth, tongue, nerve cable), the nerve as a running postman, the brain's clerk who writes the wrong address."""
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


def stopwatch(m, c, t, run=True, R=np.eye(3), s=1.0):
    blob(m, c, (0.2 * s, 0.2 * s, 0.06 * s), 81, "#fbfbf7", R, 0.01)
    halo(m, c, 0.2 * s, "#e5262f", R, 0.03 * s, 25)
    blob(m, c + R @ V(0, 0.25 * s, 0), (0.05 * s, 0.05 * s, 0.05 * s), 81, "#e5262f", R)
    a = (6 * t if run else 1.0)
    tube(m, [c + R @ V(0, 0, 0.065 * s), c + R @ V(0.15 * s * sin(a), 0.15 * s * cos(a), 0.065 * s)], 0.015 * s, 81, INK)

def room(m, o, floor, wall, side, zb=-4.8):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), floor, edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, zb), (13, 7, 0.2), wall, edge=0.0, e=0.4)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 7.5, 7, 2), (0.2, 7, 8), side, edge=0.0, e=0.4)



ST = V(0, 0, 0)            # street with the gola cart
MO = V(60, 0, 0)           # inside the mouth
BRR = V(0, 0, 60)          # brain room

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#2fb8e0", hair="curly", haircol="#1f1716", buttons="", collar="", tall=0.95, fat=0.98)
heroF = B("HeroF", "#2fb8e0", hair="spiky", haircol="#1f1716", buttons="", collar="", tall=0.95, fat=0.98)   # after the hair dryer
dost = B("Dost", "#ffc928", hat="peaked", hatcol="#e5262f", buttons="", collar="", tall=0.9, fat=1.2)
vend = B("Vendor", "#a8323a", hair="balding", haircol="#8a8f98", mustache="walrus", beardcol="#3a2a22", buttons="", tall=1.02, fat=1.25,
         apron="#fbfbf7")
post = B("Postman", "#3bbf5a", hat="flat", hatcol="#c8a870", buttons="", collar="", tag=True, tall=1.05, fat=0.9)
clerk = B("Clerk", "#d63a8a", hair="bun", haircol="#24140e", glasses=True, earrings=True, buttons="", collar="", tall=0.95, fat=1.0)
CAST = (hero, heroF, dost, vend, post, clerk)

GOLA = "#e5262f"      # raspberry gola (hero)
GOLA2 = "#7a4fd0"     # kala khatta gola (friend)
ICE = "#cfefff"


# ---------------------------------------------------------------- props
def gola(m, hand, k=1.0, col=GOLA, R=np.eye(3), s=1.0, eyes_on=False, blink=False):
    """ice ball on a stick held in the hand; k = how much is left (0 = bare stick)"""
    tube(m, [hand + R @ V(0, -0.3 * s, 0), hand + R @ V(0, 0.42 * s, 0)], 0.028 * s, 81, "#e8c890", 0.006)
    if k > 0.03:
        r = 0.3 * s * k ** 0.4
        c = hand + R @ V(0, 0.42 * s + r * 0.85, 0)
        blob(m, c, (r, r * 1.08, r), 81, col, R, 0.012)
        blob(m, c + R @ V(-0.3 * r, 0.35 * r, 0.6 * r), (0.35 * r, 0.3 * r, 0.2 * r), 81, mixc(col, "#ffffff", 0.55), R)   # icy shine
        for i in range(3):      # syrup drips
            a = 1.2 * i - 1.2
            blob(m, c + R @ V(0.8 * r * sin(a), -0.75 * r, 0.8 * r * cos(a) * 0.6), (0.06 * s, 0.09 * s, 0.06 * s), 81, mixc(col, "#000000", 0.15), R)
        if eyes_on:
            eyes(m, c + R @ V(0, 0.1 * r, r * 0.95), R, 2.0 * r / 0.3, blink=blink)


def icecube(m, c, s=1.0, R=np.eye(3)):
    sbox(m, c, (0.2 * s, 0.18 * s, 0.2 * s), ICE, R, 0.01, e=0.3)
    blob(m, c + R @ V(-0.08 * s, 0.08 * s, 0.19 * s), (0.06 * s, 0.03 * s, 0.01 * s), 81, "#ffffff", R)


def cart(m, c):
    """gola cart: red box on two wheels, a big ice block and syrup bottles on top, yellow sign (box 50 reads GOLA)"""
    sbox(m, c + V(0, 0.75, 0), (1.15, 0.38, 0.45), "#e23a3a", edge=0.014, e=0.3)
    sbox(m, c + V(0, 1.16, 0), (1.2, 0.04, 0.5), "#fbfbf7", edge=0.01, e=0.3)
    m.box(c + V(0, 0.78, 0.47), (1.5, 0.42, 0.04), 50, R=np.eye(3))
    for sx in (-1, 1):
        blob(m, c + V(sx * 0.85, 0.32, 0.46), (0.3, 0.3, 0.06), 81, "#3a3d44", edge=0.01)
        blob(m, c + V(sx * 0.85, 0.32, 0.5), (0.1, 0.1, 0.04), 81, "#c9ccd4")
    sbox(m, c + V(-0.55, 1.42, -0.1), (0.35, 0.22, 0.28), ICE, edge=0.01, e=0.3)
    for i, col in enumerate(("#e5262f", "#7a4fd0", "#2fa84f", "#ffb43a")):
        tube(m, [c + V(0.05 + 0.27 * i, 1.2, 0.05), c + V(0.05 + 0.27 * i, 1.62, 0.05)], 0.08, 81, col, 0.008)
        blob(m, c + V(0.05 + 0.27 * i, 1.68, 0.05), (0.05, 0.06, 0.05), 81, "#fbfbf7")
    # umbrella
    tube(m, [c + V(1.05, 1.16, -0.35), c + V(1.05, 3.9, -0.35)], 0.035, 81, "#9aa0aa")
    for i in range(8):
        a = 2 * pi * i / 8
        blob(m, c + V(1.05 + 0.9 * cos(a), 3.95 - 0.12, -0.35 + 0.9 * sin(a)), (0.55, 0.08, 0.55), 81, "#ffd23a" if i % 2 else "#e5262f")
    blob(m, c + V(1.05, 4.05, -0.35), (0.7, 0.18, 0.7), 81, "#ffd23a", edge=0.01)


def flower(m, c, R=np.eye(3), s=1.0):
    tube(m, [c, c + R @ V(0, 0.45 * s, 0)], 0.018 * s, 81, "#3b8a3a")
    top = c + R @ V(0, 0.5 * s, 0)
    for k in range(6):
        a = 2 * pi * k / 6
        blob(m, top + R @ V(0.08 * s * cos(a), 0.0, 0.08 * s * sin(a)), (0.07 * s, 0.03 * s, 0.07 * s), 81, "#ff4f6a", R)
    blob(m, top + R @ V(0, 0.02 * s, 0), (0.05 * s, 0.04 * s, 0.05 * s), 81, "#f6c337", R)


def mound(m, c, s=1.0):
    """tiny grave: brown mound, a gola stick standing in it as the headstone, a flower"""
    blob(m, c + V(0, 0.02, 0), (0.55 * s, 0.18 * s, 0.35 * s), 81, "#8a5a2a", edge=0.012)
    tube(m, [c + V(0, 0.1 * s, -0.1 * s), c + V(0, 0.75 * s, -0.1 * s)], 0.035 * s, 81, "#e8c890", 0.006)
    flower(m, c + V(0.28 * s, 0.1 * s, 0.15 * s), rot(0.3) @ roll(-0.6), 0.9 * s)


def cap(m, c, R=np.eye(3)):
    """the vendor's cloth cap (a prop, so he can take it off)"""
    blob(m, c, (0.5, 0.16, 0.5), 81, "#fbfbf7", R, 0.012)
    blob(m, c + R @ V(0, 0.08, 0), (0.45, 0.1, 0.45), 81, "#e8e2d4", R, 0.01)


def dryer(m, hand, aim, on=1.0, t=0.0):
    """hair dryer held in the hand, blowing toward aim"""
    d = unit(aim - hand - V(0, 0.35, 0))
    body = hand + V(0, 0.32, 0)
    tube(m, [hand + V(0, -0.15, 0), body], 0.08, 81, "#e86aa0", 0.01)          # handle
    tube(m, [body - d * 0.3, body + d * 0.35], 0.16, 81, "#e86aa0", 0.012)        # body
    tube(m, [body + d * 0.35, body + d * 0.55], 0.1, 81, "#3a3d44", 0.01)         # nozzle
    if on > 0.05:
        for i in range(4):
            u = (t * 3 + i / 4) % 1
            p0 = body + d * (0.6 + 0.6 * u)
            side = unit(np.cross(d, V(0, 0, 1)) + V(0, 0, 0.001))
            tube(m, [p0 + side * 0.08 * sin(9 * v + 7 * t) + d * 0.3 * v for v in np.linspace(0, 1, 6)], 0.022 * on, 81, "#ff8a3a")


def smoke(m, c, t, k):
    if k < 0.02:
        return
    for i in range(6):
        u = (t * 0.9 + i / 6) % 1
        blob(m, c + V(0.35 * sin(3 * i), 0.2 + 0.7 * u, 0.2 * cos(2 * i)), (0.16 + 0.12 * u,) * 3, 81, mixc("#9aa0aa", "#e8e2d4", u), edge=0.006)


def pain(m, c, t, k=1.0, s=0.8):
    """red pain burst on the forehead"""
    if k < 0.02:
        return
    for i in range(8):
        a = 2 * pi * i / 8 + 0.3 * sin(4 * t)
        r0, r1 = 0.18 * s, (0.42 + 0.08 * sin(12 * t + i)) * s * k
        tube(m, [c + V(r0 * cos(a), r0 * sin(a), 0), c + V(r1 * cos(a), r1 * sin(a), 0)], 0.035 * s, 81, "#e5262f" if i % 2 else "#ffb43a")
    blob(m, c, (0.13 * s * k,) * 3, 81, "#e5262f", edge=0.008)


def coldpuffs(m, c, t, k=1.0):
    for i in range(4):
        u = (t * 1.3 + i / 4) % 1
        sd = 1 if i % 2 else -1
        blob(m, c + V(sd * (0.22 + 0.45 * u), -0.08 * u + 0.05 * sin(3 * i), 0.15), ((0.035 + 0.05 * u) * k,) * 3, 81, "#bfe8ff",
             edge=0.006)


def bill(m, head, k, R=np.eye(3)):
    """a white bill stuck on the forehead (slaps on with k)"""
    if k < 0.02:
        return
    c = head + V(0, 0.32 + 0.6 * (1 - k), 0.58)
    Rb = roll(0.15) @ tilt(-0.25)
    sbox(m, c, (0.3, 0.2, 0.012), "#fbfbf7", Rb, 0.008, e=0.3)
    for i in range(3):
        tube(m, [c + Rb @ V(-0.2, 0.1 - 0.07 * i, 0.02), c + Rb @ V(0.08, 0.1 - 0.07 * i, 0.02)], 0.012, 81, "#9aa0aa")
    halo(m, c + Rb @ V(0.17, -0.08, 0.02), 0.07, "#e5262f", Rb, 0.016, 17)


def envelope(m, c, R=np.eye(3), s=1.0):
    sbox(m, c, (0.26 * s, 0.17 * s, 0.02 * s), "#fbf6e8", R, 0.008, e=0.3)
    tube(m, [c + R @ V(-0.25 * s, 0.16 * s, 0.025 * s), c + R @ V(0, 0.0, 0.025 * s), c + R @ V(0.25 * s, 0.16 * s, 0.025 * s)], 0.01 * s, 81, "#9aa0aa")
    blob(m, c + R @ V(0, 0.0, 0.03 * s), (0.05 * s, 0.05 * s, 0.01 * s), 81, "#e5262f", R)


def run_pose(m, t, spec, o, yaw, expr, speed=9.0, lean=0.18, hands=None, talk=0):
    A = rot(yaw)
    s = sin(speed * t)
    feet = [(o + A @ V(-0.21, 0.12 * max(0, s), 0.38 * s), None), (o + A @ V(0.21, 0.12 * max(0, -s), -0.38 * s), None)]
    hip = o + V(0, LEG * spec.tall, 0)
    if hands is None:
        hands = [hip + A @ V(-0.6, 0.6, -0.4 * s), hip + A @ V(0.6, 0.6, 0.4 * s)]
    return P(m, t, spec, o, yaw=yaw, lean=lean, feet=feet, bob=0.1 * abs(s), hands=hands, expression=expr, talk=talk, id=spec.name)


# ---------------------------------------------------------------- sets
def street(m, o):
    sbox(m, o + V(0, -0.02, 0), (16, 0.04, 16), "#6a6e78", edge=0.0, e=0.4)
    sbox(m, o + V(0, 0.0, -3.6), (16, 0.06, 1.2), "#a89878", edge=0.0, e=0.4)       # pavement
    for i, (col, hgt) in enumerate((("#b8643a", 5.0), ("#2f9080", 6.5), ("#b05a80", 5.5), ("#c8903a", 7.0), ("#4a70b8", 6.0))):
        sbox(m, o + V(-6 + 3 * i, hgt / 2, -5.6), (1.45, hgt / 2, 1.0), col, edge=0.014, e=0.3)
        for j in range(2):
            sbox(m, o + V(-6.5 + 3 * i + 1.0 * j, hgt - 1.3, -4.58), (0.3, 0.35, 0.03), "#bfe8ff", edge=0.008, e=0.3)
        sbox(m, o + V(-6 + 3 * i, 1.0, -4.58), (0.45, 1.0, 0.03), "#6a4220", edge=0.008, e=0.3)   # doors
    # a small tree left and right
    for x in (-3.6, 3.8):
        tube(m, [o + V(x, 0, -3.3), o + V(x, 2.2, -3.3)], 0.12, 81, "#6a4220", 0.01)
        blob(m, o + V(x, 2.8, -3.3), (0.9, 0.8, 0.8), 81, "#3b9a3a", edge=0.014)


def mouthroom(m, o):
    room(m, o, "#7a3444", "#8e4656", "#843e50")
    blob(m, o + V(0, 0.1, -0.6), (3.6, 0.55, 2.8), 81, "#c85a70", edge=0.014)          # tongue
    tube(m, [o + V(0, 0.62, 1.2), o + V(0, 0.64, -2.4)], 0.05, 81, "#c84a62")           # tongue groove


PAL = MO + V(0, 4.3, -1.2)     # palate (roof of the mouth), its underside at y ~4.0


def palate(m, k=0.0, op=0.0, t=0.0, cold=0.0):
    """roof of the mouth with three blood pipes on its front face: k 0..1 narrow, op 0..1 open up wide again; cold = frost"""
    sbox(m, PAL, (3.0, 0.32, 1.0), mixc("#f8d8d0", "#d8ecff", 0.5 * cold), edge=0.014, e=0.35)
    for i in range(9):                     # teeth along the front edge
        x = -2.4 + 0.6 * i
        blob(m, PAL + V(x, -0.45, 1.0), (0.24, 0.26, 0.2), 81, "#fbfbf7", edge=0.012)
    for j, y in enumerate((0.12, -0.1)):
        r = (0.14 - 0.1 * k + 0.09 * op) * (1.0 if j == 0 else 0.85)
        pa = [PAL + V(x, y + 0.04 * sin(2 * x + j), 1.02) for x in np.linspace(-2.6, 2.6, 16)]
        tube(m, pa, max(0.02, r), 81, "#d8262e", 0.01)
        for q in range(4):
            u = (t * (0.35 + 0.5 * op - 0.2 * k) + q / 4 + 0.3 * j) % 1
            x = -2.5 + 5.0 * u
            blob(m, PAL + V(x, y + 0.04 * sin(2 * x + j), 1.02 + max(0.02, r) * 0.8), (0.05, 0.05, 0.02), 81, "#ff8a8a")
    # the nerve: a yellow cable from the palate up and off to the right
    a = PAL + V(0.6, 0.3, 0.4)
    tube(m, [a, a + V(0.8, 0.5, 0.2), a + V(2.2, 0.8, 0.3), a + V(4.0, 0.9, 0.3)], 0.07, 81, "#ffd23a", 0.008)


def brainroom(m, o):
    room(m, o, "#5e4880", "#8a5670", "#7e4c68")
    for j in range(5):
        halo(m, o + V(0, -1.0, -4.55), 4.5 + 1.3 * j, "#c88aa8" if j % 2 else "#d8a4bc", np.eye(3), 0.1, 41, 0.15, pi - 0.15)
    # the clerk's desk
    sbox(m, o + V(1.3, 1.0, -1.0), (0.85, 0.05, 0.45), "#d89848", edge=0.01, e=0.3)
    sbox(m, o + V(1.3, 0.5, -1.0), (0.8, 0.48, 0.4), "#b07040", edge=0.01, e=0.3)
    # the nerve cable coming in from the left wall
    tube(m, [o + V(-7.0, 3.6, -2.0), o + V(-3.0, 3.4, -2.0), o + V(-1.6, 2.2, -1.8)], 0.07, 81, "#ffd23a", 0.008)


def world(m):
    a = np.linspace(-200, 200, 161)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    street(m, ST)
    mouthroom(m, MO)
    brainroom(m, BRR)


# ---------------------------------------------------------------- places
HP = ST + V(-0.95, 0, -0.5)          # hero
DP = ST + V(0.95, 0, -0.5)           # friend
CART = ST + V(0.0, 0, -2.0)          # gola cart (behind them)
VP = ST + V(0.0, 0, -2.75)           # vendor behind the cart
BRP = BRR + V(-1.0, 2.5, -1.8)       # the brain on its stand
CLP = BRR + V(1.3, 0, -1.75)         # clerk behind the desk
GRV = ST + V(0.0, 0, 0.6)            # the tiny gola grave


def sh(sp, o):
    return HEAD(o, sp)


# ---------------------------------------------------------------- cameras
OPEN = F(ST + V(0.0, 0, -0.7), 1.75, 9.6, 3, 0.9, 46)
DAY = "noon"
PINK = "dawn"
FL_END = Le(6, 25)


def build_shots():
    S = []
    add = lambda name, t0, fr, light=DAY, punch=None: S.append((name, t0, fr, light, punch))
    # 1 Why does a gola give you a headache? You won the race... and then, AAH!
    add("open", 0.0, OPEN, DAY, Lw(0, 6))
    add("munch", Lw(0, 7) - 0.1, F(sh(hero, HP), -0.5, 5.6, 8, 0.3, 40), DAY, Lw(0, 9))
    add("jeeti", Lw(0, 10) - 0.06, F(ST + V(0, 0, -0.5), 2.0, 9.4, -4, 0.6, 44), DAY, None)
    add("aah", Lw(0, 15) - 0.3, F(sh(hero, HP), -0.3, 4.6, 6, 0.2, 38), DAY, Lw(0, 15) + 0.05)
    # 2 Friend: your brain froze. RIP. And put ice on your head.
    add("dostq", L(1) - 0.04, F(sh(dost, DP), -0.55, 6.3, -10, 0.3, 40), DAY, Lw(1, 6))
    add("barf", Lw(1, 7) - 0.05, F(ST + V(0, 0, -0.5), 2.1, 9.4, 4, 0.5, 44), DAY, None)
    # 3 Two minutes of silence. The gola man took off his cap too.
    add("maun", L(2) - 0.04, F(ST + V(0, 0, -1.0), 1.9, 10.4, -3, 1.0, 46), DAY, Lw(2, 1))
    add("topi", Lw(2, 4) - 0.06, F(sh(vend, VP), -0.55, 5.8, -6, 0.5, 40), DAY, Lw(2, 9))
    # 4 hair dryer. Pain gone? No. Just your hair became a broom.
    add("dryer", L(3) - 0.04, F(HP + V(0.2, 0, 0), 2.6, 6.6, 8, 0.4, 42), DAY, Lw(3, 5))
    add("nahi", Lw(3, 7) - 0.05, F(sh(hero, HP), -0.35, 4.9, -6, 0.2, 38), DAY, Lw(3, 9))
    add("jhaadu", Lw(3, 10) - 0.06, F(sh(hero, HP), -0.1, 5.6, 10, 0.2, 40), DAY, Lw(3, 12))
    # 5 a test. Ice on the forehead... nothing.
    add("test", L(4) - 0.04, F(ST + V(0, 0, -0.5), 2.0, 9.6, -4, 0.6, 44), DAY, None)
    add("kuch", Lw(4, 7) - 0.05, F(sh(hero, HP), -0.4, 5.0, 6, 0.2, 38), DAY, None)
    # 6 ice inside the mouth, on the roof... and the pain is in the forehead! Strange.
    add("muh", L(5) - 0.04, F(sh(hero, HP), -0.45, 5.2, -8, 0.2, 38), DAY, Lw(5, 3))
    add("dard2", Lw(5, 8) - 0.06, F(sh(hero, HP), -0.25, 4.5, 4, 0.2, 36), DAY, Lw(5, 10))
    add("ajeeb", Lw(5, 12) - 0.08, F(ST + V(0, 0, -0.5), 2.2, 9.2, 2, 0.4, 44), DAY, None)
    # 7 the follow joke
    add("page", L(6) - 0.04, F(HP, 2.3, 6.6, 6, 0.6, 40), DAY, Lw(6, 5))
    add("grave", Lw(6, 11) - 0.05, F(GRV + V(0, 0, -0.6), 1.6, 8.0, -4, 0.6, 44), DAY, None)
    add("agar", Lw(6, 19) - 0.05, F(HP, 2.4, 5.4, 6, 0.1, 40), DAY, Lw(6, 22))
    add("stare", Lw(6, 25) - 0.05, F(HP + V(0.35, 0, 0.1), 1.9, 7.8, 4, -0.1, 42), DAY, None)
    # 8 now the real thing. Your brain itself can't feel pain.
    add("suno", L(7) - 0.04, F(sh(heroF, HP), -0.4, 5.0, -6, 0.3, 38), DAY, Lw(7, 2))
    add("brain", Lw(7, 4) - 0.05, F(BRP + V(0, 0.2, 0), 0.0, 6.6, 0, 0.4, 44), PINK, Lw(7, 8))
    # 9 cold gola touches the roof of the mouth. Small pipes shrink... then snap open.
    add("mouth", L(8) - 0.04, F(MO + V(0, 2.6, -0.4), 0.0, 8.6, 0, 0.3, 46), PINK, Lw(8, 6))
    add("pipes", Lw(8, 8) - 0.05, F(PAL + V(1.3, 0.1, 1.0), 0.0, 4.6, -8, 0.2, 40), PINK, Lw(8, 14))
    # 10 a nerve runs and tells the brain: "It hurts!"
    add("nas", L(9) - 0.04, F(MO + V(0.15, 0, 1.3), 2.0, 7.4, 6, -0.4, 44), PINK, Lw(9, 2))
    add("darda", Lw(9, 8) - 0.06, F(BRR + V(-0.2, 0, -1.0), 2.2, 9.0, 6, 0.3, 44), PINK, Lw(9, 9))
    # 11 and the brain writes the wrong address... the forehead's.
    add("likh", L(10) - 0.04, F(sh(clerk, CLP), -0.55, 5.6, -8, 0.4, 40), PINK, Lw(10, 4))
    add("maathe", Lw(10, 7) - 0.06, F(sh(heroF, HP), -0.2, 4.6, 6, 0.2, 36), DAY, Lw(10, 7) + 0.1)
    # 12 so: the injury in the mouth, the bill on the forehead.
    add("chot", L(11) - 0.04, F(sh(heroF, HP), -0.45, 4.8, -8, 0.1, 36), DAY, Lw(11, 1))
    add("bill", Lw(11, 4) - 0.06, F(sh(heroF, HP), -0.25, 5.2, 6, 0.2, 38), DAY, Lw(11, 5))
    # 13 good news: fine by itself in a minute. No harm.
    add("achhi", L(12) - 0.04, F(ST + V(0, 0, -0.5), 2.1, 9.4, 3, 0.5, 44), DAY, None)
    add("nuksaan", Lw(12, 7) - 0.05, F(sh(heroF, HP), -0.4, 5.2, -6, 0.2, 38), DAY, None)
    # 14 press the tongue to the roof, eat slowly. Might help... but nobody has a sure cure.
    add("zabaan", L(13) - 0.04, F(MO + V(0, 2.6, -0.4), 0.0, 8.6, 0, 0.3, 46), PINK, Lw(13, 3))
    add("dheere", Lw(13, 4) - 0.06, F(HP + V(0.1, 0, 0), 2.5, 6.4, -8, 0.4, 42), DAY, None)
    add("shayad", Lw(13, 6) - 0.06, F(sh(vend, VP), -0.5, 6.0, 6, 0.5, 40), DAY, Lw(13, 10))
    # 15 friend: "I'm a pro." And the whole gola in one go.
    add("pro", L(14) - 0.04, F(sh(dost, DP), -0.55, 6.2, -8, 0.3, 40), DAY, Lw(14, 4))
    add("gobble", Lw(14, 6) - 0.05, F(sh(dost, DP), -0.4, 5.8, 6, 0.2, 38), DAY, Lw(14, 8))
    # 16 AAH! Two minutes of silence... again.
    add("aah2", L(15) - 0.2, F(sh(dost, DP), -0.35, 5.6, -4, 0.2, 36), DAY, L(15) + 0.05)
    add("maun2", Lw(15, 1) - 0.05, F(ST + V(0, 0, -1.0), 1.9, 10.4, 3, 1.0, 46), DAY, Lw(15, 5))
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


SPIKY_AT = Lw(3, 12)


def hspec(t, n):
    if n in ("open", "munch", "jeeti", "aah", "back", "dostq", "barf", "maun", "topi", "dryer", "nahi"):
        return hero
    if n == "jhaadu":
        return heroF if t >= SPIKY_AT else hero
    return heroF


def hero_at(m, t, n, expr, hands=None, yaw=0.3, talk=0, nod=0.0, turn=0.0, lean=0.0, bob=0.0, bank=0.0):
    sp = hspec(t, n)
    return stand(m, t, sp, HP, yaw, expr, hands, talk, nod, turn, lean, bob, bank)


def dost_at(m, t, expr, hands=None, yaw=-0.3, talk=0, nod=0.0, turn=0.0, lean=0.0, bob=0.0, bank=0.0):
    return stand(m, t, dost, DP, yaw, expr, hands, talk, nod, turn, lean, bob, bank)


def vend_at(m, t, expr, hands=None, capk=0.0, nod=0.0, talk=0, bob=0.0, yaw=0.0):
    """vendor behind the cart; capk 0..1 = cap lifted off to his chest"""
    h = hipof(vend, VP)
    hd0 = HEAD(VP, vend)
    capc = lerp(hd0 + V(0, 0.55, 0.02), h + V(0.0, 0.95, 0.75), capk)
    if hands is None:
        hands = [h + V(-0.6, 0.65, 0.5), lerp(h + V(0.6, 0.65, 0.5), capc + V(0.25, -0.05, 0.05), ease(0.0, 0.3, capk) if capk > 0 else 0.0)]
    hd, H = stand(m, t, vend, VP, yaw, expr, hands, talk, nod, 0.0, 0.0, bob)
    cap(m, lerp(hd + V(0, 0.55, 0.02), h + V(0.0, 0.95, 0.75), capk), rot(0) @ tilt(1.3 * capk))
    return hd, H


def hd_of(sp, o):
    return HEAD(o, sp)


def grab_head(hd, k=1.0, t=0.0):
    return [hd + V(-0.34, 0.3, 0.55), hd + V(0.34, 0.3, 0.55)]


VEND_SHOTS = {"open", "jeeti", "barf", "maun", "topi", "test", "ajeeb", "grave", "achhi", "shayad", "maun2", "back"} - {"grave"}
DOST_SHOTS = {"open", "jeeti", "dostq", "barf", "maun", "test", "ajeeb", "grave", "achhi", "pro", "gobble", "aah2", "maun2", "back"}
HERO_SHOTS = {"open", "munch", "jeeti", "aah", "barf", "maun", "dryer", "nahi", "jhaadu", "test", "kuch", "muh", "dard2", "ajeeb", "page",
              "grave", "agar", "stare", "suno", "maathe", "chot", "bill", "achhi", "nuksaan", "zabaan", "dheere", "maun2", "back"}


def munch_hand(hd, t, rate=14.0, side=1.0):
    bite = 0.5 + 0.5 * sin(rate * t)
    return hd + V((0.62 - 0.22 * bite) * side, -1.12 + 0.05 * bite, 0.55)


def street_scene(m, t, n):
    cart(m, CART)
    hh = hipof(hero, HP)
    dh = hipof(dost, DP)
    hd_h = HEAD(HP, hero)
    hd_d = HEAD(DP, dost)
    race_end = Lw(0, 12)
    # ---------------- vendor
    if n in VEND_SHOTS:
        if n == "topi":
            k = ease(Lw(2, 9) - 0.15, Lw(2, 10) + 0.1, t)
            vend_at(m, t, face(t, "sad", [(Lw(2, 11), 90, "cry")]), capk=k, nod=0.25 + 0.15 * k)
        elif n == "maun":
            vend_at(m, t, "sad", nod=0.35)
        elif n == "grave":
            vend_at(m, t, "sad", capk=1.0, nod=0.4)
        elif n == "maun2":
            vend_at(m, t, "tired", capk=ease(Lw(15, 5) - 0.15, Lw(15, 6), t), nod=0.35)
        elif n == "shayad":
            k = ease(Lw(13, 6), Lw(13, 7), t)
            h = hipof(vend, VP)
            shake = 0.3 * sin(12 * t) * ease(Lw(13, 10) - 0.1, Lw(13, 10) + 0.1, t) * (1 - ease(Lw(13, 15), Lw(13, 15) + 0.3, t))
            hd, _ = stand(m, t, vend, VP, 0.0, face(t, "thinking", [(Lw(13, 6), 90, "neutral"), (Lw(13, 10), 90, "sad")]),
                          hands=[h + V(-0.75, 0.6 + 0.6 * k, 0.5), h + V(0.75, 0.6 + 0.6 * k, 0.5)], turn=shake)
            cap(m, hd + V(0, 0.55, 0.02))
        elif n in ("open", "jeeti", "back"):
            h = hipof(vend, VP)
            vend_at(m, t, "happy" if n != "jeeti" else "surprised", hands=[h + V(-0.6, 0.7, 0.5), h + V(0.55, 0.9 + 0.1 * sin(8 * t), 0.5)])
        else:
            vend_at(m, t, {"barf": "smirk", "test": "thinking", "ajeeb": "confused", "achhi": "content"}.get(n, "neutral"))
    # ---------------- friend
    if n in DOST_SHOTS:
        if n in ("open", "back"):
            dost_at(m, t, "determined", hands=[munch_hand(hd_d, t + 0.2, 13, -1), dh + V(0.6, 0.5, 0.45)], nod=0.1)
            gola(m, munch_hand(hd_d, t + 0.2, 13, -1), 1.0 - 0.25 * min(1, t / 3), GOLA2)
        elif n == "jeeti":
            ex = face(t, "determined", [(Lw(0, 12), 90, "surprised")])
            mh = munch_hand(hd_d, t, 13, -1) if t < Lw(0, 12) else dh + V(-0.55, 0.9, 0.5)
            dost_at(m, t, ex, hands=[mh, dh + V(0.6, 0.5, 0.45)])
            gola(m, mh, 0.6, GOLA2)
        elif n == "dostq":
            tk = talk_shape(WORDS, t, line=1) if t < Le(1, 6) + 0.1 else 0
            rip = ease(Lw(1, 6) - 0.1, Lw(1, 6) + 0.15, t)
            ex = face(t, "smirk", [(Lw(1, 6) - 0.05, Lw(1, 7), "sad"), (Lw(1, 7), 90, "sly")])
            dost_at(m, t, ex, talk=tk, hands=[lerp(dh + V(-0.55, 0.5, 0.45), dh + V(-0.2, 1.15, 0.6), rip),
                                             lerp(dh + V(0.55, 0.5, 0.45), dh + V(0.2, 1.15, 0.6), rip)], nod=0.15 * rip)
        elif n == "barf":
            k = ease(Lw(1, 9), Lw(1, 11) + 0.1, t)
            top = HEAD(HP, hero) + V(0.05, 0.72, 0)
            c = lerp(dh + V(-0.5, 0.9, 0.55), top + V(0.25, 0.25, 0.1), ease(0, 0.8, k)) if k < 0.999 else top
            hand = lerp(dh + V(-0.5, 0.9, 0.55), top + V(0.3, 0.2, 0.15), k) if k < 0.98 else dh + V(-0.55, 0.5, 0.45)
            dost_at(m, t, face(t, "smirk", [(Lw(1, 11), 90, "laugh")]), hands=[hand, dh + V(0.6, 0.5, 0.45)], yaw=-0.55, lean=0.15 * k)
            icecube(m, c if k < 0.999 else top, 1.4)
        elif n == "maun":
            dost_at(m, t, "sad", hands=[dh + V(-0.2, 0.75, 0.6), dh + V(0.2, 0.75, 0.6)], nod=0.35)
            flower(m, dh + V(0, 0.8, 0.68), tilt(-0.2), 1.3)
        elif n == "test":
            cb = dh + V(-0.35, 0.8, 0.55)
            dost_at(m, t, face(t, "thinking", [(Lw(4, 7), 90, "neutral")]), hands=[cb + V(-0.15, -0.1, 0), cb + V(0.2, 0.1, 0.05)])
            clipboard(m, cb + V(0, 0.05, 0.05), rot(0.3) @ tilt(-0.3), 1.2, ease(Lw(4, 8), Lw(4, 9), t))
        elif n == "ajeeb":
            hd, _ = dost_at(m, t, "confused", hands=[dh + V(-0.55, 0.5, 0.45), hd_d + V(0.55, 0.25 + 0.06 * sin(12 * t), 0.2)])
            qmark(m, hd + V(0.75, 0.3, 0.3), ease(Lw(5, 12), Lw(5, 12) + 0.3, t), "#2a6fe0", 0.7)
        elif n == "grave":
            dost_at(m, t, "sad", hands=[dh + V(-0.2, 0.75, 0.6), dh + V(0.2, 0.75, 0.6)], nod=0.4)
        elif n == "achhi":
            sw = dh + V(-0.45, 1.15, 0.55)
            dost_at(m, t, face(t, "thinking", [(Lw(12, 6), 90, "happy")]), hands=[sw + V(0, -0.1, -0.05), dh + V(0.55, 0.5, 0.45)])
            stopwatch(m, sw + V(0, 0.08, 0.06), t, t < Lw(12, 6), rot(0.4), 1.0)
        elif n == "pro":
            tk = talk_shape(WORDS, t, line=14) if Lw(14, 2) - 0.05 < t < Le(14, 5) + 0.05 else 0
            gh = dh + V(0.6, 0.85, 0.55)
            dost_at(m, t, face(t, "smirk", [(Lw(14, 4), 90, "sly")]), talk=tk, hands=[dh + V(-0.2 - 0.3 * ease(Lw(14, 4), Lw(14, 4) + 0.2, t), 1.0, 0.6), gh],
                    nod=-0.1, bob=0.03 * abs(sin(6 * t)))
            gola(m, gh, 1.0, GOLA2, s=1.2)
        elif n == "gobble":
            k = ease(Lw(14, 7), Lw(14, 8) + 0.15, t)
            gh = lerp(dh + V(0.6, 0.85, 0.55), hd_d + V(0.15, -1.25, 0.62), k)
            left = 1.0 - ease(Lw(14, 8), Lw(14, 11), t)
            dost_at(m, t, face(t, "excited", [(Lw(14, 8), 90, "happy")]), talk=(2 if k > 0.6 and int(t * 10) % 2 else 0),
                    hands=[dh + V(-0.55, 0.5, 0.45), gh], bob=0.03 * abs(sin(9 * t)))
            gola(m, gh, left, GOLA2, s=1.2)
        elif n == "aah2":
            k = ease(L(15) - 0.05, L(15) + 0.15, t)
            hd, _ = dost_at(m, t, face(t, "happy", [(L(15) - 0.03, 90, "shock"), (L(15) + 0.5, 90, "cry")]),
                            hands=[lerp(dh + V(-0.55, 0.5, 0.45), hd_d + V(-0.34, 0.3, 0.5), k), lerp(dh + V(0.6, 0.85, 0.55), hd_d + V(0.34, 0.3, 0.5), k)],
                            bob=0.15 * k * abs(sin(20 * t)) * (t < L(15) + 0.5))
            pain(m, hd + V(0, 0.5, 0.62), t, k)
            if k < 0.5:
                gola(m, dh + V(0.6, 0.85, 0.55), 0.0, GOLA2, s=1.2)
        elif n == "maun2":
            hd, _ = dost_at(m, t, "cry", hands=grab_head(hd_d), bob=0.04 * abs(sin(10 * t)))
            pain(m, hd + V(0, 0.5, 0.62), t, 0.7)
    # ---------------- hero
    if n not in HERO_SHOTS:
        return
    if n in ("open", "back"):
        mh = munch_hand(hd_h, t, 15, 1)
        hero_at(m, t, n, "determined" if n == "open" else "content", hands=[hh + V(-0.6, 0.5, 0.45), mh], nod=0.1)
        gola(m, mh, 1.0 - 0.4 * min(1, t / 3) if n == "open" else 0.9)
        return
    if n == "munch":
        mh = munch_hand(hd_h, t, 16, 1)
        hd, _ = hero_at(m, t, n, face(t, "determined", [(Lw(0, 7), 90, "squint")]), hands=[hh + V(-0.55, 0.5, 0.45), mh], nod=0.1)
        gola(m, mh, max(0.0, 0.6 - 0.35 * (t - Lw(0, 7))))
        qmark(m, hd + V(-0.8, 0.35, 0.3), ease(Lw(0, 7), Lw(0, 7) + 0.3, t), s=0.8)
        return
    if n == "jeeti":
        w = ease(Lw(0, 12) - 0.15, Lw(0, 12) + 0.15, t)
        up = [hh + V(-0.75, 0.5 + 1.6 * w, 0.3), hh + V(0.75, 0.5 + 1.6 * w, 0.3)]
        mh = munch_hand(hd_h, t, 16, 1)
        hands = [lerp(hh + V(-0.55, 0.5, 0.45), up[0], w), lerp(mh, up[1], w)]
        hd, _ = hero_at(m, t, n, face(t, "determined", [(Lw(0, 12) - 0.1, 90, "excited")]), hands=hands, bob=0.22 * abs(sin(8 * t)) * w)
        gola(m, hands[1], 0.25 * (1 - w))
        if w > 0.5:
            stars(m, hd + V(0, 0.9, 0), t, 5, 0.5)
        return
    if n == "aah":
        k = ease(Lw(0, 15) - 0.05, Lw(0, 15) + 0.12, t)
        ex = face(t, "excited", [(Lw(0, 15) - 0.04, 90, "shock"), (Lw(0, 15) + 0.55, 90, "cry")])
        hands = [lerp(hh + V(-0.75, 2.1, 0.3), hd_h + V(-0.34, 0.3, 0.55), k), lerp(hh + V(0.75, 2.1, 0.3), hd_h + V(0.34, 0.3, 0.55), k)]
        hd, _ = hero_at(m, t, n, ex, hands=hands, bob=0.12 * k * abs(sin(22 * t)))
        pain(m, hd + V(0, 0.5, 0.62), t, k)
        if k < 0.3:
            gola(m, hands[1], 0.0)
        return
    if n in ("barf", "maun"):
        ex = "worried" if n == "barf" else face(t, "sad", [(Lw(2, 9), 90, "tired")])
        hd, _ = hero_at(m, t, n, face(t, ex, [(L(1) + 0, Lw(1, 9), "cry")]) if n == "barf" else ex, hands=grab_head(hd_h) if n == "barf" else
                        [hh + V(-0.6, 0.45, 0.4), hh + V(0.6, 0.45, 0.4)], bob=0.03 * abs(sin(9 * t)) if n == "barf" else 0.0)
        if n == "maun":
            icecube(m, hd + V(0.05, 0.72, 0), 1.4)
            for i in range(2):     # cold drops running down
                u = (t * 0.8 + i / 2) % 1
                blob(m, hd + V(-0.35 + 0.7 * i, 0.5 - 0.6 * u, 0.5), (0.04, 0.06, 0.04), 81, "#7fc8f2", edge=0.006)
        elif t < Lw(1, 11):
            pain(m, hd + V(0, 0.5, 0.62), t, 0.6)
        return
    if n == "dryer":
        aim = hd_h + V(0.0, 0.5, 0.2)
        hand = hd_h + V(0.75, -0.2 + 0.08 * sin(7 * t), 0.5)
        hd, _ = hero_at(m, t, n, face(t, "content", [(Lw(3, 5), 90, "happy")]), hands=[hh + V(-0.55, 0.5, 0.45), hand], yaw=0.15, bank=0.05 * sin(6 * t))
        dryer(m, hand, aim, 1.0, t)
        return
    if n == "nahi":
        shake = 0.35 * sin(13 * t) * ease(Lw(3, 9) - 0.1, Lw(3, 9) + 0.05, t) * (1 - ease(Le(3, 9), Le(3, 9) + 0.2, t))
        hand = hh + V(0.65, 0.6, 0.5)
        hd, _ = hero_at(m, t, n, face(t, "thinking", [(Lw(3, 8), 90, "sad")]), hands=[hd_h + V(-0.4, 0.25, 0.5), hand], turn=shake, yaw=0.1)
        dryer(m, hand, hand + V(0.8, 0.4, 0.3), 0.6, t)
        pain(m, hd + V(0, 0.5, 0.62), t, 0.6 * ease(Lw(3, 8), Lw(3, 9), t))
        return
    if n == "jhaadu":
        poof = ease(SPIKY_AT - 0.08, SPIKY_AT + 0.1, t)
        hand = hd_h + V(0.75, -0.2, 0.5) if t < SPIKY_AT else hh + V(0.65, 0.6, 0.5)
        hd, _ = hero_at(m, t, n, face(t, "worried", [(SPIKY_AT - 0.03, 90, "shock"), (SPIKY_AT + 0.5, 90, "tired")]),
                        hands=[hh + V(-0.55, 0.5, 0.45), hand], bob=0.15 * poof * abs(sin(18 * t)) * (t < SPIKY_AT + 0.4))
        dryer(m, hand, hd_h + V(0, 0.5, 0.2) if t < SPIKY_AT else hand + V(0.8, 0.4, 0.3), 1.0 if t < SPIKY_AT else 0.0, t)
        smoke(m, hd + V(0, 0.55, 0), t, poof * (1 - ease(SPIKY_AT + 0.8, SPIKY_AT + 1.2, t)))
        return
    if n in ("test", "kuch"):
        on = ease(L(4) + 0.3, Lw(4, 5), t)
        cube = lerp(hh + V(0.6, 0.8, 0.5), hd_h + V(0.0, 0.33, 0.66), on)
        ex = face(t, "thinking", [(Lw(4, 7), 90, "neutral")]) if n == "test" else face(t, "neutral", [(Lw(4, 9), 90, "content")])
        hd, _ = hero_at(m, t, n, ex, hands=[hh + V(-0.55, 0.5, 0.45), cube + V(0.2, -0.05, 0.05)], yaw=0.2 if n == "test" else 0.05)
        icecube(m, cube, 1.0)
        return
    if n == "muh":
        k = ease(L(5) + 0.1, Lw(5, 3), t)
        cube = lerp(hh + V(0.6, 0.8, 0.5), hd_h + V(0.05, -0.36, 0.66), k)
        inn = t > Lw(5, 3) + 0.1
        hand = cube + V(0.22, -0.05, 0.05) if not inn else lerp(cube + V(0.22, -0.05, 0.05), hh + V(0.6, 0.6, 0.5), ease(Lw(5, 3) + 0.1, Lw(5, 4) + 0.1, t))
        hd, _ = hero_at(m, t, n, face(t, "thinking", [(Lw(5, 3), 90, "neutral")]), hands=[hh + V(-0.55, 0.5, 0.45), hand], talk=3 if k > 0.8 and not inn else 0, yaw=0.05)
        if not inn:
            icecube(m, cube, 0.8)
        else:
            coldpuffs(m, hd + V(0, -0.35, 0.55), t, 0.8)
        return
    if n == "dard2" or n == "maathe":
        t0 = Lw(5, 9) if n == "dard2" else Lw(10, 7)
        k = ease(t0 - 0.05, t0 + 0.12, t)
        hands = [lerp(hh + V(-0.55, 0.5, 0.45), hd_h + V(-0.34, 0.3, 0.55), k), lerp(hh + V(0.55, 0.5, 0.45), hd_h + V(0.34, 0.3, 0.55), k)]
        hd, _ = hero_at(m, t, n, face(t, "neutral", [(t0 - 0.03, 90, "shock"), (t0 + 0.5, 90, "cry")]), hands=hands, bob=0.12 * k * abs(sin(22 * t)), yaw=0.1)
        pain(m, hd + V(0, 0.5, 0.62), t, k)
        if n == "dard2":
            coldpuffs(m, hd + V(0, -0.35, 0.55), t, 0.6)
        return
    if n == "ajeeb":
        hd, _ = hero_at(m, t, n, "confused", hands=[hd_h + V(-0.4, 0.25, 0.5), hh + V(0.6, 0.5, 0.45)])
        qmark(m, hd + V(-0.8, 0.3, 0.3), ease(Lw(5, 12) - 0.05, Lw(5, 12) + 0.25, t), s=0.8)
        pain(m, hd + V(0, 0.5, 0.62), t, 0.5)
        return
    if n == "page":
        hd, _ = hero_at(m, t, n, face(t, "thinking", [(Lw(6, 5), 90, "smirk")]), hands=[hh + V(-0.55, 0.9, 0.55), hh + V(0.55, 0.9, 0.55)], yaw=0.1)
        return
    if n == "grave":
        hero_at(m, t, n, "sad", hands=[hh + V(-0.2, 0.75, 0.6), hh + V(0.2, 0.75, 0.6)], nod=0.4)
        mound(m, GRV, 2.2)
        return
    if n == "agar":
        lean = 0.25 * ease(Lw(6, 19), Lw(6, 20), t)
        shake = 0.35 * sin(13 * t) * ease(Lw(6, 23) - 0.1, Lw(6, 23) + 0.05, t) * (1 - ease(Le(6, 25) - 0.1, Le(6, 25) + 0.1, t))
        hero_at(m, t, n, face(t, "sly", [(Lw(6, 24), 90, "smirk")]), hands=[hh + V(-0.55, 0.6, 0.55), hh + V(0.55, 0.6, 0.55)], lean=lean, turn=shake, yaw=0.0)
        return
    if n == "stare":
        end = FL_END
        ex = face(t, "neutral", [(end + 0.55, end + 0.65, "blink")])
        hero_at(m, t, n, ex, hands=[hh + V(-0.55, 0.5, 0.45), hh + V(0.55, 0.5, 0.45)], yaw=0.0)
        k = ease(end - 0.1, end + 0.45, t)
        if k > 0.01:    # a gola with eyes slides in at his feet and stares too
            gola(m, HP + V(lerp(2.4, 1.05, k), 0.45, 0.8), 1.0, GOLA, s=1.5, eyes_on=True, blink=end + 0.9 < t < end + 1.0)
        return
    if n == "suno":
        hero_at(m, t, n, face(t, "thinking", [(Lw(7, 2), 90, "surprised")]), hands=[hh + V(-0.55, 0.5, 0.45), hh + V(0.55, 0.5, 0.45)], yaw=0.05,
                nod=-0.1 * ease(Lw(7, 2), Lw(7, 3), t))
        return
    if n == "chot":
        hd, _ = hero_at(m, t, n, face(t, "worried", [(Lw(11, 1), 90, "cry")]), hands=[hh + V(-0.55, 0.5, 0.45), hh + V(0.55, 0.5, 0.45)], yaw=0.0)
        coldpuffs(m, hd + V(0, -0.35, 0.55), t, 1.0)
        pain(m, hd + V(0, 0.5, 0.62), t, 0.45)
        return
    if n == "bill":
        k = ease(Lw(11, 5) - 0.12, Lw(11, 5) + 0.05, t)
        hd, _ = hero_at(m, t, n, face(t, "worried", [(Lw(11, 5), 90, "shock"), (Lw(11, 5) + 0.45, 90, "tired")]),
                        hands=[hh + V(-0.55, 0.5, 0.45), hh + V(0.55, 0.5, 0.45)], bob=0.08 * k * abs(sin(16 * t)) * (t < Lw(11, 5) + 0.4), yaw=0.0)
        bill(m, hd, k)
        return
    if n in ("achhi", "nuksaan"):
        k = 1 - ease(L(12), Lw(12, 6), t) if n == "achhi" else 0.0
        ex = face(t, "tired", [(Lw(12, 6) - 0.05, 90, "happy")]) if n == "achhi" else face(t, "happy", [(Lw(12, 8), 90, "laugh")])
        hd, _ = hero_at(m, t, n, ex, hands=[hh + V(-0.55, 0.5 + 0.3 * (1 - k), 0.45), hh + V(0.55, 0.5 + 0.3 * (1 - k), 0.45)],
                        bob=0.05 * abs(sin(7 * t)) * (1 - k), nod=0.1 * sin(5 * t) * (n == "nuksaan"))
        pain(m, hd + V(0, 0.5, 0.62), t, k)
        return
    if n == "zabaan":
        hd, _ = hero_at(m, t, n, face(t, "thinking", [(Lw(13, 0) + 0.2, 90, "determined")]), hands=[hh + V(-0.55, 0.6, 0.45), hh + V(0.55, 0.6, 0.45)],
                        yaw=0.0, nod=-0.08)
        blob(m, hd + V(0.34, -0.2, 0.5), (0.13, 0.11, 0.1), 81, "#fbb0a0", edge=0.008)     # cheek bulge: tongue pressed up
        blob(m, hd + V(-0.34, -0.2, 0.5), (0.13, 0.11, 0.1), 81, "#fbb0a0", edge=0.008)
        return
    if n == "dheere":
        mh = hd_h + V(0.45 - 0.08 * (0.5 + 0.5 * sin(3 * t)), -1.12, 0.55)
        hd, _ = hero_at(m, t, n, face(t, "content", [(Lw(13, 5), 90, "happy")]), hands=[hh + V(-0.55, 0.5, 0.45), mh], yaw=0.15, nod=0.08)
        gola(m, mh, 1.0)
        return
    if n == "maun2":
        hero_at(m, t, n, "sad", hands=[hh + V(-0.2, 0.75, 0.6), hh + V(0.2, 0.75, 0.6)], nod=0.35, yaw=0.35)
        flower(m, hh + V(0, 0.8, 0.68), tilt(-0.2), 1.3)
        return


def mouth_scene(m, t, n):
    if n == "mouth":
        k = ease(L(8), Lw(8, 6), t)
        cold = ease(Lw(8, 6), Lw(8, 7) + 0.3, t)
        palate(m, 0.0, 0.0, t, cold)
        gola_ball(m, MO + V(0, lerp(1.6, 3.35, k), -0.3), t)
        return
    if n == "pipes":
        k = ease(Lw(8, 10), Lw(8, 12), t) * (1 - ease(Lw(8, 14) - 0.05, Lw(8, 14) + 0.08, t))
        op = ease(Lw(8, 14) - 0.05, Lw(8, 14) + 0.08, t)
        palate(m, k, op, t, 1.0)
        gola_ball(m, MO + V(-0.6, 3.35, -0.3), t)
        if op > 0.5:
            stars(m, PAL + V(0.2, -0.1, 1.3), t, 6, 0.9, "#ffd23a")
        return
    if n == "zabaan":
        k = ease(L(13) + 0.1, Lw(13, 3), t)
        palate(m, 0.0, 0.5, t, 1.0 - k)
        tongue_up(m, t, k)
        return
    if n == "nas":
        palate(m, 0.0, 1.0, t, 0.6)
        u = ease(L(9) - 0.1, Lw(9, 7) + 0.3, t)
        o = MO + V(lerp(-0.8, 0.5, u), 0.3, 1.3)
        hip = o + V(0, LEG * post.tall, 0)
        A = rot(pi / 2)
        s = sin(12 * t)
        hands = [hip + A @ V(-0.6, 0.6, -0.4 * s), hip + V(0.35, 0.95, 0.55)]
        run_pose(m, t, post, o, pi / 2 - 0.35, "determined", 12.0, 0.2, hands=hands)
        envelope(m, hands[1] + V(0.05, 0.12, 0.08), rot(-0.3), 1.0)


def tongue_up(m, t, k):
    """the tongue pushes up against the roof: a pink bulge rising from the tongue, warm glow where it touches"""
    hy = lerp(0.5, 1.65, k)
    blob(m, MO + V(0, 0.55 + hy, -0.6), (2.2, hy, 1.5), 81, "#c85a70", edge=0.014)      # the whole tongue arches up
    if k > 0.9:
        halo(m, PAL + V(0, -0.35, 1.05), 0.9 + 0.08 * sin(8 * t), "#ffb43a", np.eye(3), 0.05, 33)


def gola_ball(m, c, t):
    blob(m, c, (0.75, 0.8, 0.75), 81, GOLA, edge=0.014)
    blob(m, c + V(-0.25, 0.25, 0.55), (0.25, 0.2, 0.12), 81, mixc(GOLA, "#ffffff", 0.55))
    coldpuffs(m, c + V(0.0, 0.5, 0.3), t, 1.2)


def brain_scene(m, t, n):
    if n == "brain":
        brain(m, BRP, 0.0, t, "happy", 1.0)
        icecube(m, BRP + V(0.1, 0.95, 0.1), 1.6)
        stars(m, BRP + V(0, 1.5, 0), t, 5, 0.6, "#8fd8ff")
        return
    if n == "darda":
        hot = ease(Lw(9, 8), Lw(9, 9), t)
        brain(m, BRP, 0.6 * hot, t, "hot" if hot > 0.3 else "happy", 1.0)
        if hot > 0.2:     # a big red "!" jumps up beside the brain
            q = BRP + V(-0.45, 1.15 + 0.1 * abs(sin(10 * t)), 0.4)
            tube(m, [q, q + V(0, 0.55 * hot, 0)], 0.08, 81, "#e5262f", 0.01)
            blob(m, q + V(0, -0.22, 0), (0.09, 0.09, 0.09), 81, "#e5262f", edge=0.01)
        o = BRR + V(0.55, 0, -0.9)
        hip = o + V(0, LEG * post.tall, 0)
        tk = talk_shape(WORDS, t, line=9) if t > Lw(9, 8) - 0.05 else 0
        hands = [hip + V(-0.6, 0.6, 0.45), hip + V(-0.3, 1.9 + 0.08 * sin(10 * t), 0.5)]
        stand(m, t, post, o, -0.5, face(t, "determined", [(Lw(9, 8), 90, "shock")]), hands=hands, talk=tk, bob=0.05 * abs(sin(11 * t)))
        envelope(m, hands[1] + V(0.0, 0.15, 0.08), rot(0.4), 1.1)
        return
    if n == "likh":
        h = hipof(clerk, CLP)
        pen = h + V(-0.15 + 0.12 * sin(14 * t) * (t < Lw(10, 6)), 0.62, 1.0)
        hd, _ = stand(m, t, clerk, CLP, 0.0, face(t, "thinking", [(Lw(10, 2), 90, "sly"), (Lw(10, 6), 90, "smirk")]),
                      hands=[h + V(0.5, 0.55, 0.85), pen], nod=0.25)
        envelope(m, BRR + V(1.2, 1.08, -0.85), tilt(-1.45), 1.5)
        tube(m, [pen, pen + V(-0.12, 0.35, -0.05)], 0.03, 81, "#2a6fe0")
        # an arrow on the envelope pointing up = "forehead", drawn as she writes
        w = ease(Lw(10, 4), Lw(10, 7), t)
        if w > 0.02:
            a = BRR + V(1.2, 1.1, -0.85)
            tube(m, [a + V(0, 0.01, 0.15), a + V(0, 0.01, 0.15 - 0.3 * w)], 0.025, 81, "#e5262f")
            if w > 0.9:
                tube(m, [a + V(-0.1, 0.01, -0.05), a + V(0, 0.01, -0.15), a + V(0.1, 0.01, -0.05)], 0.025, 81, "#e5262f")
        return


ZONE = {}
for z, names in {"street": "open munch jeeti aah dostq barf maun topi dryer nahi jhaadu test kuch muh dard2 ajeeb page grave agar stare suno "
                           "maathe chot bill achhi nuksaan dheere shayad pro gobble aah2 maun2 back",
                 "mouth": "mouth pipes nas zabaan",
                 "brain": "brain darda likh"}.items():
    for nm in names.split():
        ZONE[nm] = z


def animate(m, t):
    n = getattr(m, "shot", None) or SHOT(t)
    {"street": street_scene, "mouth": mouth_scene, "brain": brain_scene}[ZONE[n]](m, t, n)


CUES = [
    (0.15, "pass"), (Lw(0, 7), "click"), (Lw(0, 12), "chime"), (Lw(0, 15), "thump"),
    (Lw(1, 6), "rumble"), (Lw(1, 11) + 0.1, "crack"),
    (L(2), "rumble"), (Lw(2, 9), "click"),
    (L(3), "wind"), (Lw(3, 9), "click"), (SPIKY_AT, "thump"),
    (Lw(4, 5), "click"), (Lw(4, 9), "pass"),
    (Lw(5, 3), "click"), (Lw(5, 10), "thump"), (Lw(5, 12), "chime"),
    (Lw(6, 5), "chime"), (Lw(6, 16), "rumble"), (Lw(6, 22), "pass"), (FL_END + 0.1, "click"),
    (L(7), "rumble"), (Lw(7, 8), "chime"),
    (Lw(8, 6), "crack"), (Lw(8, 14), "thump"),
    (L(9), "step"), (Lw(9, 8), "click"),
    (Lw(10, 4), "pass"), (Lw(10, 7), "thump"),
    (Lw(11, 5), "click"),
    (Lw(12, 6), "chime"),
    (Lw(13, 6), "pass"),
    (Lw(14, 4), "click"), (Lw(14, 8), "pass"),
    (L(15), "thump"), (Lw(15, 5), "rumble"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES, signs=("", "GOLA", ""))

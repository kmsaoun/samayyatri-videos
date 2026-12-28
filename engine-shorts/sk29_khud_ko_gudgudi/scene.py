"""Sachchi Kahaani #29 (Aisa Kyun? #2): Tum khud ko gudgudi kyun nahi kar sakte?
Animation engine + our bean cast. Built from sk28's scene.py (F(), cam2(), face(), sbox(), eyes())."""

import json
from math import pi, sin, cos, atan2
from pathlib import Path

import numpy as np

from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube, put, LEG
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


HOME = V(0, 0, 0)          # living room (day)
CLINIC = V(90, 0, 0)       # doctor
BRAIN = V(-90, 0, 0)       # inside the head: the guard's control room
LAB = V(0, 0, 90)          # scientists and the robot
OFFICE = V(0, 0, -90)      # late for office

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#2a9fd8", hair="spiky", haircol="#1f1716", buttons="", collar="", tall=0.95, fat=1.0)
dost = B("Dost", "#ff7a1a", hair="braid", haircol="#2a1a12", earrings=True, buttons="", collar="", tall=0.9, fat=0.92)
doc = B("Doctor", "#3bbf9a", hair="balding", haircol="#a9a3a3", glasses=True, mustache="walrus", beardcol="#b9b3b0", tie="#2a5fd0",
        tall=1.05, fat=1.1)
guard = B("Guard", "#b08a4a", hat="peaked", hatcol="#24306a", mustache="handlebar", beardcol="#1f1716", belt="#3a2414", buttons="#e8d9a0",
          tall=0.84, fat=1.22)
sci1 = B("Sci", "#7d3fb5", hair="bun", haircol="#1f1716", glasses=True, earrings=True, buttons="", tall=0.98, fat=0.9)
sci2 = B("Prof", "#f2c21c", hair="bald", beard="goatee", beardcol="#1f1716", bowtie="#e5262f", buttons="", tall=1.0, fat=1.15)
CAST = (hero, dost, doc, guard, sci1, sci2)

INK = "#24242c"
P = pose


# ---------------------------------------------------------------- helpers
def sbox(m, pos, size, col, R=np.eye(3), edge=0.012, e=0.22):
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(22, 16)
    b = np.sign(q) * np.abs(q) ** e
    nn = unit(np.sign(q) * np.abs(q) ** (2 - e) / size) @ R.T
    put(m, (b * size) @ R.T + pos, 81, col, edge, n=nn)


def eyes(m, c, R, s=1.0, look=0.0, blink=False):
    for x in (-0.09, 0.09):
        e = c + R @ V(x * s, 0, 0)
        blob(m, e, (0.07 * s, 0.085 * s if not blink else 0.012 * s, 0.03 * s), 81, "#fdfcf6", R, 0.008)
        if not blink:
            blob(m, e + R @ V(0.025 * s * look, -0.01, 0.025 * s), (0.032 * s, 0.038 * s, 0.01 * s), 81, "#16161c", R)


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


def wiggles(m, c, t, s=1.0, col="#ffd23a"):
    """little curved 'tickle' marks around a point"""
    for i in range(3):
        a = 2.1 * i + 0.6 + 0.3 * sin(9 * t + i)
        d = V(cos(a), sin(a), 0.3)
        p0 = c + d * 0.25 * s
        tube(m, [p0 + d * 0.12 * s * j + V(0, 0.04 * s * sin(j * 2 + 12 * t), 0) for j in range(4)], 0.022 * s, 81, col)


def stars(m, c, t, n=5, r=0.5, col="#ffd23a"):
    for i in range(n):
        a = 2 * pi * i / n + 3 * t
        blob(m, c + V(r * cos(a), 0.12 * sin(2 * a), r * sin(a)), (0.06, 0.06, 0.06), 81, col)


def tears(m, head, t, s=1.0):
    for sx in (-1, 1):
        u = (t * 2.2 + 0.5 * (sx > 0)) % 1
        blob(m, head + V(sx * (0.45 + 0.3 * u), 0.05 - 0.4 * u * u, 0.5), (0.05, 0.07, 0.05), 81, "#bfe6ff", edge=0.008)


# ---------------------------------------------------------------- props
def feather(m, base, R=np.eye(3), s=1.0):
    """peacock feather: stem along R's +y, green-blue vane, an 'eye' near the tip"""
    tube(m, [base, base + R @ V(0, 1.0 * s, 0)], 0.016 * s, 81, "#e8dcc0")
    for k in range(7):
        y = (0.25 + 0.1 * k) * s
        w = (0.1 + 0.05 * sin(pi * k / 6)) * s
        blob(m, base + R @ V(0, y, 0), (w, 0.07 * s, 0.015 * s), 81, "#2f9e6a" if k % 2 else "#3bbf9a", R)
    tip = base + R @ V(0, 0.9 * s, 0)
    blob(m, tip, (0.14 * s, 0.16 * s, 0.02 * s), 81, "#2f9e6a", R, 0.006)
    blob(m, tip + R @ V(0, 0, 0.012 * s), (0.08 * s, 0.1 * s, 0.015 * s), 81, "#f6c337", R)
    blob(m, tip + R @ V(0, 0, 0.022 * s), (0.045 * s, 0.06 * s, 0.012 * s), 81, "#1f3f9a", R)


def windkey(m, c, ang, back=V(0, 0, -1)):
    """wind-up toy key sticking out of the back (toward -z), turning"""
    a = c + back * 0.35
    tube(m, [c, a], 0.06, 81, "#c9a227", 0.01)
    Rk = rot(ang) if abs(float(back[1])) > 0.9 else rot(atan2(float(back[0]), float(back[2]))) @ roll(ang)
    for sx in (-1, 1):
        blob(m, a + Rk @ V(sx * 0.28, 0.05, 0), (0.25, 0.16, 0.04), 81, "#ffd23a", Rk, 0.014)


def clipboard(m, c, R=np.eye(3), s=1.0, mark=None):
    sbox(m, c, (0.3 * s, 0.4 * s, 0.02 * s), "#8a5a2a", R, 0.008, e=0.3)
    sbox(m, c + R @ V(0, -0.02 * s, 0.025 * s), (0.25 * s, 0.33 * s, 0.006 * s), "#fbf6e8", R, 0.004, e=0.3)
    sbox(m, c + R @ V(0, 0.37 * s, 0.035 * s), (0.1 * s, 0.05 * s, 0.02 * s), "#9aa0aa", R, 0.006, e=0.3)
    # drawing of a hand in the hero's colour = "your own hand"
    hp = c + R @ V(0, -0.02 * s, 0.04 * s)
    blob(m, hp, (0.09 * s, 0.1 * s, 0.01 * s), 81, hero.body, R, 0.006)
    for i, x in enumerate((-0.06, -0.02, 0.02, 0.06)):
        tube(m, [hp + R @ V(x * s, 0.08 * s, 0), hp + R @ V(x * 1.2 * s, (0.2 - 0.02 * abs(i - 1.5)) * s, 0)], 0.018 * s, 81, hero.body)
    tube(m, [hp + R @ V(-0.08 * s, 0.0, 0), hp + R @ V(-0.16 * s, 0.07 * s, 0)], 0.018 * s, 81, hero.body)
    if mark == "tick":       # green tick = "own hand, ignore"
        tube(m, [hp + R @ V(-0.12 * s, -0.12 * s, 0.01), hp + R @ V(-0.04 * s, -0.2 * s, 0.01), hp + R @ V(0.14 * s, 0.02 * s, 0.01)],
             0.022 * s, 81, "#2fa84f")
    elif mark == "q":
        qmark(m, hp + R @ V(0.12 * s, -0.08 * s, 0.02), 0.45 * s, "#e5262f")


def robot(m, c, t, R=np.eye(3), s=1.0, blink=False, look=0.0, wrist=None, glow=0.0):
    """small table robot: grey box body, big eyes, antenna; an arm to `wrist` holding a feather"""
    sbox(m, c + R @ V(0, 0.32 * s, 0), (0.36 * s, 0.32 * s, 0.3 * s), "#9aa6b5", R, 0.012, e=0.3)
    sbox(m, c + R @ V(0, 0.8 * s, 0), (0.28 * s, 0.2 * s, 0.24 * s), "#b8c2cf", R, 0.012, e=0.3)
    eyes(m, c + R @ V(0, 0.82 * s, 0.25 * s), R, 1.4 * s, look=look, blink=blink)
    tube(m, [c + R @ V(0, 1.0 * s, 0), c + R @ V(0.05 * s, 1.3 * s, 0)], 0.015 * s, 81, "#3a3d44")
    blob(m, c + R @ V(0.05 * s, 1.33 * s, 0), (0.06 * s,) * 3, 81, "#ff4f2a" if glow < 0.5 else "#ffd23a", edge=0.006)
    blob(m, c + R @ V(0, 0.32 * s, 0.31 * s), (0.12 * s, 0.12 * s, 0.02 * s), 81, "#e5262f", R, 0.006)   # the red knob
    tube(m, [c + R @ V(0, 0.32 * s, 0.33 * s), c + R @ V(0.09 * s * cos(glow * 4), 0.32 * s + 0.09 * s * sin(glow * 4), 0.34 * s)],
         0.018 * s, 81, "#fbfbf7")
    if wrist is not None:
        sh = c + R @ V(0.36 * s, 0.45 * s, 0)
        el = (sh + wrist) / 2 + V(0, 0.35 * s, 0)
        tube(m, [sh, el, wrist], 0.035 * s, 81, "#7d8796", 0.008)
        blob(m, el, (0.06 * s,) * 3, 81, "#5a6474", edge=0.006)


def joystick(m, base, ang):
    sbox(m, base, (0.18, 0.06, 0.18), "#3a3d44", edge=0.008)
    tip = base + V(0.35 * sin(ang), 0.42, 0.12 * cos(ang))
    tube(m, [base, tip], 0.03, 81, "#5a6474")
    blob(m, tip, (0.08,) * 3, 81, "#e5262f", edge=0.008)
    return tip


def wclock(m, c, s=1.0, hour=0.0, minute=0.0):
    blob(m, c, (0.9 * s, 0.9 * s, 0.06 * s), 81, "#fbfbf7", edge=0.0)
    halo(m, c + V(0, 0, 0.03), 0.92 * s, "#e5262f", np.eye(3), 0.07 * s)
    for i in range(12):
        a = 2 * pi * i / 12
        blob(m, c + V(0.75 * s * sin(a), 0.75 * s * cos(a), 0.06), (0.05 * s,) * 3, 81, INK)
    tube(m, [c + V(0, 0, 0.08), c + V(0.45 * s * sin(hour), 0.45 * s * cos(hour), 0.08)], 0.05 * s, 81, INK)
    tube(m, [c + V(0, 0, 0.1), c + V(0.7 * s * sin(minute), 0.7 * s * cos(minute), 0.1)], 0.035 * s, 81, INK)
    blob(m, c + V(0, 0, 0.11), (0.07 * s,) * 3, 81, "#e5262f")


def panel(m, o, lever, needle, flash=0.0):
    """the guard's control panel: grey desk, meter board with the TICKLE sign, a big lever (1 up, 0 down)"""
    sbox(m, o + V(0, 0.7, 0), (0.75, 0.7, 0.35), "#5f7fa8", edge=0.012, e=0.3)
    for i, col in enumerate(("#ffd23a", "#2fa84f", "#e5262f")):
        blob(m, o + V(-0.45 + 0.2 * i, 1.42, 0.15), (0.06, 0.03, 0.06), 81, col, edge=0.006)
    # meter board above
    bc = o + V(0, 2.25, -0.15)
    sbox(m, bc, (0.7, 0.45, 0.05), "#fbfbf7", edge=0.014, e=0.3)
    mc = bc + V(0, -0.28, 0.07)
    cols = ("#2fa84f", "#8fd14f", "#ffd23a", "#ff7a1a", "#e5262f")
    for i, col in enumerate(cols):
        halo(m, mc, 0.5, col, np.eye(3), 0.06, 7, pi - pi * i / 5, pi - pi * (i + 1) / 5)
    a = pi - pi * needle
    tube(m, [mc + V(0, 0, 0.03), mc + V(0.46 * cos(a), 0.46 * sin(a), 0.03)], 0.03, 81, INK)
    blob(m, mc + V(0, 0, 0.04), (0.06,) * 3, 81, INK)
    m.box(bc + V(0, 0.62, 0.02), V(1.3, 0.34, 0.06), 50)              # "TICKLE"
    if flash > 0.02:
        for i in range(6):
            q = 2 * pi * i / 6
            tube(m, [bc + V(0.9 * cos(q), 0.65 * sin(q), 0.1), bc + V((0.9 + 0.3 * flash) * cos(q), (0.65 + 0.25 * flash) * sin(q), 0.1)],
                 0.03, 81, "#ffd23a")
    # lever on the right side
    pv = o + V(0.82, 1.15, 0.1)
    a = lerp(-0.9, 0.9, lever)
    tip = pv + V(0.1, 0.75 * sin(a), 0.75 * cos(a) * 0.35 + 0.05)
    blob(m, pv, (0.1, 0.1, 0.1), 81, "#3a3d44", edge=0.008)
    tube(m, [pv, tip], 0.04, 81, "#9aa0aa", 0.006)
    blob(m, tip, (0.12,) * 3, 81, "#e5262f", edge=0.01)
    return tip


# ---------------------------------------------------------------- worlds
def room(m, o, floor, wall, side):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), floor, edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, -4.8), (13, 7, 0.2), wall, edge=0.0, e=0.4)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 7.5, 7, 2), (0.2, 7, 8), side, edge=0.0, e=0.4)


SOFA_Z = -2.6


def home(m, o):
    room(m, o, "#d0965a", "#6fbfb2", "#5fb0a4")
    # sofa
    sbox(m, o + V(0, 0.45, SOFA_Z), (2.2, 0.42, 0.75), "#e5262f", edge=0.014, e=0.3)
    sbox(m, o + V(0, 1.35, SOFA_Z - 0.6), (2.2, 0.55, 0.2), "#c81e2a", edge=0.014, e=0.3)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 2.25, 1.0, SOFA_Z), (0.22, 0.45, 0.75), "#c81e2a", edge=0.012, e=0.3)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 1.2, 1.4, SOFA_Z - 0.38), (0.35, 0.3, 0.1), "#ffd23a", edge=0.01, e=0.3)   # cushions
    # window with blue sky
    sbox(m, o + V(-3.4, 4.3, -4.55), (1.2, 1.0, 0.06), "#7fc8f2", edge=0.012, e=0.3)
    for p, q in ((V(-4.6, 3.3, -4.5), V(-4.6, 5.3, -4.5)), (V(-2.2, 3.3, -4.5), V(-2.2, 5.3, -4.5)), (V(-3.4, 3.3, -4.5), V(-3.4, 5.3, -4.5)),
                 (V(-4.6, 3.3, -4.5), V(-2.2, 3.3, -4.5)), (V(-4.6, 5.3, -4.5), V(-2.2, 5.3, -4.5))):
        tube(m, [o + p, o + q], 0.06, 81, "#f2efe6")
    blob(m, o + V(-3.0, 4.8, -4.48), (0.3, 0.12, 0.02), 81, "#fbfbf7")
    # frames on the wall
    sbox(m, o + V(1.6, 4.0, -4.55), (0.7, 0.5, 0.04), "#ffcc33", edge=0.01, e=0.3)
    blob(m, o + V(1.6, 4.0, -4.5), (0.3, 0.3, 0.02), 81, "#2a7bd8")
    sbox(m, o + V(3.2, 4.4, -4.55), (0.45, 0.6, 0.04), "#e23a6a", edge=0.01, e=0.3)
    # plant and lamp
    p = o + V(4.0, 0, -3.6)
    tube(m, [p + V(0, 0.1, 0), p + V(0, 0.8, 0)], 0.42, 81, "#b5562e", 0.012)
    blob(m, p + V(0, 1.5, 0), (0.65, 0.7, 0.55), 81, "#3b8a3a", edge=0.012)
    q = o + V(-4.2, 0, -3.4)
    tube(m, [q, q + V(0, 2.2, 0)], 0.05, 81, "#6a4220")
    blob(m, q + V(0, 2.4, 0), (0.35, 0.3, 0.35), 81, "#ffd27a", edge=0.01)
    # rug
    blob(m, o + V(0, 0.01, 0.2), (2.6, 0.012, 1.5), 81, "#f6c337", edge=0.0)


def clinic(m, o):
    room(m, o, "#c9a57a", "#7dbfa4", "#6cb094")
    sbox(m, o + V(-0.6, 0.65, -0.4), (1.1, 0.65, 0.5), "#8a5a2a", edge=0.012, e=0.3)       # desk
    sbox(m, o + V(-0.6, 1.33, -0.4), (1.2, 0.05, 0.6), "#a86c34", edge=0.01, e=0.3)
    # red cross sign and a body chart
    sbox(m, o + V(1.6, 4.4, -4.55), (0.55, 0.55, 0.04), "#fbfbf7", edge=0.01, e=0.3)
    sbox(m, o + V(1.6, 4.4, -4.5), (0.12, 0.38, 0.03), "#e5262f", e=0.3)
    sbox(m, o + V(1.6, 4.4, -4.5), (0.38, 0.12, 0.03), "#e5262f", e=0.3)
    sbox(m, o + V(-2.6, 4.0, -4.55), (0.6, 0.9, 0.04), "#fbfbf7", edge=0.01, e=0.3)
    blob(m, o + V(-2.6, 4.5, -4.5), (0.15, 0.15, 0.02), 81, "#f4b89a")
    sbox(m, o + V(-2.6, 3.9, -4.5), (0.22, 0.4, 0.02), "#7fc8f2", e=0.3)
    # bed
    sbox(m, o + V(3.4, 0.7, -2.6), (1.6, 0.12, 0.7), "#fbfbf7", edge=0.012, e=0.3)
    sbox(m, o + V(3.4, 0.35, -2.6), (1.5, 0.3, 0.6), "#5f7fa8", edge=0.012, e=0.3)


def brain(m, o):
    room(m, o, "#b0709a", "#d86a96", "#cc5e8c")
    # brain folds on the walls
    for j in range(6):
        y = 2.2 + 1.3 * j
        pts = [o + V(x, y + 0.35 * sin(1.7 * x + j), -4.55) for x in np.linspace(-6.5, 6.5, 40)]
        tube(m, pts, 0.09, 81, "#b84a7a")
    for sx in (-1, 1):
        for j in range(5):
            y = 2.0 + 1.4 * j
            pts = [o + V(sx * 7.28, y + 0.35 * sin(1.9 * z + j), z) for z in np.linspace(-4.5, 6.0, 30)]
            tube(m, pts, 0.09, 81, "#b04476")
    # little lights (nerves) and a stool
    for i in range(7):
        blob(m, o + V(-5 + 1.6 * i, 6.5 + 0.4 * sin(i), -4.4), (0.12, 0.12, 0.05), 81, "#ffd23a", edge=0.008)
    tube(m, [o + V(-2.6, 0, 0.6), o + V(-2.6, 0.7, 0.6)], 0.06, 81, "#6a4220")
    blob(m, o + V(-2.6, 0.75, 0.6), (0.35, 0.06, 0.35), 81, "#8a5a2a", edge=0.008)


def lab(m, o):
    room(m, o, "#c9a57a", "#8fbcd8", "#7fb0d0")
    sbox(m, o + V(0, 1.22, 0), (1.6, 0.05, 0.7), "#fbfbf7", edge=0.012, e=0.3)          # table
    for sx in (-1, 1):
        for sz in (-1, 1):
            tube(m, [o + V(sx * 1.45, 0, sz * 0.55), o + V(sx * 1.45, 1.18, sz * 0.55)], 0.05, 81, "#5a6474")
    # shelves with flasks
    sbox(m, o + V(-2.8, 3.6, -4.5), (1.4, 0.06, 0.35), "#8a5a2a", edge=0.01)
    for i, col in enumerate(("#8fd14f", "#ff4f6a", "#7fc8f2", "#f6c337")):
        c = o + V(-3.8 + 0.65 * i, 3.95, -4.45)
        blob(m, c, (0.17, 0.22, 0.17), 81, col, edge=0.01)
        tube(m, [c + V(0, 0.15, 0), c + V(0, 0.45, 0)], 0.06, 81, "#dfe2e8", 0.006)
    sbox(m, o + V(2.6, 4.2, -4.55), (1.0, 0.7, 0.04), "#24306a", edge=0.012, e=0.3)      # blackboard
    for i in range(3):
        tube(m, [o + V(1.9, 4.5 - 0.3 * i, -4.5), o + V(3.1 - 0.3 * i, 4.5 - 0.3 * i, -4.5)], 0.025, 81, "#fbfbf7")


def office(m, o):
    room(m, o, "#b9905a", "#8aa3cc", "#7a94c0")
    sbox(m, o + V(1.6, 0.65, -1.2), (1.0, 0.65, 0.5), "#6a4220", edge=0.012, e=0.3)
    sbox(m, o + V(1.6, 1.4, -1.3), (0.45, 0.3, 0.05), "#3a3d44", edge=0.01, e=0.3)       # monitor
    tube(m, [o + V(-3.6, 0, -3.8), o + V(-3.6, 1.0, -3.8)], 0.35, 81, "#b5562e", 0.012)
    blob(m, o + V(-3.6, 1.7, -3.8), (0.6, 0.7, 0.5), 81, "#3b8a3a", edge=0.012)


def world(m):
    a = np.linspace(-200, 200, 161)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    home(m, HOME)
    clinic(m, CLINIC)
    brain(m, BRAIN)
    lab(m, LAB)
    office(m, OFFICE)


# ---------------------------------------------------------------- places
HP = HOME + V(0.95, 0, 0.5)        # hero standing (home)
FP = HOME + V(-1.0, 0, 0.5)        # friend standing
HY, FY = -0.55, 0.6                 # they face each other, ~35 deg to camera
CP = HOME + V(0.0, 0, 0.6)          # hero alone, centre (follow beat)
SEAT = HOME + V(0.55, 0, SOFA_Z + 0.2)
DOCP = CLINIC + V(-0.6, 0, -1.2)    # doctor behind the desk
PATP = CLINIC + V(1.2, 0, 0.5)      # hero as the patient
PAN = BRAIN + V(-0.4, 0, -0.3)      # control panel
GP = BRAIN + V(0.75, 0, 0.45)       # guard
LH = LAB + V(0, 0, -0.85)           # hero behind the lab table
ROBO = LAB + V(-1.15, 1.25, -0.05)  # robot on the table
PALM = LAB + V(-0.42, 1.33, -0.15)  # hero's left palm, up on the table
STICK = LAB + V(0.55, 1.27, -0.1)
S1 = LAB + V(-1.3, 0, -1.05)
S2 = LAB + V(1.3, 0, -1.05)
OP = OFFICE + V(0, 0, 0.4)

HEAD = lambda o, sp: o + V(0, LEG * sp.tall + 1.67, 0)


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


MID = (HP + FP) / 2
OPEN = F(MID + V(0, 0, 0), 1.85, 8.7, 4, 1.2, 42)
DAY = "noon"


def build_shots():
    S = []
    add = lambda name, t0, fr, light=DAY, punch=None: S.append((name, t0, fr, light, punch))
    hh, fh = HEAD(HP, hero), HEAD(FP, dost)
    # 1 the friend's finger / you laugh / your own hand: nothing / why?
    add("finger", 0.0, OPEN, DAY, None)
    add("laugh", Lw(0, 6) - 0.05, F(hh, -0.35, 5.2, -20, 0.6, 38), DAY, Lw(0, 9))
    add("self", Lw(0, 12) - 0.05, F(CP, 2.2, 6.4, 6, 0.9, 40), DAY, Lw(0, 14))
    add("kyun", Lw(0, 16) - 0.05, F(HEAD(CP, hero), -0.1, 4.6, -8, 0.4, 38), DAY, None)
    # 2 feather
    add("pankh", L(1) - 0.04, F(CP, 2.0, 6.6, 14, 1.0, 40), DAY, Lw(1, 3))
    add("sapaat", Lw(1, 5) - 0.05, F(HEAD(CP, hero), -0.15, 4.4, -6, 0.3, 36), DAY, Lw(1, 7))
    # 3 both hands, eyes shut, barely
    add("dono", L(2) - 0.04, F(CP, 2.0, 6.8, -12, 1.1, 40), DAY, Lw(2, 3))
    add("halka", Lw(2, 6) - 0.05, F(HEAD(CP, hero), -0.2, 4.6, 10, 0.3, 36), DAY, Lw(2, 9))
    # 4 friend: broken toy
    add("bola", L(3) - 0.04, F(fh, -0.4, 5.4, 22, 0.5, 38), DAY, Lw(3, 2))
    add("toy", Lw(3, 4) - 0.05, F(MID + V(0.3, 0, 0), 1.7, 9.0, 34, 1.3, 44), DAY, Lw(3, 6))
    # 5 doctor
    add("doctor", L(4) - 0.04, F(CLINIC + V(0.3, 0, -0.3), 1.8, 9.6, 10, 1.6, 44), DAY, Lw(4, 2))
    add("patient", Lw(4, 4) - 0.05, F(HEAD(DOCP, doc), -0.45, 5.4, 12, 0.5, 38), DAY, Lw(4, 6))
    add("boring", Lw(4, 8) - 0.05, F(HEAD(PATP, hero), -0.3, 5.0, -16, 0.6, 38), DAY, Lw(4, 9))
    # 6 inside the head: the guard
    add("head", L(5) - 0.04, F(HEAD(CP, hero), 0.2, 5.8, 0, 0.3, 38), DAY, Lw(5, 3))
    add("brain", Lw(5, 5) - 0.05, F(BRAIN + V(0.2, 0, 0), 1.9, 9.6, 6, 1.4, 44), "dawn", Lw(5, 10))
    add("guard", Lw(5, 12) - 0.05, F(HEAD(GP, guard), -0.35, 4.8, -10, 0.4, 38), "dawn", None)
    # 7 hand about to move / guard reads the plan / ignore / lever down
    add("hand", L(6) - 0.04, F(CP, 2.1, 6.0, 18, 0.9, 40), DAY, Lw(6, 4))
    add("plan", Lw(6, 6) - 0.05, F(GP + V(-0.3, 0, 0), 2.0, 5.6, -14, 0.5, 40), "dawn", Lw(6, 7))
    add("ignore", Lw(6, 11) - 0.05, F(HEAD(GP, guard), -0.4, 5.0, 14, 0.4, 38), "dawn", Lw(6, 14))
    add("lever", Lw(6, 15) - 0.05, F(BRAIN + V(0.2, 0, 0), 1.9, 7.4, 8, 0.6, 44), "dawn", Lw(6, 19))
    # 8 the follow joke
    add("allq", L(7) - 0.04, F(CP, 2.3, 7.0, 4, 0.6, 40), DAY, Lw(7, 5))
    add("apna", Lw(7, 12) - 0.05, F(CP, 2.25, 5.8, -14, 0.6, 40), DAY, Lw(7, 17))
    add("agar", Lw(7, 20) - 0.05, F(CP, 2.4, 5.4, 6, 0.1, 40), DAY, Lw(7, 23))
    add("stare", Lw(7, 25) - 0.05, F(CP + V(0.5, 0, 0), 2.2, 7.4, 4, -0.1, 42), DAY, None)
    # 9 scientists, robot
    add("lab", L(8) - 0.04, F(LAB + V(0, 0, 0.1), 1.9, 11.5, 6, 1.5, 44), DAY, Lw(8, 5))
    add("robot", Lw(8, 7) - 0.05, F(ROBO, 0.75, 3.0, 12, 0.3, 38), DAY, Lw(8, 8))
    # 10 the handle, the palm, a tiny delay
    add("handle", L(9) - 0.04, F(LAB + V(0, 0, -0.4), 1.9, 7.6, -10, 1.4, 42), DAY, Lw(9, 3))
    add("palm", Lw(9, 6) - 0.05, F(LAB + V(-0.35, 0, -0.4), 1.7, 5.4, 18, 0.9, 40), DAY, Lw(9, 7))
    add("late", Lw(9, 11) - 0.05, F(LAB + V(-0.2, 0, -0.5), 1.9, 6.4, 26, 0.8, 40), DAY, Lw(9, 14))
    # 11 guard confused
    add("guard2", L(10) - 0.04, F(GP + V(-0.2, 0, 0), 2.0, 5.4, -8, 0.5, 40), "dawn", Lw(10, 4))
    add("watch", Lw(10, 6) - 0.05, F(HEAD(GP, guard), -0.4, 4.8, 12, 0.3, 38), "dawn", Lw(10, 9))
    add("confuse", Lw(10, 11) - 0.05, F(HEAD(GP, guard), -0.3, 4.4, -6, 0.2, 36), "dawn", None)
    # 12 lever up, you laugh
    add("up", L(11) - 0.04, F(BRAIN + V(0.2, 0, 0), 1.9, 7.4, -6, 0.6, 44), "dawn", Lw(11, 1))
    add("hansa", Lw(11, 2) - 0.05, F(HEAD(LH, hero), -0.5, 5.4, -8, 0.4, 38), DAY, Lw(11, 8))
    # 13 more delay, more tickle
    add("knob", L(12) - 0.04, F(LAB + V(-1.15, 0, 0.0), 1.8, 7.2, -15, 0.8, 42), DAY, Lw(12, 1))
    add("zyada", Lw(12, 3) - 0.05, F(LAB + V(-0.2, 0, -0.5), 1.8, 7.4, 8, 1.0, 42), DAY, Lw(12, 5))
    # 14 be late to yourself / like every morning at office
    add("matlab", L(13) - 0.04, F(CP, 2.1, 6.2, 10, 0.8, 40), DAY, Lw(13, 6))
    add("ghadi", Lw(13, 8) - 0.05, F(HEAD(CP, hero), -0.5, 4.8, -14, 0.4, 38), DAY, Lw(13, 9))
    add("office", Lw(13, 12) - 0.05, F(OFFICE + V(0.4, 0, 0), 2.6, 9.2, 6, 0.9, 44), DAY, Lw(13, 15))
    # 15 the friend wants the robot too
    add("dost", L(14) - 0.04, F(HEAD(FP, dost), -0.55, 5.4, 18, 0.5, 38), DAY, Lw(14, 6))
    add("safe", Lw(14, 10) - 0.05, F(MID, 1.7, 10.0, -10, 1.2, 44), DAY, Lw(14, 12))
    add("back", Le(14, 14) - 0.12, OPEN, DAY, None)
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


_STARTS = {}


def n_start(n):
    if n not in _STARTS:
        _STARTS[n] = [s.start for s in SHOTS if s.name == n][0]
    return _STARTS[n]


FL_END = Le(7, 26)          # "karna."
BEAT1 = L(8)


# ---------------------------------------------------------------- acting
def stand(m, t, sp, o, yaw=0.0, expr="neutral", hands=None, talk=0, nod=0.0, turn=0.0, lean=0.0, bob=0.0):
    return P(m, t, sp, o, yaw=yaw, hands=hands, expression=expr, talk=talk, nod=nod, turn=turn, lean=lean, bob=bob, id=sp.name)


def sides(sp, o, yaw, t, amp=0.06, sp_=14.0):
    """both hands at the person's own belly sides, wiggling (tickling)"""
    h = hipof(sp, o)
    A = rot(yaw)
    w = amp * sin(sp_ * t)
    return [h + A @ V(-0.62, 0.5 + w, 0.32), h + A @ V(0.62, 0.5 - w, 0.32)], [h + A @ V(-0.75, 0.55, 0.3), h + A @ V(0.75, 0.55, 0.3)]


def laugh_bob(t, k=1.0):
    return 0.07 * k * abs(sin(11 * t))


def friend_finger(m, t, u, tgt_side=-1):
    """friend reaches her right hand to the hero's side; u = 0 far .. 1 touching"""
    fh = hipof(dost, FP)
    hh = hipof(hero, HP)
    near = hh + rot(HY) @ V(0.68 * tgt_side, 0.55, 0.35)
    far = fh + rot(FY) @ V(0.7, 0.55, 0.45)
    hand = lerp(far, near, u) + V(0, 0.03 * sin(16 * t), 0.02 * sin(13 * t))
    if u > 0.25:
        wiggles(m, hand + V(0, 0.05, 0.1), t, 0.8)
    return hand


def home_pair(m, t, u, hexpr, fexpr, hero_laugh=0.0, ftalk=0, key=False):
    hand = friend_finger(m, t, u)
    stand(m, t, dost, FP, FY, fexpr, hands=[None, hand], talk=ftalk, nod=0.05 * sin(3 * t))
    lb = laugh_bob(t, hero_laugh)
    hs, _ = sides(hero, HP, HY, t, 0.05)
    hd, H = stand(m, t, hero, HP, HY + 0.12 * hero_laugh * sin(9 * t), hexpr, hands=hs if hero_laugh > 0.3 else None,
                  lean=-0.12 * hero_laugh * abs(sin(5 * t)), bob=lb)
    if hero_laugh > 0.5:
        tears(m, hd, t)
    if key:
        windkey(m, hd + V(0, 0.55, 0), 4 * t, V(0, 1, 0))
    return hd


def home_scene(m, t, n):
    if n in ("finger", "back", "laugh"):
        t0 = 0.0 if n != "back" else n_start("back") - 1.4
        u = ease(t0 + 0.1, t0 + 1.6, t) if n != "laugh" else 1.0
        lk = ease(Lw(0, 6) - 0.4, Lw(0, 7), t) if n != "back" else ease(t0 + 1.2, t0 + 1.6, t)
        ex = face(t, "excited", [(Lw(0, 6) - 0.4, 90, "laugh")]) if n != "back" else face(t, "scared", [(t0 + 1.25, 90, "laugh")])
        if n == "back" and t < Le(14, 14):
            ex = "scared"
        home_pair(m, t, u, ex, face(t, "sly", [(Lw(0, 6), 90, "smirk")]), lk)
        return
    if n == "self":
        hs, _ = sides(hero, CP, 0.0, t, 0.07)
        stand(m, t, hero, CP, 0.0, face(t, "determined", [(Lw(0, 14), 90, "neutral")]), hands=hs)
        return
    if n == "kyun":
        hs, _ = sides(hero, CP, 0.0, t, 0.05)
        hd, _ = stand(m, t, hero, CP, 0.0, face(t, "neutral", [(Lw(0, 16) + 0.15, 90, "confused")]), hands=hs, turn=0.1 * sin(2 * t))
        qmark(m, hd + V(0.95, 0.35, 0.3), ease(Lw(0, 16), Lw(0, 16) + 0.3, t), s=1.2)
        return
    if n in ("pankh", "sapaat"):
        h = hipof(hero, CP)
        w = 0.08 * sin(15 * t)
        fhand = h + V(0.55, 0.85 + w, 0.55)          # right hand brushes the feather on his neck/side
        if n == "pankh":
            up_ = ease(L(1), Lw(1, 2), t)
            fhand = lerp(h + V(0.75, 0.3, 0.3), h + V(0.75, 1.5, 0.45), up_) if t < Lw(1, 3) else fhand
            ex = face(t, "neutral", [(Lw(1, 3), 90, "determined")])
        else:
            ex = face(t, "neutral", [(Lw(1, 7), Lw(1, 7) + 0.6, "squint"), (Lw(1, 7) + 0.6, 90, "neutral")])
        hd, _ = stand(m, t, hero, CP, 0.15, ex, hands=[None, fhand], turn=-0.15)
        feather(m, fhand + V(0, 0.05, 0.08), roll(0.6 + 0.2 * sin(15 * t)) @ tilt(0.3), 0.8)
        return
    if n in ("dono", "halka"):
        hs, _ = sides(hero, CP, 0.0, t, 0.09, 18)
        if n == "dono":
            ex = face(t, "determined", [(Lw(2, 3), 90, "blink")])
        else:
            ex = face(t, "blink", [(Lw(2, 9), Lw(2, 10) + 0.25, "smirk"), (Lw(2, 10) + 0.25, 90, "tired")])
        stand(m, t, hero, CP, 0.0, ex, hands=hs, nod=0.1, bob=0.02 * abs(sin(9 * t)))
        return
    if n in ("bola", "toy"):
        tk = talk_shape(WORDS, t, line=3) if t >= Lw(3, 2) else 0
        fx = face(t, "laugh", [(Lw(3, 2), 90, "smirk")]) if n == "bola" else face(t, "smirk", [(Lw(3, 6), 90, "laugh")])
        stand(m, t, dost, FP, FY + 0.25, fx, talk=tk, hands=[hipof(dost, FP) + V(-0.6, 0.4, 0.4), hipof(dost, FP) + V(0.6, 1.4, 0.45)],
              nod=0.08 * sin(9 * t))
        key = n == "toy" and t > Lw(3, 6) - 0.15
        hx = face(t, "tired", [(Lw(3, 6), 90, "sad")])
        hd, _ = stand(m, t, hero, HP, HY, hx, nod=0.15)
        if key:
            k = ease(Lw(3, 6) - 0.15, Lw(3, 6) + 0.15, t)
            windkey(m, hd + V(0, 0.55 + 0.25 * (1 - k), 0), 3 * t, V(0, 1, 0))
        return
    if n in ("head",):
        k = ease(Lw(5, 3) - 0.2, Lw(5, 5), t)
        hd, _ = stand(m, t, hero, CP, 0.0, face(t, "thinking", [(Lw(5, 3), 90, "confused")]), turn=0.05 * sin(2 * t))
        if k > 0.02:    # a little door opens on top of the head
            halo(m, hd + V(0, 0.68, 0), 0.25 * k, "#ffd23a", tilt(pi / 2), 0.035)
            blob(m, hd + V(0, 0.66, 0), (0.24 * k, 0.02, 0.24 * k), 81, "#f7a6c4")
            stars(m, hd + V(0, 0.95, 0), t, 4, 0.35 * k)
        return
    if n in ("hand",):
        h = hipof(hero, CP)
        k = ease(L(6), Lw(6, 2), t)
        hand = lerp(h + V(0.7, 0.2, 0.3), h + V(0.65, 1.1, 0.6), k)
        hd, _ = stand(m, t, hero, CP, 0.0, face(t, "sly", [(Lw(6, 4), 90, "determined")]), hands=[None, hand], turn=0.15)
        if t > Lw(6, 4) - 0.1:      # dotted "plan" arrow from the hand to his side
            for i in range(6):
                u = i / 5
                p = lerp(hand, h + V(-0.2, 0.55, 0.45), u) + V(0, 0.35 * sin(pi * u), 0.15)
                if ease(Lw(6, 4) - 0.1, Lw(6, 5) + 0.2, t) > u:
                    blob(m, p, (0.05,) * 3, 81, "#ffd23a")
        return
    if n in ("allq", "apna", "agar", "stare"):
        h = hipof(hero, CP)
        if n == "allq":
            hd, _ = stand(m, t, hero, CP, 0.0, face(t, "happy", [(Lw(7, 5), 90, "excited")]),
                          hands=[h + V(-0.7, 1.0 + 0.15 * abs(sin(4 * t)), 0.5), h + V(0.7, 1.0 + 0.15 * abs(sin(4 * t + 1)), 0.5)])
            for i, (d, s0) in enumerate(((V(-1.0, -0.5, 0.3), Lw(7, 5)), (V(1.0, -0.2, 0.3), Lw(7, 6)), (V(-0.95, 0.45, 0.3), Lw(7, 8)))):
                qmark(m, hd + d + V(0, 0.05 * sin(3 * t + i), 0), ease(s0 - 0.1, s0 + 0.25, t), ["#ffd23a", "#e23a6a", "#2fa84f"][i], 0.75)
            return
        if n == "apna":
            hs, _ = sides(hero, CP, 0.0, t, 0.08, 16)
            stand(m, t, hero, CP, 0.0, face(t, "determined", [(Lw(7, 17), 90, "neutral")]), hands=hs)
            return
        if n == "agar":
            up_ = ease(Lw(7, 20), Lw(7, 20) + 0.35, t)
            shake = 0.3 * sin(13 * t) * ease(Lw(7, 24), Lw(7, 25), t)
            stand(m, t, hero, CP, 0.0, face(t, "smirk", [(Lw(7, 22), 90, "sly")]), turn=shake, lean=0.2 * up_,
                  hands=[None, h + V(0.55, 0.9 + 0.6 * up_, 0.6)])
            return
        end = FL_END + 0.05
        shake = 0.26 * sin(13 * t) * (1 - ease(end - 0.15, end, t))
        stand(m, t, hero, CP, 0.0, face(t, "sly", [(end, 90, "neutral"), (end + 0.55, end + 0.65, "blink")]), turn=shake)
        k = ease(end + 0.05, end + 0.45, t)
        if k > 0.01:    # the guard slides in with his clipboard and stares too
            bl = end + 0.8 < t < end + 0.9
            go = CP + V(2.4 - 1.25 * k, 0, 0.2)
            gh = hipof(guard, go)
            stand(m, t, guard, go, -0.15, "blink" if bl else "neutral", hands=[gh + V(-0.45, 0.6, 0.45), gh + V(0.5, 0.3, 0.3)])
            clipboard(m, gh + V(-0.45, 0.75, 0.5), rot(0.1), 0.8, "tick")
        return
    if n in ("matlab", "ghadi"):
        h = hipof(hero, CP)
        if n == "matlab":
            hd, _ = stand(m, t, hero, CP, 0.0, face(t, "thinking", [(Lw(13, 6), 90, "confused")]),
                          hands=[h + V(-0.6, 0.4, 0.4), h + V(0.65, 1.0, 0.5)], turn=0.1 * sin(2 * t))
            # thought cloud: a little hero laughing at a mirror-self running late
            k = ease(L(13), Lw(13, 2), t)
            cc = hd + V(0.85, 0.85, 0.1)
            blob(m, cc, (0.6 * k + 0.01, 0.42 * k + 0.01, 0.05), 81, "#fbfbf7", edge=0.012)
            for i, d in enumerate((0.16, 0.1)):
                blob(m, hd + V(0.55 + 0.18 * i, 0.4 + 0.1 * i, 0.1), (d,) * 3, 81, "#fbfbf7", edge=0.008)
            if k > 0.5:
                wclock(m, cc + V(0, 0, 0.08), 0.28, 2 * t, 12 * t)
            return
        k = ease(Lw(13, 8) - 0.1, Lw(13, 9), t)
        wr = lerp(h + V(-0.65, 0.3, 0.3), h + V(-0.6, 1.05, 0.65), k)
        hd, _ = stand(m, t, hero, CP, 0.0, face(t, "neutral", [(Lw(13, 9), 90, "shock")]), hands=[wr, None], nod=0.15 * k)
        blob(m, wr + V(0.05, 0.08, 0.06), (0.1, 0.1, 0.03), 81, "#fbfbf7", edge=0.01)     # wristwatch
        return
    if n in ("dost", "safe"):
        if n == "dost":
            fh = hipof(dost, FP)
            k = ease(L(14), Lw(14, 6), t)
            stand(m, t, dost, FP, FY + 0.3, face(t, "happy", [(Lw(14, 6), 90, "sly")]),
                  hands=[fh + V(-0.4, 0.6, 0.55), fh + V(0.45, 0.6, 0.55)], nod=0.05 * sin(3 * t))
            robot(m, fh + V(0.02, 0.62, 0.62), t, rot(FY + 0.3), 0.6 * (0.6 + 0.4 * k), blink=(int(t * 3) % 5 == 0), look=0.4)
            if t > Lw(14, 6):
                stars(m, fh + V(0, 1.6, 0.6), t, 5, 0.45)
            return
        # the robot (in her hands) reaches a feather to the hero, who backs off scared
        fh = hipof(dost, FP)
        stand(m, t, dost, FP, FY, "sly", hands=[fh + V(0.1, 0.55, 0.6), fh + V(0.7, 0.6, 0.55)])
        rc = fh + V(0.35, 0.62, 0.65)
        k = ease(L(14) + 2.2, Lw(14, 12), t)
        hh = hipof(hero, HP)
        wrist = lerp(rc + V(0.6, 0.5, 0.1), hh + rot(HY) @ V(-0.7, 0.55, 0.4), k)
        robot(m, rc, t, rot(FY), 0.5, look=0.6, wrist=wrist)
        feather(m, wrist, roll(-1.2 + 0.3 * sin(14 * t)), 0.55)
        stand(m, t, hero, HP + V(0.12 * k, 0, 0), HY + 0.4, face(t, "worried", [(Lw(14, 12), 90, "scared")]),
              hands=[hh + V(-0.6, 1.3, 0.5), hh + V(0.6, 1.3, 0.5)], lean=-0.15 * k)
        return


def clinic_scene(m, t, n):
    dh = hipof(doc, DOCP)
    tk = talk_shape(WORDS, t, line=4) if n == "patient" or (n == "boring" and t < Lw(4, 10) + 0.4) else 0
    nod = 0.3 if n == "doctor" and t < Lw(4, 3) else 0.05 * sin(4 * t)
    stand(m, t, doc, DOCP, -0.3, face(t, "thinking", [(Lw(4, 4), 90, "neutral"), (Lw(4, 9), 90, "smirk")]), talk=tk, nod=nod,
          hands=[dh + V(-0.55, 0.75, 0.45), dh + V(0.6, 0.35, 0.3)])
    clipboard(m, dh + V(-0.55, 0.9, 0.5), rot(-0.3) @ tilt(-0.4 if t < Lw(4, 4) else -0.1), 0.85)
    ph = hipof(hero, PATP)
    stand(m, t, hero, PATP, -0.55, face(t, "worried", [(Lw(4, 9), 90, "sad")]), nod=0.2 if t > Lw(4, 9) else 0.0)
    if n == "boring" and t > Lw(4, 9):         # a big grey "boring" stamp cloud above the patient
        k = ease(Lw(4, 9), Lw(4, 9) + 0.25, t)
        c = HEAD(PATP, hero) + V(0, 0.95, 0.2)
        for i in range(5):
            blob(m, c + V(-0.4 + 0.2 * i, 0.06 * sin(i * 2), 0), (0.2 * k, 0.15 * k, 0.1 * k), 81, "#9aa0aa", edge=0.008)


def brain_scene(m, t, n):
    gh = hipof(guard, GP)
    lever, needle, flash = 0.55, 0.55, 0.0
    if n == "lever":
        u = ease(Lw(6, 18), Lw(6, 19) + 0.1, t)
        lever, needle = lerp(0.55, 0.0, u), lerp(0.55, 0.12, ease(Lw(6, 19), Lw(6, 19) + 0.5, t))
    elif n in ("brain", "guard", "plan", "ignore", "guard2", "watch", "confuse"):
        lever, needle = 0.0, 0.12
    elif n == "up":
        u = ease(L(11) - 0.05, Lw(11, 1), t)
        lever, needle = lerp(0.0, 1.0, u), lerp(0.12, 0.97, ease(Lw(11, 0) + 0.1, Lw(11, 1) + 0.2, t))
        flash = ease(Lw(11, 1), Lw(11, 1) + 0.2, t)
    if n == "brain":
        lever, needle = 0.55, 0.55
    tip = panel(m, PAN, lever, needle + 0.02 * sin(9 * t), flash)
    A = rot(-0.35)
    hands = [tip, gh + V(0.55, 0.3, 0.3)]
    ex, tk, turn, nod = "neutral", 0, 0.0, 0.0
    board = None
    if n == "brain":
        ex = face(t, "neutral", [(Lw(5, 12), 90, "determined")])
        hands = [gh + V(-0.55, 0.3, 0.35), gh + V(0.55, 0.3, 0.35)]
    elif n == "guard":
        ex = face(t, "determined", [(Lw(5, 13) + 0.1, 90, "smirk")])
        hands = [gh + V(-0.55, 0.3, 0.35), gh + V(0.3, 1.6, 0.6)]          # salute
    elif n in ("plan", "ignore"):
        board = gh + V(-0.25, 0.9, 0.55)
        hands = [board + V(-0.2, -0.2, 0), gh + V(0.55, 0.3, 0.3)]
        ex = face(t, "thinking", [(Lw(6, 7), 90, "squint")]) if n == "plan" else face(t, "smirk", [(Lw(6, 14), 90, "content")])
        tk = talk_shape(WORDS, t, line=6) if n == "ignore" and Lw(6, 11) <= t < Le(6, 14) + 0.1 else 0
        if n == "ignore" and t > Lw(6, 14) - 0.1:      # waves it away
            hands[1] = gh + V(0.75, 1.0 + 0.25 * sin(12 * t), 0.5)
    elif n == "lever":
        ex = face(t, "content", [(Lw(6, 19), 90, "smile")])
    elif n in ("guard2", "watch", "confuse"):
        board = gh + V(-0.25, 0.9, 0.55)
        hands = [board + V(-0.2, -0.2, 0), gh + V(0.55, 0.3, 0.3)]
        if n == "guard2":
            ex = face(t, "content", [(Lw(10, 4), 90, "thinking")])
        elif n == "watch":
            k = ease(Lw(10, 6), Lw(10, 8), t)
            hands[1] = lerp(gh + V(0.55, 0.3, 0.3), gh + V(0.3, 1.25, 0.6), k)
            ex = face(t, "thinking", [(Lw(10, 9), 90, "shock")])
            blob(m, hands[1] + V(-0.05, 0.08, 0.06), (0.1, 0.1, 0.03), 81, "#fbfbf7", edge=0.01)
        else:
            ex = "confused"
            turn = 0.3 * sin(7 * t)
            nod = 0.1 * sin(5 * t)
    elif n == "up":
        ex = face(t, "shock", [(Lw(11, 1) + 0.3, 90, "scared")])
        hands = [gh + V(-0.6, 1.4, 0.4), gh + V(0.6, 1.4, 0.4)]
    hd, _ = stand(m, t, guard, GP, -0.35, ex, hands=hands, talk=tk, turn=turn, nod=nod)
    if board is not None:
        mark = None
        if n == "ignore" and t > Lw(6, 13):
            mark = "tick"
        if n == "watch" and t > Lw(10, 9):
            mark = "q"
        if n == "confuse":
            mark = "q"
        clipboard(m, board, rot(-0.25) @ tilt(-0.15), 1.0, mark)
    if n == "confuse":
        for i in range(3):
            a = 2 * pi * i / 3 + 2.5 * t
            qmark(m, hd + V(0.8 * cos(a), 0.75, 0.3 + 0.3 * sin(a)), 0.7, ["#ffd23a", "#2a9fd8", "#e5262f"][i])
        stars(m, hd + V(0, 0.8, 0), t, 5, 0.55)


def lab_scene(m, t, n):
    h = hipof(hero, LH)
    delay = 0.0
    if n in ("handle", "palm", "late", "hansa", "knob", "zyada"):
        delay = 0.32 if n in ("palm", "late") else (0.32 if n != "zyada" else 0.6)
    ang = 0.5 * sin(3.2 * t)
    robot_on = n not in ("lab",)
    if n in ("lab", "robot"):
        # scientists build the robot; the hero is not here yet
        s1h, s2h = hipof(sci1, S1), hipof(sci2, S2)
        sly = Lw(8, 5) - 0.1
        if n == "lab":
            stand(m, t, sci1, S1, 0.5, face(t, "thinking", [(sly, 90, "sly")]), hands=[s1h + V(-0.5, 0.3, 0.3), s1h + V(0.7, 0.75, 0.5)],
                  nod=0.05 * sin(3 * t))
            stand(m, t, sci2, S2, -0.5, face(t, "smirk", [(sly, 90, "sly")]), hands=[s2h + V(-0.7, 0.8, 0.5), s2h + V(0.5, 0.3, 0.3)],
                  nod=0.05 * sin(3.3 * t + 1))
        bl = n == "robot" and Lw(8, 8) - 0.2 < t < Lw(8, 8) - 0.1
        robot(m, ROBO, t, rot(0.2), 1.0, blink=bl, look=0.3 * sin(2 * t), glow=1.0 if n == "robot" and t > Lw(8, 8) else 0.0,
              wrist=ROBO + V(0.65, 0.35, 0.25))
        feather(m, ROBO + V(0.65, 0.35, 0.25), roll(-0.9), 0.5)
        if n == "robot" and t > Lw(8, 8):
            stars(m, ROBO + V(0, 1.1, 0.1), t, 6, 0.55)
        if n == "lab":
            joystick(m, STICK, 0.0)
        return
    # the experiment: hero moves the handle, the robot copies it onto his palm, a little late
    lb = 0.0
    ex = "neutral"
    if n == "handle":
        ex = face(t, "determined", [(Lw(9, 3), 90, "neutral")])
    elif n == "palm":
        ex = "neutral"
    elif n == "late":
        ex = face(t, "neutral", [(Lw(9, 14), 90, "surprised")])
    elif n == "hansa":
        ex = face(t, "smile", [(Lw(11, 3), 90, "laugh")])
        lb = ease(Lw(11, 2), Lw(11, 4), t)
    elif n == "knob":
        ex = "laugh"
        lb = 1.0
    elif n == "zyada":
        ex = "laugh"
        lb = 1.6
    tip = joystick(m, STICK, ang)
    hd, _ = stand(m, t, hero, LH, 0.0, ex, hands=[PALM + V(0, 0.02, 0), tip], bob=laugh_bob(t, lb), lean=-0.1 * lb * abs(sin(5 * t)),
                  turn=0.1 * lb * sin(9 * t))
    if lb > 0.5:
        tears(m, hd, t)
    ad = 0.5 * sin(3.2 * (t - delay))
    wrist = PALM + V(0.08 * sin(ad * 3), 0.2 + 0.06 * cos(ad * 3), 0.05)
    robot(m, ROBO, t, rot(0.35), 1.0, look=0.5, wrist=wrist + V(-0.25, 0.12, 0), glow=0.0)
    feather(m, wrist + V(-0.25, 0.12, 0), roll(-1.15 + 0.6 * ad), 0.45)
    if lb > 0.2 or n == "late":
        wiggles(m, PALM + V(0, 0.1, 0.1), t, 0.8)
    if n in ("palm", "late"):       # a ghost (pale) feather shows where it 'should' be right now: the robot is behind
        g = 0.5 * sin(3.2 * t)
        gw = PALM + V(0.08 * sin(g * 3), 0.2 + 0.06 * cos(g * 3), 0.05) + V(-0.25, 0.12, 0)
        if n == "late" and t > Lw(9, 12):
            for i in range(4):
                blob(m, lerp(gw, wrist + V(-0.25, 0.12, 0), i / 3) + V(0, 0.55, 0), (0.035,) * 3, 81, "#ffd23a")
    if n == "zyada":
        stars(m, hd + V(0, 0.9, 0), t, 5, 0.5)
    if n == "knob":
        s1h = hipof(sci1, LAB + V(-1.75, 0, 0.55))
        stand(m, t, sci1, LAB + V(-1.75, 0, 0.55), 0.9, face(t, "sly", [(Lw(12, 1), 90, "excited")]),
              hands=[s1h + V(-0.4, 0.3, 0.3), ROBO + V(0, -0.85 + 0.32, 0.4) + V(0.05 * sin(6 * t), 0, 0)])



def office_scene(m, t, n):
    # wall clock, the LATE sign, the hero running in with his bag
    wclock(m, OFFICE + V(-1.4, 4.2, -4.5), 1.0, 2.0 + 0.2 * (t - n_start(n)), 0.9 + 4 * (t - n_start(n)))
    k = ease(Lw(13, 15) - 0.1, Lw(13, 15) + 0.2, t)
    m.box(OFFICE + V(1.4, 4.2, -4.5), V(2.6 * k + 0.01, 0.85 * k + 0.01, 0.08), 51)       # "LATE"
    u = ease(n_start(n), n_start(n) + 1.0, t)
    o = OP + V(lerp(-1.7, 0.1, u), 0, 0)
    run = 1 - ease(n_start(n) + 0.9, n_start(n) + 1.1, t)
    ph = 12 * t
    feet = [(o + V(-0.2 + 0.3 * sin(ph) * run, 0.08 * max(0, sin(ph)) * run, 0.0), None),
            (o + V(0.2 - 0.3 * sin(ph) * run, 0.08 * max(0, -sin(ph)) * run, 0.0), None)]
    h = hipof(hero, o)
    hd, _ = P(m, t, hero, o, yaw=0.9 * run, lean=0.25 * run, feet=feet, bob=0.06 * abs(sin(ph)) * run,
              hands=[h + V(-0.75, 0.2, 0.2), h + V(0.7, 0.55, 0.3)], expression=face(t, "worried", [(Lw(13, 15), 90, "scared")]),
              id="Hero")
    sbox(m, h + V(0.85, 0.35, 0.3), (0.35, 0.25, 0.1), "#6a4220", rot(0.9 * run), 0.01, e=0.3)            # office bag


ZONE = {}
for z, names in {"home": "finger laugh self kyun pankh sapaat dono halka bola toy head hand allq apna agar stare matlab ghadi dost safe back",
                 "clinic": "doctor patient boring",
                 "brain": "brain guard plan ignore lever guard2 watch confuse up",
                 "lab": "lab robot handle palm late hansa knob zyada",
                 "office": "office"}.items():
    for nm in names.split():
        ZONE[nm] = z


def animate(m, t):
    n = SHOT(t)
    {"home": home_scene, "clinic": clinic_scene, "brain": brain_scene, "lab": lab_scene, "office": office_scene}[ZONE[n]](m, t, n)


CUES = [
    (0.2, "pass"), (Lw(0, 8), "chime"), (Lw(0, 12), "click"), (Lw(0, 16), "thump"),
    (Lw(1, 1), "pass"), (Lw(1, 7), "click"), (Lw(2, 3), "click"), (Lw(2, 9), "chime"),
    (Lw(3, 6), "crack"), (Lw(4, 2), "pass"), (Lw(4, 9), "thump"), (Lw(5, 3), "chime"), (Lw(5, 5), "pass"),
    (Lw(5, 13), "click"), (Lw(6, 7), "pass"), (Lw(6, 14), "click"), (Lw(6, 19), "rumble"),
    (Lw(7, 5), "chime"), (Lw(7, 17), "click"), (Lw(7, 24), "pass"), (FL_END + 0.1, "click"),
    (L(8), "pass"), (Lw(8, 5), "click"), (Lw(8, 8), "chime"), (Lw(9, 3), "click"), (Lw(9, 14), "pass"),
    (Lw(10, 4), "click"), (Lw(10, 9), "thump"), (Lw(10, 11), "rumble"), (Lw(11, 1), "crack"), (Lw(11, 8), "chime"),
    (Lw(12, 1), "click"), (Lw(12, 5), "chime"), (Lw(13, 9), "thump"), (Lw(13, 12), "step"), (Lw(13, 15), "crack"),
    (Lw(14, 6), "chime"), (Lw(14, 12), "pass"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES, signs=("LAB", "TICKLE", "LATE"))

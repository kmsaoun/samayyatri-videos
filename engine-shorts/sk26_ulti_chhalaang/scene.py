"""Sachchi Kahaani #26: Ulti Chhalaang (a teenager goes over the high-jump bar backwards: the Fosbury flop, 1960s-1968).
Animation engine + our bean cast. Built from sk25's scene.py (F(), cam2(), face(), sbox(), eyes())."""

import json
from math import pi, sin, cos, atan2
from pathlib import Path

import numpy as np

from engine.camera import Shot
from engine.characters import pose
from engine.characters.bean import BeanSpec as B, talk_shape, blob, tube, put, LEG
from engine.core import V, ease, lerp, rot, roll, tilt, sat, unit, roundmesh
from engine.environments import terrain, pine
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


FLD = V(0, 0, 0)          # school field (bar centre)
OLY = V(90, 0, 0)         # Olympic stadium (bar centre)
YRD = V(0, 0, 90)         # an Indian courtyard with a clothesline (explainer)
RD = V(-90, 0, 0)         # a road (truck gag)

H_SCH = 2.4               # school bar height (cartoon scale: a person is ~3.5 units)
H_OLY = 3.5               # "2.24 m"
MAT_TOP = 0.75

# ---------------------------------------------------------------- cast (bean)
hero = B("Jumper", "#ff7a1a", hair="spiky", haircol="#2a1d16", tag=True, buttons="", collar="", tall=1.08, fat=0.9)
rival = B("Rival", "#7d3fb5", hair="short", haircol="#e8c25a", star=True, buttons="", collar="", tall=1.02, fat=1.05)
coach = B("Coach", "#3b7a45", hat="peaked", hatcol="#c8342c", mustache="handlebar", beardcol="#3a2414", fat=1.18,
          buttons="#c9a227", tall=0.95)
laugh1 = B("Laugher", "#f2c21c", hat="bowler", hatcol="#24242c", mustache="walrus", beardcol="#5a4030", fat=1.22, tall=0.9,
           buttons="")
laugh2 = B("Fan2", "#4aa8e8", hat="flat", hatcol="#6a5846", stubble=True, tall=0.86, buttons="", collar="")
didi = B("Didi", "#e23a6a", hair="braid", haircol="#1f1716", sash="#f6c337", bindi=True, earrings=True, buttons="", collar="",
         tall=0.92)
j1 = B("J1", "#9bc53d", hair="short", haircol="#3a2414", tag=True, buttons="", collar="", tall=1.02, fat=0.95)
j2 = B("J2", "#1f8f8a", hair="topknot", haircol="#1f1716", tag=True, buttons="", collar="", tall=0.98, fat=0.92)
j3 = B("J3", "#fbfbf7", hat="turban", hatcol="#f0982a", hair="none", beard="full", beardcol="#2e2320", tag=True, buttons="",
       collar="", tall=1.0)
j4 = B("J4", "#c8342c", hair="bun", haircol="#1f1716", earrings=True, tag=True, buttons="", collar="", tall=0.96, fat=0.92)
CAST = (hero, rival, coach, laugh1, laugh2, didi, j1, j2, j3, j4)

INK = "#24242c"
MATC = "#2f6fd6"


# ---------------------------------------------------------------- helpers
def sbox(m, pos, size, col, R=np.eye(3), edge=0.012, e=0.22):
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(22, 16)
    b = np.sign(q) * np.abs(q) ** e
    nn = unit(np.sign(q) * np.abs(q) ** (2 - e) / size) @ R.T
    put(m, (b * size) @ R.T + pos, 81, col, edge, n=nn)


def head_at(spec, o, yaw=0.0, lean=0.0):
    hip = o + V(0, LEG * spec.tall, 0)
    return hip + rot(yaw) @ tilt(lean) @ V(0, 1.67, 0.05)


def yaw_to(a, b):
    d = b - a
    return atan2(float(d[0]), float(d[2]))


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


# ---------------------------------------------------------------- props
def bar(m, c, h, fall=None, t=0.0, dx=0.0):
    """two uprights and a striped crossbar at height h; fall=(t_hit) drops it."""
    for sx in (-1, 1):
        p = c + V(sx * 2.2, 0, 0)
        tube(m, [p, p + V(0, h + 0.7, 0)], 0.06, 81, "#f4f4f0", 0.012)
        blob(m, p + V(0, 0.04, 0), (0.28, 0.05, 0.28), 81, "#3a3d44")
        blob(m, p + V(-sx * 0.08, h - 0.05, 0), (0.07, 0.05, 0.1), 81, "#3a3d44")
    a, b = c + V(-2.15, h, 0), c + V(2.15, h, 0)
    if fall is not None and t > fall:
        u = t - fall
        drop = min(h - 0.1, 0.5 * 9.0 * u * u)
        tip = min(0.35, 0.6 * u)
        a = a + V(0.2 * u, -drop, -0.6 * min(u, 0.5))
        b = b + V(0.0, -max(0.0, drop - tip * 2), -0.6 * min(u, 0.5))
    for i in range(8):
        tube(m, [lerp(a, b, i / 8), lerp(a, b, (i + 1) / 8)], 0.045, 81, "#e5262f" if i % 2 == 0 else "#fbfbf7", 0.01)


def mat(m, c):
    sbox(m, c + V(0, 0.36, -1.75), (2.6, 0.36, 1.35), MATC, edge=0.014, e=0.3)
    sbox(m, c + V(0, 0.73, -1.75), (2.5, 0.03, 1.25), "#5a8ff0", edge=0.0, e=0.3)


def medal(m, c, R=np.eye(3)):
    blob(m, c, (0.2, 0.2, 0.05), 81, "#f2c21c", R, 0.012)
    blob(m, c + R @ V(0, 0, 0.04), (0.11, 0.11, 0.02), 81, "#d9a520", R)


def truck(m, c, t, yaw=0.0, vx=0.0, eyes_on=False, blink=False, hop=0.0):
    R = rot(yaw)
    p = c + R @ V(0, hop, 0)
    sbox(m, p + R @ V(0, 1.05, 1.1), (0.9, 0.75, 0.55), "#c8342c", R, 0.016)          # cab
    sbox(m, p + R @ V(0, 1.4, 1.62), (0.75, 0.3, 0.04), "#2a3550", R, 0.008, e=0.3)   # windscreen
    sbox(m, p + R @ V(0, 0.65, -0.6), (0.95, 0.12, 1.25), "#8a5a2a", R, 0.014)        # flatbed
    for sx in (-1, 1):
        sbox(m, p + R @ V(sx * 0.92, 0.88, -0.6), (0.05, 0.2, 1.25), "#7a4a1e", R, 0.01)
    for sx in (-1, 1):
        for sz in (-1.2, 1.1):
            w = p + R @ V(sx * 0.9, 0.38, sz)
            blob(m, w, (0.12, 0.36, 0.36), 81, "#1d1b22", R, 0.012)
            blob(m, w + R @ V(sx * 0.1, 0, 0), (0.03, 0.14, 0.14), 81, "#9aa0aa", R)
    for sx in (-1, 1):
        blob(m, p + R @ V(sx * 0.6, 0.85, 1.66), (0.12, 0.1, 0.05), 81, "#ffe9a0", R, 0.008)
    if eyes_on:
        eyes(m, p + R @ V(0, 1.42, 1.68), R, 2.2, look=0.0, blink=blink)


def bow(m, c, R, s=1.0, k=1.0):
    """a dhanush: wooden arc with its string."""
    pts = [c + R @ V(0.9 * s * sin(a), 1.1 * s * cos(a) * 0 + 0.0, 0) for a in ()]
    arc = [c + R @ V(-0.45 * s * k * cos(a) ** 2 + 0.0, 1.1 * s * sin(a), 0) for a in np.linspace(-pi / 2, pi / 2, 15)]
    tube(m, arc, 0.05 * s, 81, "#8a4a24", 0.012)
    tube(m, [arc[0], arc[-1]], 0.012 * s, 81, "#f4f1ea")


def dupatta(m, line_c, k=1.0, col="#ff9a1a"):
    """a dupatta hanging over the clothesline (k: 0 = held high, 1 = over the line)."""
    top = line_c + V(0, 0.55 * (1 - k), 0)
    sp = 0.05 + 0.3 * k                                   # the two halves open into an upside-down V over the line
    sbox(m, top + V(0, -0.55, 0.06 + sp), (0.55, 0.55, 0.025), col, tilt(-0.5 * sp / 0.35), edge=0.012, e=0.3)
    sbox(m, top + V(0, -0.5, -0.06 - sp), (0.55, 0.5, 0.025), "#e5822a", tilt(0.5 * sp / 0.35), edge=0.012, e=0.3)
    tube(m, [top + V(-0.55, 0, 0), top + V(0.55, 0, 0)], 0.08, 81, col, 0.01)
    for i in range(5):     # fringe on both ends
        for zz, yy in ((0.1 + 2 * sp, -1.08), (-0.1 - 2 * sp, -0.98)):
            blob(m, top + V(-0.44 + 0.22 * i, yy, zz), (0.04, 0.07, 0.02), 81, "#c8342c")


def dot(m, c, t, s=1.0):
    k = 1 + 0.15 * sin(9 * t)
    blob(m, c, (0.16 * s * k,) * 3, 81, "#e5262f", edge=0.012)


def arrow_down(m, c, ln=0.8, col="#e5262f"):
    tube(m, [c, c - V(0, ln, 0)], 0.04, 81, col, 0.01)
    for sx in (-1, 1):
        tube(m, [c - V(0, ln, 0), c - V(-sx * 0.18, ln - 0.22, 0)], 0.04, 81, col, 0.01)


# ---------------------------------------------------------------- worlds
def field(m, o, stadium=False):
    sbox(m, o + V(0, -0.02, -3), (16, 0.04, 16), "#5f9e3c", edge=0.0, e=0.4)               # grass
    sbox(m, o + V(4, 0.02, 3.5), (9, 0.03, 4.2), "#b5562e", edge=0.0, e=0.4)              # run-up apron
    mat(m, o)
    if stadium:
        for i in range(4):     # stands, stepped
            sbox(m, o + V(0, 0.6 + 1.1 * i, -9.5 - 1.2 * i), (18, 0.6, 0.65), "#8a8f99" if i % 2 else "#a9aeb8", edge=0.01)
        rng = np.random.default_rng(7)
        cols = ["#e5262f", "#f2c21c", "#4aa8e8", "#3b7a45", "#fbfbf7", "#7d3fb5", "#ff7a1a", "#ef7fa8"]
        for i in range(4):
            for j in range(44):
                x = -16 + j * 0.75 + rng.uniform(-0.15, 0.15)
                y = 1.2 + 1.1 * i + 0.65
                z = -9.5 - 1.2 * i
                blob(m, o + V(x, y, z), (0.3, 0.42, 0.3), 81, cols[rng.integers(len(cols))], edge=0.01)
                blob(m, o + V(x, y + 0.55, z), (0.22, 0.22, 0.22), 81, "#f5d0b0", edge=0.01)
        m.box(o + V(-3.0, 7.2, -13.2), V(5.0, 1.4, 0.2), 50)     # OLYMPICS board
        m.box(o + V(3.6, 7.2, -13.2), V(3.6, 1.4, 0.2), 51)      # 2.24 m board
        sbox(m, o + V(0, 9.5, -14.5), (20, 2.0, 0.4), "#2a3f7a", edge=0.01)
    else:
        m.box(o + V(0, 1.0, -9), V(30, 2.0, 0.3), 31, c=0.6)      # school wall
        for i, x in enumerate((-12, -8, -4, 5, 9, 13)):
            pine(m, o + V(x, 0, -11 - (i % 2)), 7 + (i % 3))


def yard(m, o):
    sbox(m, o + V(0, -0.02, -2), (14, 0.04, 14), "#d9b98a", edge=0.0, e=0.4)               # earth courtyard
    m.box(o + V(0, 5, -4.5), V(20, 10, 0.4), 31, c=0.4)                                    # house wall
    m.box(o + V(-2.6, 2.0, -4.25), V(1.4, 4.0, 0.12), 44)                                  # door
    m.box(o + V(2.8, 4.2, -4.25), V(1.6, 1.6, 0.12), 35)                                   # window
    for sx in (-1, 1):
        tube(m, [o + V(sx * 1.6, 0, 0), o + V(sx * 1.6, 3.3, 0)], 0.07, 81, "#8a5a2a", 0.012)
    tube(m, [o + V(-1.6, 3.1, 0), o + V(1.6, 3.1, 0)], 0.022, 81, INK)
    blob(m, o + V(-3.8, 0.45, -2.5), (0.45, 0.45, 0.45), 81, "#b5562e", edge=0.012)        # matka
    blob(m, o + V(-3.8, 0.98, -2.5), (0.22, 0.12, 0.22), 81, "#9a4a26", edge=0.01)


def road(m, o):
    sbox(m, o + V(0, -0.02, -2), (16, 0.04, 14), "#cbb48a", edge=0.0, e=0.4)
    sbox(m, o + V(0, 0.01, 0), (16, 0.02, 1.6), "#5a5a62", edge=0.0, e=0.4)
    for i in range(10):
        sbox(m, o + V(-14 + 3.2 * i, 0.04, 0), (0.6, 0.01, 0.06), "#f4f1ea", edge=0.0)
    for i, x in enumerate((-10, -6, 7, 11)):
        pine(m, o + V(x, 0, -7 - (i % 2)), 6 + (i % 2))


def world(m):
    a = np.linspace(-140, 140, 113)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    field(m, FLD)
    field(m, OLY, stadium=True)
    yard(m, YRD)
    road(m, RD)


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


P = pose


# ---------------------------------------------------------------- jumping
def run_pose(m, t, spec, o, yaw, expr, speed=9.0, id=None, lean=0.18):
    A = rot(yaw)
    s = sin(speed * t)
    feet = [(o + A @ V(-0.21, 0.12 * max(0, s), 0.38 * s), None), (o + A @ V(0.21, 0.12 * max(0, -s), -0.38 * s), None)]
    hip = o + V(0, LEG * spec.tall, 0)
    hands = [hip + A @ V(-0.6, 0.6, -0.4 * s), hip + A @ V(0.6, 0.6, 0.4 * s)]
    return P(m, t, spec, o, yaw=yaw, lean=lean, feet=feet, bob=0.1 * abs(s), hands=hands, expression=expr, id=id or spec.name)


def flop(m, t, spec, c, h, t0, expr="determined", dur=1.0, run=1.3, side=1.0, ok=True, after="happy", xoff=0.0):
    """Backwards (flop) jump over the bar at c (bar along x, jumper crosses from +z to -z, face up).
    run: seconds of curved run-up before t0; dur: flight time; landing on the mat on the back."""
    TP = c + V(xoff + 0.35 * side, 0, 0.95)
    tall = LEG * spec.tall
    if t < t0:
        u = sat((t - (t0 - run)) / run)
        # J-curve: straight in from the side, curving towards the bar
        ang = (1 - u) * 1.25 * side
        start = TP + V(3.4 * side * (1 - u) ** 1.4, 0, 2.0 * (1 - u))
        yaw = pi + 0.5 * side + ang * 0.6
        if u < 1e-3 and t < t0 - run:
            start = TP + V(3.4 * side, 0, 2.0)
        return run_pose(m, t, spec, start, yaw, expr, lean=0.12 - 0.25 * u)
    u = (t - t0) / dur
    yaw = 0.0 + 0.35 * side * (1 - sat(u * 2))          # turns so his back faces the bar
    A = rot(yaw)
    if u < 0.85:
        z = lerp(0.95, -1.35, ease(0, 0.85, u))
        peak = h + 0.68
        y = lerp(tall, MAT_TOP + 0.35, sat(u / 0.85)) + (peak - lerp(tall, MAT_TOP + 0.35, 0.5)) * (1 - ((u - 0.45) / 0.45) ** 2)
        y = max(y, MAT_TOP + 0.35)
        lean = float(np.interp(u, [0, 0.12, 0.45, 0.65, 0.85], [0.0, -0.7, -1.9, -2.15, -1.6]))
        hip = c + V(xoff, y, z)
        leg_up = float(np.interp(u, [0, 0.35, 0.55, 0.7, 0.85], [0.0, 0.0, 0.2, 0.9, 0.5]))
        feet = []
        for d in (-1, 1):
            fp = hip + V(0.22 * d, -0.95 + 1.35 * leg_up, 0.75 - 0.2 * leg_up)
            feet.append((fp, None))
        o = hip - V(0, tall, 0)
        head, H = P(m, t, spec, o, yaw=yaw, lean=lean, nod=-0.45 * sat(u * 3), feet=feet,
                    hands=[hip + V(-0.75, -0.2, 0.15), hip + V(0.75, -0.2, 0.15)], expression=expr, id=spec.name)
        if not ok and 0.4 < u < 0.5:
            pass
        return head, H
    # landed: lying on the back on the mat, then sitting up a bit
    k = sat((u - 0.85) / 0.4)
    hip = c + V(xoff, MAT_TOP + 0.38, -1.4)
    lean = -1.57 + 0.9 * ease(1.2, 2.0, u)
    feet = [(hip + V(0.22 * d, 0.45 - 0.25 * k, 0.85), None) for d in (-1, 1)]
    o = hip - V(0, tall, 0)
    return P(m, t, spec, o, yaw=0.0, lean=lean, nod=-0.3 * (1 - ease(1.2, 2.0, u)), feet=feet,
             hands=[hip + V(-0.8, 0.5 * ease(1.1, 1.6, u), 0.3), hip + V(0.8, 0.5 * ease(1.1, 1.6, u), 0.3)],
             expression=after, id=spec.name)


def straddle(m, t, spec, c, h, t0, expr="smirk", dur=0.9, run=1.2, ok=True, after="smirk", xoff=0.0):
    """the old face-down jump: runs straight at the bar, rolls over it belly down."""
    TP = c + V(xoff, 0, 1.0)
    tall = LEG * spec.tall
    if t < t0:
        u = sat((t - (t0 - run)) / run)
        start = TP + V(-2.2 * (1 - u), 0, 2.6 * (1 - u))
        return run_pose(m, t, spec, start, pi - 0.7, expr, lean=0.2)
    u = (t - t0) / dur
    if u < 0.85:
        z = lerp(1.0, -1.3, ease(0, 0.85, u))
        peak = h + (0.35 if ok else -0.05)
        base = lerp(tall, MAT_TOP + 0.4, sat(u / 0.85))
        y = base + (peak - lerp(tall, MAT_TOP + 0.4, 0.5)) * (1 - ((u - 0.45) / 0.45) ** 2)
        y = max(y, MAT_TOP + 0.4)
        lean = float(np.interp(u, [0, 0.2, 0.5, 0.85], [0.2, 1.3, 1.65, 1.8]))
        bank = float(np.interp(u, [0, 0.3, 0.6, 0.85], [0, 0.9, 1.5, 1.2]))
        hip = c + V(xoff, y, z)
        o = hip - V(0, tall, 0)
        A = rot(pi - 0.3)
        feet = [(hip + A @ V(-0.3, 0.2, -0.7), None), (hip + A @ V(0.45, -0.7, -0.4), None)]
        return P(m, t, spec, o, yaw=pi - 0.3, lean=lean, bank=bank, feet=feet, expression=expr, id=spec.name)
    hip = c + V(xoff, MAT_TOP + 0.4, -1.5)
    o = hip - V(0, tall, 0)
    feet = [(hip + V(0.22 * d, 0.5, 0.8), None) for d in (-1, 1)]
    return P(m, t, spec, o, yaw=0.3, lean=-1.45 + 0.8 * ease(t0 + dur, t0 + dur + 0.6, t), feet=feet, expression=after, id=spec.name)


def arched(m, t, spec, c, h, expr="determined", xoff=0.0, lean=-1.85):
    """frozen at the top of a flop: hips over the bar, head and legs hanging down either side."""
    tall = LEG * spec.tall
    hip = c + V(xoff, h + 0.6, -0.15)
    feet = [(hip + V(0.22 * d, -0.9, 0.85), None) for d in (-1, 1)]
    o = hip - V(0, tall, 0)
    return P(m, t, spec, o, yaw=0.0, lean=lean, nod=-0.4, feet=feet, hands=[hip + V(-0.8, -0.25, 0.1), hip + V(0.8, -0.25, 0.1)],
             expression=expr, id=spec.name)


# ---------------------------------------------------------------- shots
T_FLOP0 = Lw(0, 9) - 0.15         # "ulta": take-off
OPEN = F(FLD + V(1.4, 0, 0.8), 2.3, 8.8, 198, 0.4, 46)


def SIDE(c, h=2.8, d=12.0, yaw=60, fov=44, dz=-0.7):
    return F(c + V(0.2, 0, dz), h, d, yaw, 0.5, fov)


def build_shots():
    S = []
    add = lambda name, t0, fr, light="noon", punch=None: S.append((name, t0, fr, light, punch))
    add("run", 0.0, OPEN, punch=Lw(0, 6))
    add("flop1", Lw(0, 8) - 0.1, SIDE(FLD), punch=Lw(0, 10))
    add("flop2", Lw(0, 13) - 0.05, F(FLD + V(0.3, 0, -1.2), 1.6, 6.8, 20, 0.3, 42), punch=Lw(0, 14))
    add("straddle", L(1) - 0.05, SIDE(FLD, yaw=-55), punch=Lw(1, 3))
    add("fail", Lw(1, 7) - 0.05, SIDE(FLD, 2.4, 11.0, 35), punch=Lw(1, 13))
    add("laugh", L(2) - 0.04, F(FLD + V(-4.2, 0, 3.2), 2.1, 8.6, 20, 0.3, 42), punch=Lw(2, 1))
    add("truck", Lw(2, 2) - 0.04, F(RD + V(0, 0, 0), 1.6, 10.5, 35, 0.7, 44), punch=Lw(2, 8))
    add("coach", L(3) - 0.04, F(FLD + V(-4.8, 0, 3.4), 2.4, 6.2, 18, 0.2, 40), punch=Lw(3, 2))
    add("gardan", Lw(3, 6) - 0.04, F(FLD + V(-4.8, 0, 3.4), 2.6, 5.2, 4, 0.1, 38), punch=Lw(3, 9))
    add("cheer", L(4) - 0.04, F(FLD + V(-3.8, 0, 3.0), 2.1, 12.5, 14, 0.5, 46), punch=Lw(4, 2))
    add("lean", L(5) - 0.04, SIDE(FLD, yaw=55), "dawn", Lw(5, 4))
    add("higher", Lw(5, 7) - 0.04, SIDE(FLD, 3.2, 13.5, 62, dz=-1.0), "dawn", Lw(5, 9))
    add("stadium", L(6) - 0.04, F(OLY + V(0, 0, -1.5), 3.6, 16.0, 4, 1.2, 50), punch=Lw(6, 2))
    add("board", Lw(6, 4) - 0.04, F(OLY + V(1.2, 0, -6), 4.6, 12.0, -6, -0.6, 44), punch=Lw(6, 6))
    add("allreal", L(7) - 0.04, F(OLY + V(-4.5, 0, 3.0), 2.4, 6.4, 14, 0.2, 40), punch=Lw(7, 3))
    add("trucky", Lw(7, 7) - 0.05, F(OLY + V(-6.3, 0, 3.0), 1.3, 6.4, 18, 0.4, 42), punch=Lw(7, 9))
    add("agar", Lw(7, 13) - 0.05, F(OLY + V(-4.5, 0, 3.0), 2.5, 5.4, 12, 0.1, 38), punch=Lw(7, 15))
    add("stare", Lw(7, 17) - 0.05, F(OLY + V(-4.9, 0, 3.0), 2.3, 6.8, 8, 0.0, 40), punch=None)
    add("rivaljump", L(8) - 0.04, SIDE(OLY, 3.2, 12.0, -55), punch=Lw(8, 2))
    add("barfall", Lw(8, 5) - 0.04, F(OLY + V(0.2, 0, -0.8), 2.6, 11.0, 26, 0.5, 44), punch=Lw(8, 9))
    add("focus", L(9) - 0.04, F(OLY + V(4.0, 0, 3.6), 2.5, 5.6, -10, 0.1, 38), punch=Lw(9, 3))
    add("runup", Lw(9, 5) - 0.05, F(OLY + V(1.0, 0, 0.6), 2.4, 9.5, 195, 1.0, 46), punch=Lw(9, 6))
    add("clear", Lw(9, 7) - 0.05, SIDE(OLY, 3.4, 13.0, 60, dz=-1.0), punch=Lw(9, 9))
    add("gold", Lw(9, 10) - 0.04, F(OLY + V(0.3, 0, -0.6), 2.4, 8.0, 14, 0.4, 42), punch=Lw(9, 12))
    add("ruko", L(10) - 0.04, F(OLY + V(-4.1, 0, 3.0), 2.4, 5.8, 14, 0.1, 40), punch=Lw(10, 1))
    add("curve", L(11) - 0.04, F(FLD + V(1.8, 0, 1.2), 1.4, 13.0, 75, 7.0, 46), "dawn", Lw(11, 3))
    add("bow", Lw(11, 6) - 0.05, SIDE(FLD, 3.6, 12.0, 62), "dawn", Lw(11, 7))
    add("dupatta", L(12) - 0.04, F(YRD + V(-0.3, 0, 0.6), 2.2, 9.0, 12, 0.3, 42), punch=Lw(12, 4))
    add("weight", Lw(12, 10) - 0.05, F(YRD + V(0, 0, 0), 2.5, 6.0, 52, 0.3, 40), punch=Lw(12, 12))
    add("compare", L(13) - 0.04, SIDE(FLD, 3.2, 10.5, 58, 42), "dawn", Lw(13, 4))
    add("many", L(14) - 0.04, F(OLY + V(-0.4, 0, -0.8), 3.8, 15.8, -68, 0.6, 48), punch=Lw(14, 5))
    add("today", L(15) - 0.04, SIDE(OLY, 3.4, 12.5, 58), punch=Lw(15, 3))
    add("callback", Lw(15, 9) - 0.04, F(RD + V(1.2, 0, 0.4), 2.7, 9.0, 24, 0.4, 42), punch=Lw(15, 12))
    add("back", Le(15, 15) + 0.02, F(FLD + V(1.4, 0, 0.8), 2.3, 9.6, 198, 0.5, 46), punch=None)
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


def shot_start(n):
    return [s.start for s in SHOTS if s.name == n][0]


FL_END = Le(7, 19)              # "karna."
COACHP = FLD + V(-4.8, 0, 3.4)
FANS = [FLD + V(-5.6, 0, 2.6), FLD + V(-3.6, 0, 2.4)]
HEROSIDE = OLY + V(-4.5, 0, 3.0)
TRK = OLY + V(-6.3, 0, 2.2)


# ---------------------------------------------------------------- acting
def bystanders(m, t, exprs=("laugh", "laugh"), point=True, coach_on=True, cexpr="smirk", cheer=False):
    for i, (c, p) in enumerate(zip((laugh1, laugh2), FANS)):
        y = yaw_to(p, FLD) * 0.55 + 0.25
        hip = p + V(0, LEG * c.tall, 0)
        if cheer:
            k = abs(sin(8 * t + i))
            hands = [hip + rot(y) @ V(-0.55, 1.8 + 0.3 * k, 0.2), hip + rot(y) @ V(0.55, 1.8 + 0.3 * (1 - k), 0.2)]
        elif point:
            hands = [hip + rot(y) @ V(-0.3, 0.3, 0.6), hip + rot(y) @ V(0.7 + 0.1 * sin(9 * t), 0.9, 0.7)]
        else:
            hands = None
        P(m, t, c, p, yaw=y, nod=0.12 * sin(11 * t + i) if exprs[i] == "laugh" else 0.0, bob=0.05 * abs(sin(7 * t + i)),
          hands=hands, expression=exprs[i], id=c.name)
    if coach_on:
        P(m, t, coach, COACHP, yaw=0.45, expression=cexpr, id="coach")


def field_scene(m, t, n):
    c = FLD
    if n in ("run", "flop1", "flop2", "back"):
        tt = 0.0 if n == "back" else t
        bar(m, c, H_SCH)
        ex = face(tt, "determined", [(Lw(0, 9), Lw(0, 13), "excited"), (Lw(0, 13), 90, "laugh")])
        if n == "back":
            run_pose(m, t, hero, c + V(3.75, 0, 2.95), pi + 0.5 + 0.75, "determined", lean=0.12)
            return
        flop(m, t, hero, c, H_SCH, T_FLOP0, ex, dur=1.25, run=T_FLOP0 + 0.0001, side=1.0)
        if n == "flop2":
            bystanders(m, t, exprs=("shock", "surprised"), point=False, coach_on=False)
        return
    if n == "straddle":
        bar(m, c, H_SCH)
        straddle(m, t, rival, c, H_SCH, L(1) + 0.75, "smirk", run=0.75)
        return
    if n == "fail":
        tf = Lw(1, 9)
        bar(m, c, H_SCH, fall=tf + 0.42, t=t)
        straddle(m, t, hero, c, H_SCH, tf, face(t, "worried", [(tf + 0.45, 90, "sad")]), run=0.8, ok=False,
                 after=face(t, "sad", [(Lw(1, 13), 90, "tired")]))
        return
    if n in ("laugh", "coach", "gardan", "cheer"):
        bar(m, c, H_SCH)
        if n == "laugh":
            bystanders(m, t, exprs=("laugh", "laugh"), cexpr="confused")
            P(m, t, hero, FLD + V(-1.6, 0, 0.9), yaw=0.6, lean=-0.1, expression="sad", id="hero")
            return
        if n in ("coach", "gardan"):
            talk = talk_shape(WORDS, t, line=3)
            hip = COACHP + V(0, LEG * coach.tall, 0)
            if n == "gardan":
                hands = [hip + V(-0.42, 1.25, 0.45), hip + V(0.42, 1.25, 0.45)]      # both hands at his neck
                ex = face(t, "scared", [(Lw(3, 9), 90, "shock")])
            else:
                hands = [hip + V(-0.6, 0.6, 0.4), hip + V(0.55, 1.2 + 0.15 * sin(8 * t), 0.6)]
                ex = face(t, "angry", [(Lw(3, 2), 90, "worried")])
            P(m, t, coach, COACHP, yaw=0.25 if n == "coach" else 0.05, turn=0.15 * sin(3 * t), talk=talk, hands=hands,
              expression=ex, id="coach")
            blob(m, hip + rot(0.25) @ V(0.2, 1.05, 0.6), (0.08, 0.06, 0.12), 81, "#c8ccd4", edge=0.008)   # whistle
            return
        # cheer: crowd and coach clap for the neat rival
        bystanders(m, t, exprs=("happy", "excited"), point=False, cheer=True, cexpr="happy")
        rp = FLD + V(-1.6, 0, 3.6)
        P(m, t, rival, rp, yaw=0.2, hands=[rp + V(-0.7, 3.1, 0.2), rp + V(0.7, 3.1, 0.2)], bob=0.05 * abs(sin(5 * t)),
          expression=face(t, "smirk", [(Lw(4, 4), 90, "laugh")]), id="rival")
        hp = FLD + V(0.6, 0, 1.8)
        P(m, t, hero, hp, yaw=-0.5, nod=0.2, expression="sad", id="hero")
        return
    if n == "lean":
        bar(m, c, H_SCH)
        t0 = L(5) + 0.85
        flop(m, t, hero, c, H_SCH, t0, face(t, "determined", [(t0 + 0.4, 90, "happy")]), dur=1.1, run=0.85)
        return
    if n == "higher":
        k = ease(Lw(5, 7), Lw(5, 10), t)
        h = H_SCH + 0.6 * k
        bar(m, c, h)
        t0 = Lw(5, 8)
        flop(m, t, hero, c, h, t0, face(t, "determined", [(t0 + 0.5, 90, "excited")]), dur=1.1, run=0.6)
        return
    if n == "curve":
        bar(m, c, H_SCH)
        # footprints along the J-curve
        for i in range(14):
            u = i / 13
            p = c + V(0.35 + 3.4 * (1 - u) ** 1.4, 0.09, 0.95 + 2.0 * (1 - u))
            if t > L(11) + 0.12 * i:
                blob(m, p, (0.2, 0.03, 0.2), 81, "#fbfbf7", edge=0.01)
        flop(m, t, hero, c, H_SCH, Lw(11, 4) + 0.2, "determined", dur=1.2, run=Lw(11, 4) + 0.2 - L(11) + 0.1)
        return
    if n == "bow":
        bar(m, c, H_SCH)
        arched(m, t, hero, c, H_SCH, face(t, "determined", [(Lw(11, 7), 90, "happy")]))
        k = ease(Lw(11, 7) - 0.2, Lw(11, 7) + 0.3, t)
        if k > 0.02:   # the dhanush appears above him, curving the same way
            bow(m, c + V(0, H_SCH + 1.7, -0.35), rot(pi / 2) @ roll(pi / 2), 0.95 * k + 0.05)
        return
    if n == "compare":
        bar(m, c, H_SCH)
        arched(m, t, hero, c, H_SCH, face(t, "happy", [(Lw(13, 4), 90, "excited")]))
        dot(m, c + V(0, H_SCH - 0.25, -0.3), t, 1.0)          # his weight passes under the bar
        if t > Lw(13, 4) - 0.1:
            for i in range(3):
                u = (t * 1.5 + i / 3) % 1
                blob(m, c + V(0, H_SCH + 0.3 + 0.8 * u, 0.8), (0.07, 0.07, 0.07), 81, "#ffd23a")
        return


def oly_scene(m, t, n):
    c = OLY
    if n in ("stadium", "board"):
        k = ease(Lw(6, 4), Lw(6, 6) + 0.3, t) if n == "board" else 0.0
        bar(m, c, H_SCH + (H_OLY - H_SCH) * (k if n == "board" else 1.0))
        P(m, t, hero, c + V(1.7, 0, 2.6), yaw=-0.4, turn=0.2 * sin(2 * t), expression=face(t, "determined", [(Lw(6, 6), 90, "worried")]), id="hero")
        P(m, t, rival, c + V(-1.7, 0, 2.4), yaw=0.4, hands=[c + V(-2.4, 3.2, 2.6), c + V(-1.0, 3.2, 2.6)], expression="smirk", id="rival")
        return
    if n in ("allreal", "trucky", "agar", "stare", "ruko"):
        bar(m, c, H_OLY)
        hp = HEROSIDE
        if n == "trucky":
            hop = 0.25 * abs(sin(7 * (t - Lw(7, 7)))) * (t < Lw(7, 11) + 0.4)
            truck(m, TRK, t, yaw=0.5, eyes_on=True, hop=hop)
            return
        if n == "allreal":
            P(m, t, hero, hp, yaw=0.2, nod=0.05 * sin(4 * t), hands=[hp + V(-0.7, 2.3, 0.5), hp + V(0.7, 2.3, 0.5)],
              expression=face(t, "happy", [(Lw(7, 3), 90, "smirk")]), id="hero")
        elif n == "agar":
            up_ = ease(Lw(7, 13), Lw(7, 13) + 0.35, t)
            P(m, t, hero, hp, yaw=0.3, turn=0.1 * sin(5 * t), lean=0.14 * up_, hands=[None, hp + V(0.7, 1.8 + 0.5 * up_, 0.6)],
              expression=face(t, "smirk", [(Lw(7, 15), 90, "sly")]), id="hero")
        elif n == "stare":
            end = FL_END + 0.05
            shake = 0.26 * sin(13 * t) * ease(Lw(7, 17), Lw(7, 18), t) * (1 - ease(end - 0.2, end, t))
            P(m, t, hero, hp, yaw=0.3, turn=shake, lean=0.05 * (1 - ease(end, end + 0.3, t)),
              expression=face(t, "sly", [(end, 90, "neutral"), (end + 0.42, 90, "blink"), (end + 0.52, 90, "neutral")]), id="hero")
            k = ease(end + 0.05, end + 0.5, t)
            if k > 0.01:    # the little truck with eyes rolls in beside him and stares too
                bl = end + 0.66 < t < end + 0.76
                truck(m, hp + V(-3.4 + 1.5 * k, 0, -0.6), t, yaw=0.35, eyes_on=True, blink=bl)
        else:  # ruko: the coach, confused
            cp = hp + V(0.4, 0, 0.0)
            hip = cp + V(0, LEG * coach.tall, 0)
            P(m, t, coach, cp, yaw=0.2, turn=turn_(t, L(10), L(10) + 0.4, -0.4, 0.1),
              hands=[hip + V(0.5, 2.0 + 0.08 * sin(10 * t), 0.2), None],
              expression=face(t, "surprised", [(Lw(10, 1), Lw(10, 4), "confused"), (Lw(10, 4), 90, "thinking")]), id="coach")
        return
    if n in ("rivaljump", "barfall"):
        t0 = Lw(8, 2) + 0.05
        tf = t0 + 0.42
        bar(m, c, H_OLY, fall=tf, t=t)
        straddle(m, t, rival, c, H_OLY, t0, face(t, "smirk", [(tf, 90, "shock")]), run=1.0, ok=False,
                 after=face(t, "sad", [(Lw(8, 9), 90, "cry")]))
        if n == "barfall":
            for i in range(3):          # three misses: three red crosses pop in
                if t > Lw(8, 5) + 0.25 * i:
                    xc = c + V(-1.0 + 1.0 * i, H_OLY + 1.4, -1.8)
                    for s in (-1, 1):
                        tube(m, [xc + V(-0.25, -0.25 * s, 0), xc + V(0.25, 0.25 * s, 0)], 0.06, 81, "#e5262f", 0.01)
        return
    if n == "focus":
        hp = c + V(4.0, 0, 3.6)
        P(m, t, hero, hp, yaw=-0.35, nod=0.1 * sin(2.5 * t), bob=0.05 * sin(5 * t),
          hands=[hp + V(-0.5, 2.0, 0.6), hp + V(0.5, 2.0, 0.6)], expression=face(t, "worried", [(Lw(9, 3), 90, "determined")]), id="hero")
        return
    if n in ("runup", "clear", "gold"):
        t0 = Lw(9, 9) - 0.45 * 1.4      # the top of the arc lands on "paar"
        if n != "gold":                  # (gold: camera looks from the mat side, the bar would cross his face)
            bar(m, c, H_OLY)
        ex = face(t, "determined", [(Lw(9, 9), 90, "excited")])
        if n == "gold":
            ex = face(t, "excited", [(Lw(9, 12), 90, "laugh")])
            # standing on the mat with the medal, arms up
            hp = c + V(0, MAT_TOP - 0.05, -1.6)
            hip = hp + V(0, LEG * hero.tall, 0)
            k = abs(sin(6 * t))
            P(m, t, hero, hp, yaw=0.0, bob=0.25 * k, hands=[hip + V(-0.6, 2.2, 0.2), hip + V(0.6, 2.2, 0.2)], expression=ex, id="hero")
            medal(m, hip + V(0, 0.75, 0.62))
            tube(m, [hip + V(-0.3, 1.4, 0.45), hip + V(0, 0.82, 0.62), hip + V(0.3, 1.4, 0.45)], 0.025, 81, "#2a3f7a")
            for i in range(14):    # confetti
                u = (t * 0.6 + i / 14) % 1
                blob(m, c + V(-2.5 + 0.38 * i, 6.5 - 5.5 * u, -1.4 + 0.3 * sin(i)), (0.08, 0.08, 0.02), 81,
                     ["#e5262f", "#f2c21c", "#4aa8e8", "#fbfbf7"][i % 4])
            return
        flop(m, t, hero, c, H_OLY, t0, ex, dur=1.4, run=t0 - (Lw(9, 5) - 0.05) + 0.05, side=1.0)
        return
    if n == "many":
        bar(m, c, H_OLY)
        m.box(c + V(-4.0, 6.0, 0.5), V(0.2, 1.0, 2.4), 37)     # "28 / 40" board, read from -x (the camera side)
        for i, sp in enumerate((j1, j2, j3)):
            t0 = L(14) + 0.5 + 1.05 * i
            if t < t0 - 0.8:      # waiting in the queue on the far side
                P(m, t, sp, c + V(1.9 + 0.7 * i, 0, 2.4 + 0.4 * i), yaw=-1.1, bob=0.04 * abs(sin(6 * t + i)), expression="smile", id=sp.name)
            elif t < t0 + 1.5:
                flop(m, t, sp, c, H_OLY, t0, "determined", dur=1.0, run=0.8, xoff=0.0, after="happy")
        return
    if n == "today":
        bar(m, c, H_OLY + 0.2)
        flop(m, t, j4, c, H_OLY + 0.2, L(15) + 0.55, "determined", dur=1.2, run=0.6, after="laugh")
        return


def turn_(t, a, b, x, y):
    return x + (y - x) * ease(a, b, t)


def yard_scene(m, t, n):
    o = YRD
    lc = o + V(0, 3.1, 0)
    if n == "dupatta":
        k = ease(Lw(12, 3), Lw(12, 4) + 0.3, t)
        dupatta(m, lc, k)
        dp = o + V(-1.05, 0, 0.8)
        hip = dp + V(0, LEG * didi.tall, 0)
        P(m, t, didi, dp, yaw=0.45, hands=[lc + V(-0.5, 0.55 * (1 - k), 0.15), lc + V(-0.1, 0.55 * (1 - k), 0.15)] if k < 0.95 else None,
          expression=face(t, "content", [(Lw(12, 4), 90, "happy")]), id="didi")
        return
    if n == "weight":
        dupatta(m, lc, 1.0)
        if t > Lw(12, 10) - 0.1:
            dot(m, lc + V(0, -0.7, 0.0), t, 0.9)
            tube(m, [lc + V(0, -0.05, 0), lc + V(0, -0.55, 0)], 0.015, 81, "#e5262f")
        if t > Lw(12, 12) - 0.1:
            arrow_down(m, lc + V(0.85, -0.2, 0.2), 0.75)
        return


def road_scene(m, t, n):
    o = RD
    if n == "truck":
        x = -2.0 + 1.6 * (t - shot_start("truck"))
        tp = o + V(x, 0, 0)
        truck(m, tp, t, yaw=pi / 2)
        # the "jumper" tumbling backwards off the back of the truck
        tf = Lw(2, 6)
        u = sat((t - tf) / 0.55)
        start = tp + V(-1.75, 0.75, 0)
        tall = LEG * hero.tall
        hip = start + V(-0.9 * u, 0.7 * sin(pi * u) * 0.6 - 0.6 * u + 0.0, 0.0)
        hip = V(float(hip[0]), max(float(hip[1]) + tall * (1 - u) + 0.35 * u, 0.35), float(hip[2]))
        if t < tf:
            hip = start + V(0, tall, 0)
        lean = -1.6 * ease(tf, tf + 0.5, t)
        feet = None if t < tf else [(hip + rot(-pi / 2) @ V(0.22 * d, 0.3, 0.9), None) for d in (-1, 1)]
        P(m, t, hero, hip - V(0, tall, 0), yaw=-pi / 2 + 0.6, lean=lean, feet=feet,
          expression=face(t, "surprised", [(tf, 90, "shock"), (tf + 0.6, 90, "tired")]), id="hero")
        return
    if n == "callback":
        truck(m, o + V(-1.6, 0, -2.2), t, yaw=0.9, eyes_on=True, hop=0.1 * abs(sin(6 * t)))
        hp = o + V(1.4, 0, 0.6)
        P(m, t, hero, hp, yaw=-0.2, hands=[hp + V(-0.7, 2.8, 0.3), hp + V(0.7, 2.8, 0.3)], bob=0.08 * abs(sin(6 * t)),
          expression=face(t, "laugh", [(Lw(15, 12), 90, "happy")]), id="hero")
        medal(m, hp + V(0, LEG * hero.tall + 0.75, 0.62))
        lp = o + V(3.2, 0, -0.2)
        P(m, t, laugh1, lp, yaw=-0.5, hands=[lp + rot(-0.5) @ V(0.0, 2.6, 0.55), None],
          expression=face(t, "surprised", [(Lw(15, 12), 90, "tired")]), id="laugher")
        return


ZONE = {}
for z, names in {"oly": "stadium board allreal trucky agar stare rivaljump barfall focus runup clear gold ruko many today",
                 "yard": "dupatta weight", "road": "truck callback"}.items():
    for nm in names.split():
        ZONE[nm] = z


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "field")
    {"field": field_scene, "oly": oly_scene, "yard": yard_scene, "road": road_scene}[z](m, t, n)


CUES = [
    (0.1, "pass"), (T_FLOP0, "pass"), (T_FLOP0 + 1.2, "thump"), (Lw(0, 13), "chime"),
    (L(1) + 0.75, "pass"), (Lw(1, 9) + 0.45, "crack"), (Lw(1, 9) + 0.8, "thump"),
    (Lw(2, 2), "pass"), (Lw(2, 6) + 0.5, "thump"), (Lw(3, 9), "crack"), (Lw(4, 2), "chime"),
    (L(5) + 0.85, "pass"), (Lw(5, 8), "pass"), (Lw(5, 9), "chime"), (L(6), "rumble"), (Lw(6, 6), "thump"),
    (Lw(7, 7), "click"), (Lw(7, 17), "pass"), (FL_END + 0.1, "click"),
    (Lw(8, 2), "pass"), (Lw(8, 2) + 0.47, "crack"), (Lw(8, 5) + 0.25, "click"), (Lw(8, 5) + 0.5, "click"), (Lw(8, 5) + 0.75, "click"),
    (Lw(9, 5), "step"), (Lw(9, 7), "pass"), (Lw(9, 9), "chime"), (Lw(9, 10), "rumble"), (L(10), "chime"),
    (L(11), "pass"), (Lw(11, 7), "click"), (Lw(12, 4), "pass"), (Lw(12, 12), "thump"), (Lw(13, 4), "chime"),
    (L(14), "pass"), (Lw(14, 5), "chime"), (L(15) + 0.55, "pass"), (Lw(15, 9), "pass"), (Lw(15, 12), "chime"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=("28 / 40", "OLYMPICS", "2.24 m"))

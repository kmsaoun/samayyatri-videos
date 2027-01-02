"""Sachchi Kahaani #34 (Aisa Kyun? #7): Apni hi awaaz voice note mein ajeeb kyun lagti hai? (why does your own voice sound strange
in a voice note?) Animation engine + our bean cast. Built from sk33/sk31's scene.py (F(), cam2(), face(), sbox(), eyes(), sofa(), room(),
shot name from the renderer). New: bigphone() (phone close-up with a chat: voice-note bubble with a waveform, blue ticks, the
"delete" pop-up, a grid of 46 tiny faces that have SEEN it, optional eyes), shades() (hero sunglasses on a head), tape() (tape over
the friend's own mouth), vib() (sound rings round a head), board() (a head diagram: air road outside, bone road inside), dogbone(),
chair(), earplug-free family row on the sofa."""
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


def room(m, o, floor, wall, side, zb=-4.8):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), floor, edge=0.0, e=0.4)
    sbox(m, o + V(0, 7, zb), (13, 7, 0.2), wall, edge=0.0, e=0.4)
    for sx in (-1, 1):
        sbox(m, o + V(sx * 7.5, 7, 2), (0.2, 7, 8), side, edge=0.0, e=0.4)


# ---------------------------------------------------------------- places
K = V(0, 0, 0)             # home: living room with the sofa
DR = V(0, 0, 60)           # Dadi's room
BD = V(60, 0, 0)           # the board room (the two roads)

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#2fa86a", hair="sidepart", haircol="#3a2214", buttons="", collar="", tall=0.96, fat=1.0)
dost = B("Dost", "#7a4fd0", hat="peaked", hatcol="#ffd23a", buttons="", collar="", tall=0.88, fat=1.22)
dadi = B("Dadi", "#e8a23a", hair="bun", haircol="#c9ccd4", glasses=True, earrings=True, buttons="", collar="", tall=0.86, fat=1.12)
mum = B("Mum", "#d63a6a", hair="long", haircol="#1f1716", bindi=True, earrings=True, buttons="", collar="", tall=0.95, fat=0.98)
papa = B("Papa", "#3a6fd0", hair="balding", haircol="#2a2a2a", mustache="handlebar", beardcol="#2a2a2a", buttons="", tall=1.05, fat=1.2)
CAST = (hero, dost, dadi, mum, papa)

GREEN = "#c8f0b0"
TICK = "#2a9cf0"


# ---------------------------------------------------------------- props
def sofa(m, c):
    sbox(m, c + V(0, 0.32, 0), (2.35, 0.24, 0.45), "#a8452e", edge=0.012, e=0.3)
    for i in range(4):
        sbox(m, c + V(-1.35 + 0.9 * i, 0.62, 0.02), (0.43, 0.08, 0.42), "#c45a3a", edge=0.01, e=0.35)
    sbox(m, c + V(0, 0.95, -0.42), (2.35, 0.62, 0.16), "#a8452e", edge=0.012, e=0.3)
    for sx in (-1, 1):
        sbox(m, c + V(sx * 2.45, 0.6, 0), (0.18, 0.42, 0.48), "#963c28", edge=0.012, e=0.3)
    for i, col in enumerate(("#ffd23a", "#3bbf9a")):
        sbox(m, c + V(-2.05 + 4.1 * i, 0.95, -0.18), (0.22, 0.22, 0.08), col, rot(0.3 - 0.6 * i), 0.008, e=0.5)


def chair(m, c):
    sbox(m, c + V(0, 0.5, 0), (0.6, 0.1, 0.5), "#6a3a8a", edge=0.012, e=0.3)
    sbox(m, c + V(0, 1.15, -0.45), (0.6, 0.6, 0.1), "#6a3a8a", edge=0.012, e=0.3)
    for sx in (-1, 1):
        sbox(m, c + V(sx * 0.62, 0.75, 0), (0.08, 0.25, 0.5), "#58307a", edge=0.01, e=0.3)
        for sz in (-1, 1):
            tube(m, [c + V(sx * 0.5, 0.0, sz * 0.4), c + V(sx * 0.5, 0.42, sz * 0.4)], 0.05, 81, "#5a3a22")


def phone(m, c, R=np.eye(3), s=1.0, col="#24242c", scr="#7fd0ff"):
    sbox(m, c, (0.13 * s, 0.24 * s, 0.02 * s), col, R, 0.006, e=0.3)
    sbox(m, c + R @ V(0, 0, 0.022 * s), (0.11 * s, 0.21 * s, 0.004 * s), scr, R, 0.0, e=0.3)


def wave(m, c, R, w, amp, t, n=14, col="#3a7a3a", r=0.012, play=0.0):
    for i in range(n):
        x = -w + 2 * w * i / (n - 1)
        h = amp * (0.35 + 0.65 * abs(sin(1.7 * i + 0.6))) * (1.0 + 0.6 * play * sin(18 * t + 2.1 * i))
        tube(m, [c + R @ V(x, -h, 0), c + R @ V(x, h, 0)], r, 81, col if (i / n) > play * 0 else col)


def bigphone(m, c, R, t, s=1.0, play=0.0, ticks=1.0, popup=0.0, press=0.0, seen=0.0, eyes_on=False, blink=False, bubble=True, rec=0.0):
    """phone close-up: dark body, light chat screen, a green voice-note bubble (play triangle + waveform), blue double ticks,
    popup 0..1 = white delete box with two buttons (press 0..1 flashes the upper red one), seen 0..1 = a grid of 46 tiny faces."""
    sbox(m, c, (0.26 * s, 0.5 * s, 0.035 * s), "#24242c", R, 0.01, e=0.3)
    sc = c + R @ V(0, 0, 0.04 * s)
    sbox(m, sc, (0.23 * s, 0.45 * s, 0.004 * s), "#efe6d8", R, 0.0, e=0.3)
    sbox(m, sc + R @ V(0, 0.4 * s, 0.004 * s), (0.23 * s, 0.05 * s, 0.004 * s), "#1f8a6a", R, 0.0, e=0.3)       # top bar
    if rec > 0.02:      # recording: a big red mic button
        blob(m, sc + R @ V(0, -0.28 * s, 0.02 * s), (0.08 * s * (1 + 0.1 * sin(10 * t)),) * 2 + (0.02 * s,), 81, "#e5262f", R, 0.006)
        tube(m, [sc + R @ V(0, -0.31 * s, 0.045 * s), sc + R @ V(0, -0.25 * s, 0.045 * s)], 0.018 * s, 81, "#fbfbf7")
    if bubble:
        b = sc + R @ V(0.0, 0.05 * s, 0.01 * s)
        sbox(m, b, (0.2 * s, 0.085 * s, 0.006 * s), GREEN, R, 0.004, e=0.3)
        tri = b + R @ V(-0.14 * s, 0, 0.01 * s)
        col = "#1f8a6a" if play < 0.5 else "#e5262f"
        tube(m, [tri + R @ V(-0.015 * s, 0.03 * s, 0), tri + R @ V(-0.015 * s, -0.03 * s, 0), tri + R @ V(0.03 * s, 0, 0),
                 tri + R @ V(-0.015 * s, 0.03 * s, 0)], 0.008 * s, 81, col)
        wave(m, b + R @ V(0.03 * s, 0, 0.01 * s), R, 0.12 * s, 0.045 * s, t, 12, "#3a7a3a", 0.008 * s, play)
        if ticks > 0.02:
            for j in range(2):
                q = b + R @ V((0.13 + 0.03 * j) * s, -0.065 * s, 0.012 * s)
                tube(m, [q + R @ V(-0.015 * s, 0.005 * s, 0), q, q + R @ V(0.025 * s, 0.03 * s, 0)], 0.005 * s, 81, TICK)
    if popup > 0.02:
        k = popup
        pc = sc + R @ V(0, -0.15 * s, 0.03 * s)
        sbox(m, pc, (0.2 * s * k, 0.13 * s * k, 0.006 * s), "#fbfbf7", R, 0.006, e=0.3)
        for j, col in enumerate(("#e5262f", "#2a9cf0")):
            cc = col if not (j == 0 and press > 0.5) else mixc(col, "#ffd23a", 0.6 + 0.4 * sin(20 * t))
            sbox(m, pc + R @ V(0, (0.05 - 0.09 * j) * s * k, 0.01 * s), (0.15 * s * k, 0.028 * s * k, 0.004 * s), cc, R, 0.004, e=0.3)
    if seen > 0.02:
        cols = ("#e5262f", "#ffd23a", "#2fa84f", "#2a9cf0", "#d63a8a", "#e8a23a", "#7a4fd0")
        n = int(46 * seen)
        for i in range(n):
            r_, c_ = divmod(i, 6)
            q = sc + R @ V((-0.15 + 0.06 * c_) * s, (0.33 - 0.055 * r_) * s, 0.03 * s)
            blob(m, q, (0.022 * s, 0.022 * s, 0.01 * s), 81, cols[i % 7], R)
            for ex in (-0.007, 0.007):
                blob(m, q + R @ V(ex * s, 0.004 * s, 0.009 * s), (0.004 * s,) * 3, 81, INK, R)
    if eyes_on:
        eyes(m, sc + R @ V(0, 0.22 * s, 0.03 * s), R, 1.6 * s, blink=blink)
        tube(m, [sc + R @ V(x * s, (-0.0 - 0.01 * (1 - x * x * 40)) * s, 0.03 * s) for x in np.linspace(-0.06, 0.06, 7)], 0.01 * s, 81, INK)


def hand_at(m, c, col, frm):
    """a small round fingertip-hand with a thin sleeve coming in from frm (close-ups)"""
    tube(m, [frm, c + unit(frm - c) * 0.06], 0.045, 81, col, 0.008)
    blob(m, c, (0.055, 0.055, 0.055), 81, SKIN, edge=0.008)


def shades(m, hd, H, k=1.0):
    if k < 0.02:
        return
    off = V(0, 0.9 * (1 - k), 0)
    for sx in (-1, 1):
        blob(m, hd + off + H @ V(sx * 0.2, 0.1, 0.6), (0.17, 0.11, 0.05), 81, "#16161c", H, 0.008)
        blob(m, hd + off + H @ V(sx * 0.16, 0.14, 0.64), (0.05, 0.025, 0.01), 81, "#8a9aaa", H)
    tube(m, [hd + off + H @ V(-0.05, 0.13, 0.63), hd + off + H @ V(0.05, 0.13, 0.63)], 0.02, 81, "#16161c")
    for sx in (-1, 1):
        tube(m, [hd + off + H @ V(sx * 0.36, 0.13, 0.55), hd + off + H @ V(sx * 0.58, 0.15, 0.1)], 0.02, 81, "#16161c")


def tape(m, hd, H, k=1.0):
    if k < 0.02:
        return
    sbox(m, hd + H @ V(0, -0.24, 0.6), (0.3 * k, 0.07, 0.02), "#c8c2b0", H @ roll(0.12), 0.006, e=0.3)
    tube(m, [hd + H @ V(-0.08, -0.26, 0.63), hd + H @ V(0.08, -0.22, 0.63)], 0.008, 81, "#9a9484")


def vib(m, c, t, k=1.0, col="#ff8a3a", n=3, r0=0.75, R=np.eye(3)):
    if k < 0.02:
        return
    for j in range(n):
        u = (t * 1.8 + j / n) % 1
        halo(m, c, r0 + 0.55 * u, col, R, 0.035 * k * (1 - u) + 0.005, 37)


def dogbone(m, c, s=1.0, R=np.eye(3)):
    tube(m, [c + R @ V(-0.35 * s, 0, 0), c + R @ V(0.35 * s, 0, 0)], 0.07 * s, 81, "#fbf6e8", 0.01)
    for sx in (-1, 1):
        for sy in (-1, 1):
            blob(m, c + R @ V(sx * 0.38 * s, sy * 0.07 * s, 0), (0.09 * s,) * 3, 81, "#fbf6e8", R, 0.01)


def redx(m, c, s=1.0):
    for a in (1, -1):
        tube(m, [c + V(-0.3 * s, -0.3 * s * a, 0), c + V(0.3 * s, 0.3 * s * a, 0)], 0.045 * s, 81, "#e5262f")


def table(m, c, w=0.9):
    sbox(m, c + V(0, 1.05, 0), (w, 0.05, 0.5), "#d89848", edge=0.01, e=0.3)
    sbox(m, c + V(0, 0.5, 0), (w - 0.05, 0.48, 0.45), "#b07040", edge=0.01, e=0.3)


# ---------------------------------------------------------------- the head diagram on the board
BC = BD + V(-0.35, 3.05, -4.5)       # board centre (front face at z -4.44)


def bpt(u, v, dz=0.0):
    return BC + V(u, v, 0.07 + dz)


HC = (-0.15, 0.25)                    # head centre on the board
HR = 0.9
HCW = BC + V(HC[0], HC[1], 0.07)
EAR = (-0.2, 0.15)
MOUTH = (0.78, -0.35)
AIR = [(0.95, -0.35), (1.15, -0.1), (1.2, 0.55), (0.95, 1.15), (0.35, 1.45), (-0.35, 1.35), (-0.7, 0.9), (-0.55, 0.45), (-0.3, 0.2)]
BONE = [(0.62, -0.42), (0.35, -0.55), (0.05, -0.4), (-0.12, -0.1), (-0.18, 0.08)]


def polyl(pts, u):
    seg = [np.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:])]
    tot = sum(seg)
    d = u * tot
    for (a, b), s in zip(zip(pts, pts[1:]), seg):
        if d <= s:
            f = d / s
            return (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)
        d -= s
    return pts[-1]


def board(m, t, air=0.0, bone=0.0, boom=0.0, glow_air=0.0, glow_bone=0.0):
    sbox(m, BC, (1.3, 1.8, 0.05), "#d8cfc0", edge=0.016, e=0.3)
    for sx in (-1, 1):
        tube(m, [BC + V(sx * 1.0, -1.8, 0.0), BC + V(sx * 1.1, -3.05, 0.2)], 0.05, 81, "#6a4220")
    # head in profile facing right (+u)
    hc = bpt(*HC, 0.0)
    blob(m, hc, (HR, HR * 1.05, 0.02), 81, SKIN, edge=0.0)
    halo(m, hc, HR, INK, np.diag([1, 1.05, 1]), 0.03, 49)
    blob(m, bpt(HC[0] + HR - 0.02, HC[1] - 0.05, 0.01), (0.14, 0.12, 0.02), 81, SKIN, edge=0.01)          # nose
    tube(m, [bpt(0.62, -0.38, 0.03), bpt(0.8, -0.34, 0.03)], 0.025, 81, INK)                              # mouth
    blob(m, bpt(0.45, 0.5, 0.03), (0.06, 0.07, 0.01), 81, INK)                                             # eye
    tube(m, [bpt(0.32, 0.68, 0.03), bpt(0.56, 0.72, 0.03)], 0.02, 81, INK)                                 # brow
    sbox(m, bpt(-0.15, -0.95, -0.01), (0.3, 0.3, 0.02), SKIN, edge=0.01, e=0.3)                            # neck
    a = np.linspace(pi * 0.35, pi * 1.65, 13)
    tube(m, [bpt(EAR[0] - 0.1 * cos(u), EAR[1] + 0.16 * sin(u), 0.03) for u in a], 0.03, 81, "#d87a7a")      # ear (C)
    # the bone road: a white jaw bone, orange pulses from the mouth to the ear
    tube(m, [bpt(u, v, 0.02) for u, v in BONE], 0.07, 81, mixc("#e8e2d4", "#fff3c0", glow_bone), 0.01)
    if bone > 0.02:
        for j in range(3):
            u = (t * 0.9 + j / 3) % 1
            p = polyl(BONE, u)
            blob(m, bpt(p[0], p[1], 0.08), (0.08 + 0.05 * boom, 0.08 + 0.05 * boom, 0.02), 81, "#ff7a1a", edge=0.008)
        if boom > 0.02:
            for j in range(2):
                u = (t * 1.6 + j / 2) % 1
                halo(m, bpt(EAR[0], EAR[1], 0.05), 0.15 + 0.45 * u, "#ff7a1a", np.eye(3), 0.04 * boom * (1 - u) + 0.004, 31)
    # the air road: a dotted blue arc outside, rings travelling along it
    for i in range(22):
        p = polyl(AIR, i / 21)
        blob(m, bpt(p[0], p[1], 0.02), (0.025 + 0.02 * glow_air, 0.025 + 0.02 * glow_air, 0.01), 81, "#7ab8e8")
    if air > 0.02:
        for j in range(3):
            u = (t * 0.55 + j / 3) % 1
            p = polyl(AIR, u)
            halo(m, bpt(p[0], p[1], 0.06), 0.1 + 0.03 * sin(9 * t + j), "#2a7ad0", np.eye(3), 0.025, 21)


# ---------------------------------------------------------------- sets
SOFA = K + V(0, 0, -1.75)


def living(m, o):
    room(m, o, "#8a5a3a", "#b0683a", "#9a5a34")
    sofa(m, SOFA)
    blob(m, o + V(0, 0.02, 0.2), (3.0, 0.02, 1.6), 81, "#c4843f")
    blob(m, o + V(0, 0.035, 0.2), (2.4, 0.02, 1.2), 81, "#e0a050")
    sbox(m, o + V(2.6, 3.4, -4.58), (0.9, 0.7, 0.05), "#8fd0f0", edge=0.012, e=0.3)          # window
    for p, q in ((V(1.7, 3.4, -4.5), V(3.5, 3.4, -4.5)), (V(2.6, 2.7, -4.5), V(2.6, 4.1, -4.5))):
        tube(m, [o + p, o + q], 0.06, 81, "#e8e2d4")
    for i, col in enumerate(("#ffd23a", "#e23a6a", "#f0f0e0")):
        sbox(m, o + V(-2.2 + 1.0 * i, 3.3 + 0.15 * (i % 2), -4.58), (0.35, 0.28, 0.04), col, edge=0.01, e=0.3)
    p = o + V(-4.0, 0, -3.2)
    tube(m, [p + V(0, 0.1, 0), p + V(0, 0.8, 0)], 0.4, 81, "#b5562e", 0.012)
    blob(m, p + V(0, 1.5, 0), (0.6, 0.7, 0.5), 81, "#3b8a3a", edge=0.012)
    table(m, NBT, 0.7)


def dadiroom(m, o):
    room(m, o, "#7a5232", "#9a6a80", "#8e6076")
    chair(m, o + V(0, 0, -1.3))
    sbox(m, o + V(-1.9, 3.2, -4.58), (0.45, 0.55, 0.04), "#e8c870", edge=0.01, e=0.3)
    sbox(m, o + V(1.9, 3.5, -4.58), (0.5, 0.4, 0.04), "#f0a0b0", edge=0.01, e=0.3)
    p = o + V(2.6, 0, -3.0)
    tube(m, [p + V(0, 0.1, 0), p + V(0, 0.7, 0)], 0.35, 81, "#b5562e", 0.012)
    blob(m, p + V(0, 1.3, 0), (0.5, 0.6, 0.45), 81, "#3b8a3a", edge=0.012)


def boardroom(m, o):
    room(m, o, "#6a4a3a", "#7a4a4e", "#704448")
    pass


def world(m):
    a = np.linspace(-200, 200, 161)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    living(m, K)
    dadiroom(m, DR)
    boardroom(m, BD)


# ---------------------------------------------------------------- positions
SEAT = {"open": {"Dost": -0.55, "Hero": 0.55}, "fam": {"Papa": -1.35, "Mum": -0.45, "Dost": 0.45, "Hero": 1.35}}
TP = K + V(0.35, 0, 0.55)             # hero standing in the room (test)
PH = K + V(3.2, 2.3, 1.4)             # phone close-up spot
NBT = K + V(-3.2, 0, 0.9)             # side table where the phone with eyes stands
HB = BD + V(1.55, 0, -2.2)            # hero beside the board
DADIP = DR + V(0, 0, -1.3)


def seat_hip(x):
    return K + V(x, 0.82, -1.55)


def seat_head(x):
    return seat_hip(x) + V(0, 1.67, 0.05)


def sit(m, t, sp, x, expr="neutral", yaw=0.0, hands=None, talk=0, nod=0.0, turn=0.0, bank=0.0, lean=0.0):
    hip = seat_hip(x)
    o = hip - V(0, LEG * sp.tall, 0)
    feet = [(K + V(x + 0.2 * d, 0.0, -0.55), None) for d in (-1, 1)]
    if hands is None:
        hands = [hip + V(0.55 * d, 0.05, 0.45) for d in (-1, 1)]
    return P(m, t, sp, o, yaw=yaw, hands=hands, expression=expr, talk=talk, nod=nod, turn=turn, bank=bank, lean=lean - 0.1, feet=feet, id=sp.name)


def stand(m, t, sp, o, yaw=0.0, expr="neutral", hands=None, talk=0, nod=0.0, turn=0.0, lean=0.0, bob=0.0, bank=0.0):
    return P(m, t, sp, o, yaw=yaw, hands=hands, expression=expr, talk=talk, nod=nod, turn=turn, lean=lean, bob=bob, bank=bank, id=sp.name)


def dadi_sit(m, t, expr, hands=None, talk=0, nod=0.0, turn=0.0):
    hip = DADIP + V(0, 0.82, 0.1)
    o = hip - V(0, LEG * dadi.tall, 0)
    feet = [(DADIP + V(0.2 * d, 0.0, 0.9), None) for d in (-1, 1)]
    return P(m, t, dadi, o, yaw=0.0, hands=hands, expression=expr, talk=talk, nod=nod, turn=turn, lean=-0.1, feet=feet, id="Dadi")


# ---------------------------------------------------------------- cameras
OPEN = F(K + V(0.05, 0, -1.5), 2.0, 7.3, 0, 0.5, 44)
FAM = F(K + V(0.0, 0, -1.5), 1.75, 13.8, 0, 1.3, 46)
DAY = "noon"
PINK = "dawn"
NITE = "night"
FL_END = Le(8, 28)
SH = seat_head


def build_shots():
    S = []
    add = lambda name, t0, fr, light=DAY, punch=None: S.append((name, t0, fr, light, punch))
    hx = SEAT["open"]["Hero"]
    dx = SEAT["open"]["Dost"]
    # 1 Why does your own voice sound strange in a voice note?
    add("open", 0.0, OPEN, DAY, Lw(0, 6))
    add("face1", Lw(0, 7) - 0.1, F(SH(hx), -0.45, 5.4, 10, 0.2, 40), DAY, Lw(0, 9))
    # 2 You sent to the family group: Happy birthday Dadi! Then you listened...
    add("rec", L(1) - 0.04, F(SH(hx), -0.75, 6.6, -12, 0.3, 42), DAY, Lw(1, 5))
    add("send", Lw(1, 8) - 0.05, F(PH, 0.0, 2.5, 0, 0.0, 40), DAY, Lw(1, 10))
    # 3 (thin) Happy birthday Dadi! Who is this? Did someone steal your throat?
    add("play", L(2) - 0.04, F(PH, 0.05, 2.1, -8, 0.15, 40), DAY, Lw(2, 2))
    add("kaun", Lw(2, 3) - 0.05, F(SH(hx), -0.3, 4.6, 4, 0.2, 38), DAY, Lw(2, 4))
    add("gala", Lw(2, 6) - 0.05, F(K + V(0.0, 0, -1.5), 1.75, 8.2, 6, 0.6, 44), DAY, Lw(2, 9))
    # 4 You went to delete... pressed "Delete for me". Seen by 46.
    add("del", L(3) - 0.04, F(SH(hx), -0.6, 5.8, 12, 0.3, 40), DAY, None)
    add("dfm", Lw(3, 3) - 0.05, F(PH, 0.0, 2.4, 6, 0.0, 40), DAY, Lw(3, 6))
    add("seen", Lw(3, 8) - 0.05, F(PH, 0.08, 2.2, -4, 0.1, 40), DAY, Lw(3, 10))
    add("horror", Lw(3, 10) - 0.05, F(SH(hx), -0.3, 4.5, -6, 0.2, 38), DAY, None)
    # 5 Dadi's reply came: "Beta, is your throat bad?"
    add("dadi", L(4) - 0.04, F(DADIP + V(0, 0, 0.1), 1.9, 7.2, -6, 0.6, 42), PINK, Lw(4, 2))
    add("dadiq", Lw(4, 4) - 0.05, F(DADIP + V(0, 0, 0.1), 2.35, 4.9, 8, 0.2, 38), PINK, Lw(4, 6))
    # 6 Friend laughed: "Your phone is broken." On his phone... same voice.
    add("dost", L(5) - 0.04, F(SH(dx), -0.4, 6.0, -10, 0.2, 40), DAY, Lw(5, 3))
    add("uske", Lw(5, 6) - 0.05, F(K + V(0.0, 0, -1.5), 1.8, 7.6, -5, 0.5, 44), DAY, None)
    add("wahi", Lw(5, 9) - 0.05, F(SH(hx), -0.35, 4.7, 8, 0.2, 38), DAY, Lw(5, 10))
    # 7 Now a test. Close both ears and say "Aaaa".
    add("test", L(6) - 0.04, F(TP, 1.9, 9.0, -6, 0.8, 44), DAY, None)
    add("kaan", Lw(6, 3) - 0.05, F(HEAD(TP, hero), -0.7, 6.0, 10, 0.2, 40), DAY, Lw(6, 5))
    add("aaa", Lw(6, 8) - 0.05, F(HEAD(TP, hero), -0.1, 4.6, -4, 0.1, 38), DAY, Lw(6, 9))
    # 8 Inside the head the voice booms. Deep, hero-like.
    add("goonj", L(7) - 0.04, F(HEAD(TP, hero), -0.1, 5.4, 6, 0.2, 40), DAY, Lw(7, 4))
    add("hero1", Lw(7, 6) - 0.05, F(HEAD(TP, hero), -0.6, 6.2, -10, 0.1, 40), DAY, Lw(7, 7))
    # 9 follow joke
    add("page", L(8) - 0.04, F(K + V(0.25, 0, -0.6), 1.9, 9.6, 4, 0.8, 46), DAY, None)
    add("dlisten", Lw(8, 11) - 0.05, F(SH(dx), -0.35, 6.0, -8, 0.2, 40), DAY, Lw(8, 15))
    add("mute", Lw(8, 18) - 0.05, F(SH(dx), -0.3, 5.8, 6, 0.1, 38), DAY, None)
    add("sly", Lw(8, 22) - 0.05, F(HEAD(TP, hero), -0.5, 5.6, -6, 0.1, 40), DAY, Lw(8, 27))
    add("stare", FL_END, F(TP, 1.55, 7.4, 2, 0.6, 44), DAY, None)
    # 10 The real thing: the voice reaches the ear by two roads.
    add("board", L(9) - 0.04, F(BD + V(0.35, 0, -2.6), 2.6, 10.0, 4, 0.6, 46), DAY, Lw(9, 4))
    add("roads", Lw(9, 3) - 0.05, F(HCW, 0.0, 8.2, -4, 0.2, 42), DAY, None)
    # 11 First: from outside, the air road.
    add("air", L(10) - 0.04, F(HCW, 0.25, 7.4, 6, 0.1, 42), DAY, Lw(10, 3))
    # 12 Second: from inside, the bone road. It makes the voice deep.
    add("bone", L(11) - 0.04, F(HCW + V(0.15, 0, 0), -0.0, 7.6, -6, 0.1, 42), DAY, Lw(11, 3))
    add("boom", Lw(11, 6) - 0.05, F(HCW + V(0.15, 0.0, 0), 0.0, 7.6, 3, 0.0, 40), DAY, Lw(11, 9))
    # 13 The phone has no bones. It only hears the air voice.
    add("nobone", L(12) - 0.04, F(NBT + V(0, 1.1, 0), 0.5, 4.6, 8, 0.4, 40), DAY, Lw(12, 3))
    add("onlyair", Lw(12, 5) - 0.05, F(NBT + V(0, 1.1, 0), 0.55, 3.6, -8, 0.2, 38), DAY, Lw(12, 7))
    # 14 So this thin voice is your real voice. Everyone hears almost this.
    add("patli", L(13) - 0.04, F(HEAD(TP, hero), -0.25, 4.8, 4, 0.2, 38), DAY, Lw(13, 6))
    add("sab", Lw(13, 9) - 0.05, FAM, DAY, Lw(13, 11))
    # 15 And still they talk to you. What friends.
    add("baat", L(14) - 0.04, F(K + V(0.0, 0, -1.5), 1.9, 11.8, -4, 0.9, 46), DAY, None)
    add("dosti", Lw(14, 7) - 0.05, F(seat_hip(0.9), 1.1, 7.0, 6, 0.3, 42), DAY, Lw(14, 10))
    # 16 And the hero voice inside... only you can hear it.
    add("andar", L(15) - 0.04, F(TP, 1.7, 7.6, -6, 0.6, 44), "dusk", Lw(15, 3))
    add("sirf", Lw(15, 5) - 0.05, F(HEAD(TP, hero), -0.25, 5.8, 6, 0.1, 40), "dusk", Lw(15, 6))
    # 17 You recorded again: Happy birthday Dadi! ... same voice.
    add("rec2", L(16) - 0.04, F(SH(hx), -0.7, 6.4, 12, 0.3, 42), DAY, Lw(16, 2))
    add("play2", Lw(16, 4) - 0.05, F(PH, 0.03, 2.2, 6, 0.1, 40), DAY, Lw(16, 6))
    add("wahi2", Lw(16, 8) - 0.05, F(SH(hx), -0.3, 4.6, -4, 0.2, 38), DAY, None)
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
def rec_hand(hd, side=1.0):
    """phone held beside the chin, to the side (mouth stays visible)"""
    return hd + V(0.62 * side, -0.62, 0.42)


def phone_in(m, hand, col="#24242c", scr="#7fd0ff", R=None):
    phone(m, hand + V(0, 0.18, 0.06), R if R is not None else rot(-0.3) @ tilt(-0.2), 1.3, col, scr)


HOME_SOFA = {"open", "face1", "rec", "kaun", "gala", "del", "horror", "dost", "uske", "wahi", "rec2", "wahi2", "back"}


def home_scene(m, t, n):
    hx = SEAT["open"]["Hero"]
    dx = SEAT["open"]["Dost"]
    hd_h = SH(hx)
    hd_d = SH(dx)
    hh = seat_hip(hx)
    dh = seat_hip(dx)
    if n in HOME_SOFA:
        # ---- hero on the sofa
        if n in ("open", "back"):
            th = hd_h + V(0.4, -0.55, 0.5)
            ex = face(t, "excited", [(Lw(0, 6), 90, "confused")]) if n == "open" else "content"
            sit(m, t, hero, hx, ex, yaw=-0.15, hands=[hh + V(-0.55, 0.05, 0.45), rec_hand(hd_h)], nod=0.05)
            phone_in(m, rec_hand(hd_h))
        elif n == "face1":
            hd, H = sit(m, t, hero, hx, face(t, "confused", [(Lw(0, 9), 90, "worried")]), yaw=0.15,
                        hands=[hh + V(-0.55, 0.05, 0.45), rec_hand(hd_h)], turn=0.15 * sin(3 * t))
            phone_in(m, rec_hand(hd_h))
            qmark(m, hd + V(-0.85, 0.35, 0.3), ease(Lw(0, 8), Lw(0, 9) + 0.2, t), "#ffd23a", 0.7)
        elif n in ("rec", "rec2"):
            li = 1 if n == "rec" else 16
            k0 = 5 if n == "rec" else 4
            tk = talk_shape(WORDS, t, line=li) if Lw(li, k0) - 0.05 < t < Le(li, k0 + 2) + 0.05 else 0
            ex = face(t, "happy", [(Lw(li, k0), Le(li, k0 + 2), "excited")])
            sit(m, t, hero, hx, ex, yaw=-0.2, talk=tk, hands=[hh + V(-0.55, 0.05, 0.45), rec_hand(hd_h)], nod=0.08 * sin(6 * t))
            phone_in(m, rec_hand(hd_h), scr="#ff9a9a" if tk else "#7fd0ff")
        elif n == "kaun":
            hd, H = sit(m, t, hero, hx, face(t, "shock", [(Lw(2, 5), 90, "scared")]), yaw=0.05,
                        hands=[hh + V(-0.55, 0.05, 0.45), rec_hand(hd_h) + V(0.1, -0.1, 0)], lean=-0.08 * ease(Lw(2, 3), Lw(2, 4), t))
            phone_in(m, rec_hand(hd_h) + V(0.1, -0.1, 0))
        elif n == "gala":
            k = ease(Lw(2, 6), Lw(2, 8), t)
            neck = hd_h + V(0, -0.72, 0.42)
            hd, H = sit(m, t, hero, hx, face(t, "worried", [(Lw(2, 9), 90, "confused")]), yaw=-0.1,
                        hands=[lerp(hh + V(-0.55, 0.05, 0.45), neck + V(-0.2, 0, 0), k), lerp(rec_hand(hd_h), neck + V(0.2, 0, 0), k)],
                        turn=0.25 * sin(5 * t) * k)
            if k < 0.5:
                phone_in(m, lerp(rec_hand(hd_h), neck + V(0.2, 0, 0), k))
            else:
                phone(m, hh + V(0.3, -0.05, 0.6), rot(0.2) @ tilt(-1.4), 1.3)
        elif n in ("del", "uske"):
            if n == "del":
                k = ease(Lw(3, 1), Lw(3, 3), t)
                ph = hh + V(0.15, 0.55, 0.62)
                hd, H = sit(m, t, hero, hx, face(t, "worried", [(Lw(3, 6), 90, "shock")]), yaw=-0.05, nod=0.25,
                            hands=[ph + V(-0.18, -0.05, 0), lerp(ph + V(0.35, -0.2, 0), ph + V(0.05, 0.05, 0.08), k)])
                phone(m, ph + V(0, 0.08, 0.02), rot(0) @ tilt(-0.6), 1.3)
            else:
                tk = talk_shape(WORDS, t, line=5) if t < Lw(5, 9) else 0
                sit(m, t, hero, hx, face(t, "determined", [(Lw(5, 9) - 0.1, 90, "sad")]), yaw=-0.35, talk=3 if Lw(5, 7) < t < Lw(5, 9) - 0.1 else 0,
                    hands=[hh + V(-0.55, 0.05, 0.45), hh + V(0.55, 0.05, 0.45)])
        elif n == "horror":
            hd, H = sit(m, t, hero, hx, face(t, "scared", [(Lw(3, 10) + 0.35, 90, "cry")]), yaw=0.05,
                        hands=[hd_h + V(-0.55, -0.35, 0.45), hd_h + V(0.55, -0.35, 0.45)], nod=-0.1)
            if t > Lw(3, 10) + 0.35:
                tears(m, hd, t)
        elif n == "wahi":
            hd, H = sit(m, t, hero, hx, face(t, "tired", [(Lw(5, 10), 90, "sad")]), yaw=0.1, nod=0.15)
        elif n == "wahi2":
            hd, H = sit(m, t, hero, hx, face(t, "tired", [(Lw(16, 9), 90, "sad")]), yaw=0.05, nod=0.2,
                        hands=[hh + V(-0.55, 0.05, 0.45), hh + V(0.4, 0.1, 0.55)])
            phone(m, hh + V(0.4, 0.05, 0.62), rot(0.2) @ tilt(-1.3), 1.3)
        # ---- friend on the sofa
        if n in ("open", "back", "gala", "dost", "uske"):
            if n in ("open", "back"):
                sit(m, t, dost, dx, "smirk" if n == "open" else "happy", yaw=0.35, nod=0.05)
            elif n == "gala":
                hd, _ = sit(m, t, dost, dx, face(t, "surprised", [(Lw(2, 9), 90, "laugh")]), yaw=0.45, lean=0.1)
            elif n == "del":
                sit(m, t, dost, dx, "sly", yaw=0.4, lean=0.1)
            elif n == "dost":
                tk = talk_shape(WORDS, t, line=5) if Lw(5, 2) - 0.05 < t < Le(5, 5) + 0.05 else 0
                hd, _ = sit(m, t, dost, dx, face(t, "laugh", [(Lw(5, 2), Le(5, 5), "smirk")]), yaw=0.25, talk=tk,
                            hands=[dh + V(-0.55, 0.3 + 0.2 * abs(sin(9 * t)), 0.45), dh + V(0.5, 0.35, 0.5)], bank=0.06 * sin(9 * t))
                if t < Lw(5, 2) or t > Le(5, 5):
                    tears(m, hd, t)
            elif n == "uske":
                ph = hd_h + V(-0.5, -0.85, 0.6)
                hd, _ = sit(m, t, dost, dx, face(t, "smirk", [(Lw(5, 9), 90, "laugh")]), yaw=0.5, lean=0.15,
                            hands=[dh + V(-0.5, 0.05, 0.45), ph + V(0.0, -0.15, 0)])
                phone(m, ph, rot(0.6) @ tilt(-0.2), 1.3, "#e5262f", "#ff9a9a" if t < Lw(5, 9) else "#7fd0ff")
                if t > Lw(5, 9):
                    tears(m, hd, t)
        return
    if n in ("send", "play", "dfm", "seen", "play2"):
        R = rot(0.0)
        thumbfrom = PH + V(0.7, -1.3, 0.25)
        if n == "send":
            k = ease(Lw(1, 9), Lw(1, 10), t)
            bigphone(m, PH, R, t, ticks=ease(Lw(1, 8), Lw(1, 8) + 0.3, t))
            hand_at(m, lerp(PH + V(0.35, -0.35, 0.15), PH + V(-0.14, 0.05, 0.1), k), hero.body, thumbfrom)
        elif n in ("play", "play2"):
            bigphone(m, PH, R, t, play=1.0)
            hand_at(m, PH + V(0.3, -0.42, 0.1), hero.body, thumbfrom)
        elif n == "dfm":
            pk = ease(Lw(3, 3) - 0.1, Lw(3, 3) + 0.2, t)
            press = 1.0 if t > Lw(3, 6) else 0.0
            tgt = PH + V(0, -0.11, 0.13)
            hand_at(m, lerp(PH + V(0.33, -0.42, 0.15), tgt + V(0.08, -0.02, 0), ease(Lw(3, 5), Lw(3, 6), t)), hero.body, thumbfrom)
            bigphone(m, PH, R, t, popup=pk, press=press, bubble=True)
        elif n == "seen":
            bigphone(m, PH, R, t, seen=ease(Lw(3, 8), Lw(3, 10) + 0.2, t), bubble=True)
            hand_at(m, PH + V(0.3, -0.42, 0.1), hero.body, thumbfrom)
        return
    if n in ("test", "kaan", "aaa", "goonj", "hero1", "sly", "stare", "patli", "andar", "sirf"):
        h = hipof(hero, TP)
        hd0 = HEAD(TP, hero)
        ears = [hd0 + V(-0.66, 0.02, 0.05), hd0 + V(0.66, 0.02, 0.05)]
        rest = [h + V(-0.55, 0.05, 0.4), h + V(0.55, 0.05, 0.4)]
        if n == "test":
            hd, H = stand(m, t, hero, TP, 0.1, face(t, "determined", [(Lw(6, 2), 90, "thinking")]), rest, nod=0.05)
        elif n == "kaan":
            k = ease(Lw(6, 3), Lw(6, 5), t)
            stand(m, t, hero, TP, -0.1, face(t, "thinking", [(Lw(6, 5), 90, "squint")]), [lerp(a, b, k) for a, b in zip(rest, ears)])
        elif n == "aaa":
            op = 3 if t > Lw(6, 9) - 0.05 else 0
            hd, H = stand(m, t, hero, TP, 0.0, face(t, "squint", [(Lw(6, 9) - 0.05, 90, "excited")]), ears, talk=op, nod=-0.15 * (op > 0))
        elif n == "goonj":
            k = ease(L(7), L(7) + 0.3, t)
            hd, H = stand(m, t, hero, TP, 0.05, face(t, "surprised", [(Lw(7, 4), 90, "shock")]), ears, talk=3 if t < Lw(7, 3) else 0,
                          bank=0.06 * sin(26 * t) * k)
            vib(m, hd, t, k, "#ff8a3a")
        elif n == "hero1":
            k = ease(Lw(7, 7) - 0.2, Lw(7, 7) + 0.15, t)
            up = [h + V(-0.75, 0.95, 0.35), h + V(0.75, 0.95, 0.35)]
            hd, H = stand(m, t, hero, TP, -0.15, face(t, "content", [(Lw(7, 7), 90, "smirk")]),
                          [lerp(a, b, ease(Lw(7, 6), Lw(7, 7), t)) for a, b in zip(ears, up)], nod=-0.1 * k)
            shades(m, hd, H, k)
            vib(m, hd, t, 0.6, "#ffd23a", 2, 0.85)
        elif n == "sly":
            lean = 0.28 * ease(Lw(8, 22), Lw(8, 23), t)
            shake = 0.35 * sin(14 * t) * ease(Lw(8, 26), Lw(8, 27), t) * (1 - ease(Le(8, 28) - 0.1, Le(8, 28) + 0.1, t))
            stand(m, t, hero, TP, 0.0, face(t, "smirk", [(Lw(8, 24), 90, "sly")]), rest, lean=lean, turn=shake, nod=0.1 * lean)
        elif n == "stare":
            hd, H = stand(m, t, hero, TP, 0.0, face(t, "neutral", [(FL_END + 0.55, FL_END + 0.66, "blink")]), rest)
            k = ease(FL_END + 0.1, FL_END + 0.65, t)
            pc = TP + V(lerp(2.5, 0.95, k), 0.75, 0.85)
            bigphone(m, pc, rot(-0.15 * k) @ roll(0.05 * sin(3 * t)), t, s=1.5, eyes_on=True, blink=(FL_END + 0.8 < t < FL_END + 0.9), bubble=False)
        elif n == "patli":
            hd, H = stand(m, t, hero, TP, 0.05, face(t, "surprised", [(Lw(13, 6), 90, "shock")]),
                          [lerp(a, b, ease(Lw(13, 6), Lw(13, 7), t)) for a, b in zip(rest, [hd0 + V(-0.5, -0.5, 0.5), hd0 + V(0.5, -0.5, 0.5)])],
                          lean=-0.08 * ease(Lw(13, 6), Lw(13, 7), t))
        elif n in ("andar", "sirf"):
            up = [h + V(-0.75, 0.95, 0.35), h + V(0.75, 0.95, 0.35)]
            ex = "content" if n == "andar" else face(t, "smirk", [(Lw(15, 7), 90, "sly")])
            hd, H = stand(m, t, hero, TP, 0.05 if n == "andar" else -0.1, ex, up if n == "andar" else rest, nod=-0.08)
            shades(m, hd, H, 1.0)
            vib(m, hd, t, 0.8, "#ffd23a", 3, 0.8)
            if n == "andar":
                blob(m, TP + V(0, 0.03, 0), (1.3, 0.02, 1.3), 81, "#fff3c0")      # spotlight on the floor
        return
    if n in ("page", "dlisten", "mute"):
        hd_d2, _ = None, None
        if n == "page":
            sit(m, t, dost, dx, "neutral", yaw=0.2, hands=[dh + V(-0.55, 0.05, 0.45), rec_hand(hd_d)])
            phone_in(m, rec_hand(hd_d), "#e5262f")
            stand(m, t, hero, TP + V(0.8, 0, 0.3), -0.35, face(t, "content", [(Lw(8, 5), 90, "smirk")]),
                  [hipof(hero, TP + V(0.8, 0, 0.3)) + V(-0.55, 0.05, 0.4), hipof(hero, TP + V(0.8, 0, 0.3)) + V(0.55, 0.05, 0.4)])
        elif n == "dlisten":
            ear = hd_d + V(0.62, -0.05, 0.15)
            sit(m, t, dost, dx, face(t, "happy", [(Lw(8, 14), 90, "scared")]), yaw=0.15, hands=[dh + V(-0.55, 0.05, 0.45), ear],
                turn=-0.2)
            phone(m, ear + V(0.06, 0.05, 0.02), rot(1.2), 1.3, "#e5262f", "#ff9a9a")
        elif n == "mute":
            k = ease(Lw(8, 18) - 0.05, Lw(8, 19), t)
            hd, H = sit(m, t, dost, dx, face(t, "sad", [(Lw(8, 20), 90, "tired")]), yaw=0.1,
                        hands=[lerp(dh + V(-0.55, 0.05, 0.45), hd_d + V(-0.32, -0.3, 0.6), k), lerp(dh + V(0.55, 0.05, 0.45), hd_d + V(0.32, -0.3, 0.6), k)])
            tape(m, hd, H, ease(Lw(8, 18) + 0.15, Lw(8, 19) + 0.1, t))
            phone(m, dh + V(0.5, -0.05, 0.62), rot(0.3) @ tilt(-1.4), 1.3, "#e5262f", "#ff9a9a")
        return
    if n in ("nobone", "onlyair"):
        top = NBT + V(0, 1.1, 0)
        shake = 0.25 * sin(10 * t) * ease(Lw(12, 3), Lw(12, 4), t) * (1 - ease(Lw(12, 5) - 0.1, Lw(12, 5), t)) if n == "nobone" else 0.0
        pc = top + V(-0.2, 0.52, 0.0)
        bigphone(m, pc, rot(shake) @ roll(0.5 * shake), t, s=1.0, eyes_on=True, blink=False, bubble=False)
        if n == "nobone":
            dogbone(m, top + V(0.5, 0.12, 0.4), 0.6, rot(0.3))
            if t > Lw(12, 3):
                redx(m, top + V(0.5, 0.3, 0.55), ease(Lw(12, 3), Lw(12, 3) + 0.2, t) * 0.7)
        else:
            for j in range(3):
                u = (t * 0.9 + j / 3) % 1
                halo(m, lerp(top + V(0.9, 0.7, 0.3), pc + V(0, -0.35, 0.06), u), 0.12 * (1 - 0.4 * u), "#2a7ad0", rot(-0.3), 0.025, 21)
            k = ease(Lw(12, 9), Lw(12, 9) + 0.2, t)
            sbox(m, pc + V(0, -0.5, 0.05), (0.05, 0.03, 0.02), "#fbfbf7", edge=0.004, e=0.3)
        return
    if n in ("sab", "baat", "dosti"):
        xs = SEAT["fam"]
        hxf = xs["Hero"]
        nodk = 0.1 * sin(5 * t)
        if n in ("sab", "baat"):
            wave_ = ease(Lw(14, 3), Lw(14, 5), t) if n == "baat" else 0.0
            for sp, ex in ((papa, "content"), (mum, "happy"), (dost, "smirk")):
                x = xs[sp.name]
                hp = seat_hip(x)
                hands = [hp + V(-0.55, 0.05, 0.45), lerp(hp + V(0.55, 0.05, 0.45), hp + V(0.7, 1.55 + 0.1 * sin(9 * t), 0.4), wave_)]
                sit(m, t, sp, x, face(t, ex, [(Lw(13, 11), Lw(13, 13), "neutral")]) if n == "sab" else ("happy" if sp is not dost else "laugh"),
                    yaw=0.25 * (x - hxf) / -2.7, hands=hands, nod=nodk if n == "sab" else 0.05)
            sit(m, t, hero, hxf, face(t, "worried", [(Lw(13, 12), 90, "confused")]) if n == "sab" else face(t, "surprised", [(Lw(14, 4), 90, "happy")]),
                yaw=-0.35)
        else:
            dp = seat_hip(xs["Dost"])
            hd_hf = seat_head(hxf)
            sit(m, t, dost, xs["Dost"], face(t, "happy", [(Lw(14, 9), 90, "content")]), yaw=0.35, lean=0.1,
                hands=[dp + V(-0.55, 0.05, 0.45), hd_hf + V(-0.15, -0.75, 0.0)])
            hd, _ = sit(m, t, hero, hxf, face(t, "content", [(Lw(14, 10), 90, "cry")]), yaw=-0.3, bank=-0.08)
            if t > Lw(14, 10):
                tears(m, hd, t)
        return


def dadi_scene(m, t, n):
    hip = DADIP + V(0, 0.82, 0.1)
    hd0 = hip + V(0, 1.67, 0.05)
    ph = hd0 + V(0.35, -0.8, 0.55)
    tk = talk_shape(WORDS, t, line=4) if Lw(4, 4) - 0.05 < t < Le(4, 7) + 0.05 else 0
    ex = face(t, "content", [(Lw(4, 2), Lw(4, 4), "thinking"), (Lw(4, 4), 90, "worried")])
    hd, H = dadi_sit(m, t, ex, hands=[ph + V(-0.2, -0.05, 0), ph + V(0.15, -0.1, 0)], talk=tk, nod=0.12 + 0.06 * sin(4 * t))
    phone(m, ph + V(0, 0.08, 0.04), tilt(-0.7), 1.3, "#2a9cf0")
    if n == "dadiq" and t > Lw(4, 6):
        qmark(m, hd + V(0.78, 0.3, 0.3), ease(Lw(4, 6), Lw(4, 7), t), "#2a9cf0", 0.6)


def board_scene(m, t, n):
    air = 1.0 if n in ("air", "bone", "boom") or (n == "roads" and t > Lw(9, 4)) else 0.0
    bone = 1.0 if n in ("bone", "boom") else 0.0
    if n == "roads":
        bone = 1.0 if t > Lw(9, 4) + 0.25 else 0.0
    ga = 1.0 if n == "air" else 0.0
    gb = 1.0 if n in ("bone", "boom") else 0.0
    boom = ease(Lw(11, 9) - 0.1, Lw(11, 9) + 0.2, t) if n == "boom" else 0.0
    board(m, t, air, bone, boom, ga, gb)
    if n == "board":
        h = hipof(hero, HB)
        stand(m, t, hero, HB, -0.45, face(t, "thinking", [(Lw(9, 4), 90, "excited")]),
              [h + V(-0.55, 0.05, 0.4), lerp(h + V(0.55, 0.05, 0.4), h + V(-0.2, 1.4, 0.5), ease(Lw(9, 3), Lw(9, 4), t))])


ZONE = {}
for z, names in {"home": "open face1 rec send play kaun gala del dfm seen horror dost uske wahi test kaan aaa goonj hero1 page dlisten mute sly "
                         "stare nobone onlyair patli sab baat dosti andar sirf rec2 play2 wahi2 back",
                 "dadi": "dadi dadiq",
                 "board": "board roads air bone boom"}.items():
    for nm in names.split():
        ZONE[nm] = z


def animate(m, t):
    n = getattr(m, "shot", None) or SHOT(t)
    {"home": home_scene, "dadi": dadi_scene, "board": board_scene}[ZONE[n]](m, t, n)


CUES = [
    (0.15, "pass"), (Lw(0, 6), "click"),
    (Lw(1, 5), "chime"), (Lw(1, 10), "click"),
    (L(2), "pass"), (Lw(2, 3), "thump"), (Lw(2, 9), "crack"),
    (Lw(3, 6), "click"), (Lw(3, 8), "chime"), (Lw(3, 10), "thump"),
    (L(4), "pass"), (Lw(4, 6), "click"),
    (L(5), "rumble"), (Lw(5, 9), "thump"),
    (L(6), "step"), (Lw(6, 5), "click"), (Lw(6, 9), "rumble"),
    (L(7), "rumble"), (Lw(7, 7), "chime"),
    (L(8), "pass"), (Lw(8, 18), "crack"), (Lw(8, 22), "pass"), (FL_END + 0.1, "click"),
    (L(9), "step"), (Lw(9, 4), "chime"),
    (L(10), "pass"), (L(11), "rumble"), (Lw(11, 9), "thump"),
    (L(12), "click"), (Lw(12, 3), "crack"), (Lw(12, 7), "pass"),
    (L(13), "thump"), (Lw(13, 9), "pass"),
    (Lw(14, 4), "chime"), (Lw(14, 7), "click"),
    (L(15), "rumble"), (Lw(15, 6), "chime"),
    (L(16), "click"), (Lw(16, 8), "thump"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES, signs=("", "", ""))

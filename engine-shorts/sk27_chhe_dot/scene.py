"""Sachchi Kahaani #27: Chhe Dot (a blind boy pokes six dots into paper: braille, Paris 1820s-1854).
Animation engine + our bean cast. Built from sk26's scene.py (F(), cam2(), face(), sbox(), eyes())."""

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


DORM = V(0, 0, 0)         # dormitory at night
SHOP = V(90, 0, 0)        # father's leather workshop
CLASS = V(0, 0, 90)       # classroom with the giant raised-letter books
DESK = V(70, 0, 160)      # close-up table (dice, six dots, the big A), far from every other set
COURT = V(90, 0, 90)      # snowy school courtyard
LIFT = V(-90, 0, 0)       # a modern lift lobby

# ---------------------------------------------------------------- cast (bean)
hero = B("Hero", "#3a8fd8", hair="curly", haircol="#2a1d16", scarf="#f6c337", buttons="", collar="", tall=0.98, fat=0.95)
kid = B("Kid", "#3a8fd8", hair="curly", haircol="#2a1d16", buttons="", collar="", tall=0.62, fat=1.1)
father = B("Father", "#8a5a2a", hair="bald", beard="full", beardcol="#3a2414", apron="#d9c7a0", fat=1.25, tall=0.95,
           buttons="")
friend = B("Friend", "#f2c21c", hat="flat", hatcol="#6a5846", stubble=False, fat=1.18, tall=0.84, buttons="", collar="")
girl = B("Girl", "#e23a6a", hair="braid", haircol="#1f1716", earrings=True, buttons="", collar="", tall=0.88, fat=0.9)
teacher = B("Teacher", "#3b7a45", hat="top", hatcol="#24242c", mustache="walrus", beardcol="#4a3020", glasses=True, tall=1.08,
            buttons="#c9a227")
director = B("Director", "#7d3fb5", hair="balding", haircol="#9a9aa4", beard="goatee", beardcol="#9a9aa4", bowtie="#c8342c",
             tall=1.1, fat=0.86, buttons="")
soldier = B("Soldier", "#2a3f7a", hat="peaked", hatcol="#1d2a52", hatband="#c9a227", mustache="handlebar", beardcol="#2a1d16",
            buttons="#c9a227", sash="#fbfbf7", tall=1.02, fat=1.14)
woman = B("Woman", "#ff7a1a", hair="long", haircol="#1f1716", bindi=True, earrings=True, buttons="", collar="", tall=0.94)
CAST = (hero, kid, father, friend, girl, teacher, director, soldier, woman)

INK = "#24242c"
PAPER = "#f4efe2"
DOTC = "#5a4632"


# ---------------------------------------------------------------- helpers
def sbox(m, pos, size, col, R=np.eye(3), edge=0.012, e=0.22):
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(22, 16)
    b = np.sign(q) * np.abs(q) ** e
    nn = unit(np.sign(q) * np.abs(q) ** (2 - e) / size) @ R.T
    put(m, (b * size) @ R.T + pos, 81, col, edge, n=nn)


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


def hipof(spec, o):
    return o + V(0, LEG * spec.tall, 0)


P = pose


# ---------------------------------------------------------------- props
def table(m, c, w=2.4, d=1.2, h=1.45, col="#8a5a2a"):
    sbox(m, c + V(0, h, 0), (w / 2, 0.06, d / 2), col, edge=0.012, e=0.3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            p = c + V(sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12))
            tube(m, [p, p + V(0, h, 0)], 0.06, 81, "#6a4220", 0.01)


def paper(m, c, R=np.eye(3), ndots=0, s=1.0, up=False):
    """a sheet with braille-like dots; ndots grows as he pokes. up=True: held upright facing +z."""
    RR = R @ tilt(pi / 2) if up else R
    sbox(m, c, (0.42 * s, 0.012, 0.56 * s), PAPER, RR, 0.008, e=0.3)
    k = 0
    for row in range(4):
        for cell in range(3):
            for dx in (0, 1):
                for dy in range(3):
                    if k >= ndots:
                        return
                    if (row * 7 + cell * 3 + dx * 5 + dy) % 3 == 1:   # not every slot has a dot
                        k += 1
                        continue
                    p = V((-0.3 + 0.24 * cell + 0.07 * dx) * s, 0.016, (-0.42 + 0.24 * row + 0.06 * dy) * s)
                    blob(m, c + RR @ p, (0.022 * s, 0.014, 0.022 * s), 81, DOTC, RR)
                    k += 1


def holes_sheet(m, c, R, s=1.0, lit=False):
    """a sheet held up to the light: full of holes like a sieve (front view)."""
    RR = R @ tilt(pi / 2)
    sbox(m, c, (0.42 * s, 0.012, 0.56 * s), PAPER, RR, 0.008, e=0.3)
    rng = np.random.default_rng(3)
    for i in range(46):
        x, z = rng.uniform(-0.36, 0.36), rng.uniform(-0.5, 0.5)
        blob(m, c + RR @ V(x * s, 0.014, z * s), (0.024 * s, 0.006, 0.024 * s), 81, "#fff6c8" if lit else "#3a2a1e", RR)


def awl(m, hand, R=np.eye(3), down=V(0, -1, 0)):
    """the pointed tool: wooden handle in the hand, metal spike pointing along 'down'."""
    blob(m, hand + V(0, 0.04, 0), (0.07, 0.15, 0.07), 81, "#a0622d", edge=0.01)
    tube(m, [hand - V(0, 0.08, 0), hand - V(0, 0.08, 0) + down * 0.36], 0.018, 81, "#b9bec8", 0.008)


def bed(m, c, mound=True):
    sbox(m, c + V(0, 0.3, 0), (0.9, 0.3, 1.9), "#7a4a24", edge=0.012)
    sbox(m, c + V(0, 0.66, 0), (0.85, 0.1, 1.82), "#f4f1ea", edge=0.008)
    sbox(m, c + V(0, 0.8, -1.45), (0.6, 0.12, 0.3), "#fbfbf7", edge=0.008)
    if mound:
        blob(m, c + V(0, 0.95, 0.2), (0.85, 0.35, 1.4), 81, "#3d5a8a", edge=0.012)


def big_book(m, c, R=np.eye(3), col="#7a3b22", s=1.0):
    sbox(m, c, (0.7 * s, 0.24 * s, 0.95 * s), col, R, 0.014)
    sbox(m, c + R @ V(0.04 * s, 0, 0), (0.68 * s, 0.2 * s, 0.9 * s), "#efe2c0", R, 0.0)
    sbox(m, c + R @ V(-0.66 * s, 0, 0), (0.06 * s, 0.25 * s, 0.96 * s), col, R, 0.012)


LETTERS = {
    "A": [[(-0.5, -0.6), (0, 0.6), (0.5, -0.6)], [(-0.26, -0.05), (0.26, -0.05)]],
    "B": [[(-0.4, -0.6), (-0.4, 0.6), (0.2, 0.6), (0.35, 0.35), (0.2, 0.05), (-0.4, 0.05)],
          [(0.2, 0.05), (0.42, -0.25), (0.25, -0.6), (-0.4, -0.6)]],
    "C": [[(0.4, 0.45), (0.1, 0.6), (-0.3, 0.45), (-0.45, 0.0), (-0.3, -0.45), (0.1, -0.6), (0.4, -0.45)]],
    "D": [[(-0.4, -0.6), (-0.4, 0.6), (0.1, 0.55), (0.42, 0.2), (0.42, -0.2), (0.1, -0.55), (-0.4, -0.6)]],
    "H": [[(-0.4, -0.6), (-0.4, 0.6)], [(0.4, -0.6), (0.4, 0.6)], [(-0.4, 0.0), (0.4, 0.0)]],
    "E": [[(0.4, 0.6), (-0.4, 0.6), (-0.4, -0.6), (0.4, -0.6)], [(-0.4, 0.0), (0.25, 0.0)]],
    "L": [[(-0.4, 0.6), (-0.4, -0.6), (0.4, -0.6)]],
    "O": [[(0.45 * cos(a), 0.6 * sin(a)) for a in np.linspace(0, 2 * pi, 17)]],
    "?": [[(-0.35, 0.3), (-0.2, 0.55), (0.15, 0.6), (0.38, 0.35), (0.2, 0.05), (0.0, -0.15), (0.0, -0.3)], [(0.0, -0.55), (0.0, -0.6)]],
}


def letter(m, ch, c, R, s=0.2, col="#d9c79e", r=0.12, k=1.0):
    """a raised letter on a surface: strokes drawn as ridges. R maps (x, y) of the letter onto the surface (z = up)."""
    for st in LETTERS[ch]:
        pts = [c + R @ V(x * s, y * s, 0) for x, y in st]
        tube(m, pts, r * s * k, 81, col, 0.01)


def open_book(m, c, text="HELLO", s=1.0, col="#7a3b22", fade=None):
    """a giant open book lying flat with raised letters; fade(i) -> 0..1 scale per letter."""
    sbox(m, c - V(0, 0.05, 0), (1.5 * s, 0.04, 1.0 * s), col, edge=0.012)
    for sx in (-1, 1):
        sbox(m, c + V(sx * 0.74 * s, 0.03, 0), (0.7 * s, 0.05, 0.92 * s), "#f1e6c8", edge=0.008, e=0.3)
    Rf = tilt(-pi / 2)      # letter x -> world x, letter y -> world -z ... (lying flat, top of letter away from viewer)
    for i, ch in enumerate(text):
        k = 1.0 if fade is None else fade(i)
        if k <= 0.02:
            continue
        x = -1.2 * s + 0.48 * s * i
        letter(m, ch, c + V(x, 0.09, -0.1 * s), Rf, 0.2 * s * k, k=1.0)


def stove(m, c, t, fire=True):
    sbox(m, c + V(0, 0.75, 0), (0.6, 0.75, 0.55), "#2f2f36", edge=0.016)
    sbox(m, c + V(0, 0.7, 0.53), (0.36, 0.3, 0.04), "#18181c", edge=0.008, e=0.3)
    tube(m, [c + V(0, 1.5, -0.2), c + V(0, 5.5, -0.2)], 0.14, 81, "#3a3a42", 0.012)
    if fire:
        for i in range(7):
            ph = 7 * t + i * 1.7
            h = 0.25 + 0.12 * sin(ph)
            blob(m, c + V(-0.24 + 0.08 * i, 1.55 + h * 0.6, 0.05 * sin(ph)), (0.11, h, 0.11), 81,
                 ["#ff7a1a", "#f2c21c", "#e5262f"][i % 3])
            blob(m, c + V(-0.2 + 0.07 * i, 0.72, 0.56), (0.05, 0.06 + 0.03 * sin(ph), 0.01), 81, "#ffb43a")


def dice(m, c, R, s=0.45):
    sbox(m, c, (s, s, s), "#fbfbf7", R, 0.014, e=0.18)
    pip = lambda p: blob(m, c + R @ p, (0.075 * s / 0.45, 0.075 * s / 0.45, 0.02), 81, "#16161c", R)
    for x in (-0.2, 0.2):                    # six on +z
        for y in (-0.24, 0.0, 0.24):
            pip(V(x * s / 0.45, y * s / 0.45, s + 0.005))
    blob(m, c + R @ V(0, s + 0.005, 0), (0.09 * s / 0.45, 0.02, 0.09 * s / 0.45), 81, "#e5262f", R)       # one on +y
    for d in (-1, 0, 1):                                                                                   # three on +x
        blob(m, c + R @ V(s + 0.005, 0.22 * d * s / 0.45, 0.22 * d * s / 0.45), (0.02, 0.075 * s / 0.45, 0.075 * s / 0.45), 81, "#16161c", R)


def cell6(m, c, s=1.0, glow=0.0, n=6):
    """a card with the six raised dots (2 columns x 3 rows), lying flat."""
    sbox(m, c, (0.42 * s, 0.015, 0.52 * s), PAPER, edge=0.008, e=0.3)
    k = 0
    for x in (-0.09, 0.09):
        for z in (-0.18, 0.0, 0.18):
            if k >= n:
                return
            blob(m, c + V(x * s, 0.03, z * s), (0.055 * s, 0.04 * s, 0.055 * s), 81, "#e5262f" if glow > 0.5 else DOTC, edge=0.006)
            k += 1


def card12(m, c, R, k=0.0):
    """the army code: a card with 12 dots (2 x 6) that shrinks to 6 (2 x 3) as k goes 0 -> 1. Upright, facing R's +z."""
    sbox(m, c, (0.36, 0.62 - 0.22 * k, 0.012), PAPER, R, 0.008, e=0.3)
    rows = 6 if k < 0.5 else 3
    sp = 0.18 + 0.04 * k
    for x in (-0.09, 0.09):
        for i in range(rows):
            y = (i - (rows - 1) / 2) * sp
            blob(m, c + R @ V(x * (1 + 0.3 * k), y, 0.02), (0.045, 0.045, 0.02), 81, "#e5262f" if k >= 0.5 else DOTC, R)


def sieve(m, c, t, R=np.eye(3), eyes_on=True, blink=False, look=0.0):
    """a kitchen chhalni standing on its rim, facing R's +z."""
    a = np.linspace(0, 2 * pi, 33)
    rim = [c + R @ V(0.5 * cos(u), 0.5 * sin(u), 0) for u in a]
    tube(m, rim, 0.06, 81, "#b07a3a", 0.012)
    blob(m, c, (0.47, 0.47, 0.015), 81, "#9aa0aa", R)
    for i in range(-3, 4):
        for j in range(-3, 4):
            if i * i + j * j <= 10:
                blob(m, c + R @ V(0.12 * i, 0.12 * j, 0.02), (0.022, 0.022, 0.008), 81, "#3a3d44", R)
    if eyes_on:
        eyes(m, c + R @ V(0, 0.18, 0.07), R, 2.0, look=look, blink=blink)


def finger(m, tip, col, R=np.eye(3), sleeve="#3a8fd8"):
    """a hand lying palm-down that comes in from the right; the index finger points left and its pad rests at 'tip'."""
    kn = tip + V(0.5, 0.1, 0.0)                                       # knuckle of the index finger
    tube(m, [tip + V(0.04, 0.05, 0), tip + V(0.25, 0.1, 0), kn], 0.075, 81, col, 0.01)
    blob(m, tip + V(0.02, 0.04, 0.03), (0.14, 0.055, 0.22), 81, col, edge=0.01)      # the pad
    palm = kn + V(0.3, 0.04, 0.05)
    blob(m, palm, (0.32, 0.12, 0.26), 81, col, edge=0.012)
    for dz in (0.1, 0.2, 0.29):                                          # three curled fingers
        blob(m, kn + V(0.02, -0.04, dz), (0.09, 0.08, 0.06), 81, col, edge=0.01)
    blob(m, palm + V(-0.1, -0.02, -0.27), (0.16, 0.07, 0.08), 81, col, edge=0.01)  # thumb
    tube(m, [palm + V(0.25, 0.04, 0.0), palm + V(2.6, 0.5, 0.2)], 0.19, 81, sleeve, 0.012)


def bubble(m, c, letters, fade):
    blob(m, c, (1.15, 0.55, 0.08), 81, "#fbfbf7", edge=0.014)
    for i, d in enumerate((0.5, 0.32)):
        blob(m, c + V(-0.7 - 0.25 * i, -0.65 - 0.35 * i, 0), (0.13 - 0.04 * i,) * 3, 81, "#fbfbf7", edge=0.01)
    for i, ch in enumerate(letters):
        k = fade(i)
        if k > 0.02:
            letter(m, ch, c + V(-0.72 + 0.48 * i, 0.0, 0.1), np.eye(3), 0.32 * k, col="#24242c", r=0.1)


def panel(m, c, t, press=None):
    """lift buttons with braille dots, on a wall facing +z."""
    sbox(m, c, (0.34, 0.62, 0.03), "#b9bec8", edge=0.01, e=0.3)
    for i in range(3):
        for j, x in enumerate((-0.13, 0.13)):
            p = c + V(x, 0.36 - 0.34 * i, 0.04)
            lit = press is not None and (i, j) == press[0] and t > press[1]
            blob(m, p, (0.075, 0.075, 0.03), 81, "#ffd23a" if lit else "#e8e8ec", edge=0.008)
            for d in range(1 + (i + j) % 3):          # little braille dots beside each button
                blob(m, p + V(0.1 + 0.035 * (d % 2), 0.035 - 0.035 * (d // 2), -0.01), (0.014, 0.014, 0.012), 81, "#3a3d44")


def candle(m, c, t):
    tube(m, [c, c + V(0, 0.35, 0)], 0.06, 81, "#fbf3dc", 0.008)
    blob(m, c + V(0, 0.46 + 0.01 * sin(13 * t), 0), (0.04, 0.09, 0.04), 81, "#ffb43a")


def snow(m, o, t, n=40, w=9.0):
    rng = np.random.default_rng(11)
    for i in range(n):
        x, z, ph = rng.uniform(-w, w), rng.uniform(-3, 5), rng.uniform(0, 1)
        y = 7.5 - ((t * 0.5 + ph) % 1) * 7.5
        blob(m, o + V(x + 0.2 * sin(t + i), y, z), (0.05, 0.05, 0.05), 81, "#ffffff")


# ---------------------------------------------------------------- worlds
def room(m, o, wall=31, floor="#9a6a3a", win=True, c=0.5):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), floor, edge=0.0, e=0.4)
    m.box(o + V(0, 7, -4.6), V(26, 14, 0.4), wall, c=c)
    m.box(o + V(-9.5, 7, 2), V(0.4, 14, 14), wall, c=c)
    m.box(o + V(9.5, 7, 2), V(0.4, 14, 14), wall, c=c)
    if win:
        m.box(o + V(3.4, 4.6, -4.35), V(1.8, 2.2, 0.12), 35)
        tube(m, [o + V(3.4, 3.5, -4.25), o + V(3.4, 5.7, -4.25)], 0.05, 81, "#6a4220")
        tube(m, [o + V(2.5, 4.6, -4.25), o + V(4.3, 4.6, -4.25)], 0.05, 81, "#6a4220")


def dorm(m, o):
    room(m, o, 31, "#8a5a2a")
    blob(m, o + V(3.0, 5.2, -4.25), (0.22, 0.22, 0.04), 81, "#fff3c0")          # the moon in the window
    bed(m, o + V(-3.2, 0, -2.2))
    bed(m, o + V(-5.6, 0, -2.2))
    table(m, o + V(0.9, 0, 0.0), 2.0, 1.1, 1.45)
    tube(m, [o + V(-9, 4.8, -4.3), o + V(9, 4.8, -4.3)], 0.04, 81, "#6a4220")      # a shelf rail


def shop(m, o):
    room(m, o, 31, "#7a5432", c=0.7)
    table(m, o, 3.0, 1.3, 1.2, "#7a4a24")
    blob(m, o + V(-0.6, 1.55, -0.1), (0.75, 0.3, 0.45), 81, "#8a4a24", edge=0.014)    # a saddle being stitched
    blob(m, o + V(-0.6, 1.85, -0.1), (0.35, 0.12, 0.3), 81, "#6a3418", edge=0.012)
    for i in range(4):                                                              # tools on the wall
        tube(m, [o + V(-3 + 0.7 * i, 4.2, -4.3), o + V(-3 + 0.7 * i, 3.4, -4.3)], 0.05, 81, "#9aa0aa", 0.01)
    for i in range(3):                                                              # hanging straps
        tube(m, [o + V(2.2 + 0.5 * i, 5.0, -4.3), o + V(2.25 + 0.5 * i, 3.2, -4.25)], 0.06, 81, "#6a3418", 0.01)


def classroom(m, o):
    room(m, o, 31, "#9a6a3a", c=0.3)
    table(m, o + V(0, 0, 0.6), 4.4, 1.6, 1.45)
    m.box(o + V(-2.5, 4.6, -4.35), V(3.2, 2.0, 0.1), 44)                            # notice board
    for i in range(4):                                                              # shelf of big books on the wall
        big_book(m, o + V(2.2 + 0.62 * i, 3.9, -4.0), rot(pi / 2) @ roll(pi / 2), ["#7a3b22", "#2a3f7a", "#3b7a45", "#8a4a24"][i], 0.6)


def desk_set(m, o):
    sbox(m, o + V(0, 1.4, 0), (3.0, 0.08, 2.4), "#2f5a3a", edge=0.012, e=0.3)       # green felt table
    m.box(o + V(0, 5, -3.2), V(14, 10, 0.4), 31, c=0.2)
    for sx in (-1, 1):
        tube(m, [o + V(sx * 2.7, 0, 1.0), o + V(sx * 2.7, 1.35, 1.0)], 0.08, 81, "#6a4220")


def court(m, o):
    sbox(m, o + V(0, -0.02, 0), (16, 0.04, 14), "#eef2f6", edge=0.0, e=0.4)          # snow
    m.box(o + V(0, 6, -5.0), V(30, 12, 0.5), 38, c=0.4)                             # school building
    m.box(o + V(0, 1.6, -4.7), V(2.0, 3.2, 0.15), 44)                               # door
    m.box(o + V(0, 4.0, -4.6), V(3.6, 0.9, 0.2), 50)                                # "1854" board over the door
    for x in (-5.0, 5.0):
        m.box(o + V(x, 5.2, -4.7), V(1.6, 1.8, 0.12), 34)                           # windows
    for i, x in enumerate((-11, -8, 8, 11)):
        pine(m, o + V(x, 0, -2 - (i % 2)), 6 + (i % 2))
    for x in (-3.5, 3.5):                                                           # benches with snow
        sbox(m, o + V(x, 0.8, 0.5), (1.1, 0.07, 0.35), "#7a4a24", edge=0.01)
        sbox(m, o + V(x, 0.9, 0.5), (1.05, 0.04, 0.32), "#ffffff", edge=0.0)
        for sx in (-1, 1):
            tube(m, [o + V(x + sx * 0.9, 0, 0.5), o + V(x + sx * 0.9, 0.8, 0.5)], 0.05, 81, "#5a3418")


def lobby(m, o):
    sbox(m, o + V(0, -0.02, 0), (14, 0.04, 14), "#c9ccd2", edge=0.0, e=0.4)
    m.box(o + V(0, 7, -4.6), V(26, 14, 0.4), 13, c=0.5)
    for sx in (-1, 1):
        sbox(m, o + V(-1.6 + sx * 0.62, 2.2, -4.35), (0.6, 2.2, 0.05), "#aab0ba", edge=0.012, e=0.3)
    sbox(m, o + V(-1.6, 4.7, -4.35), (1.3, 0.25, 0.05), "#3a3d44", edge=0.01, e=0.3)
    blob(m, o + V(3.6, 0.6, -3.8), (0.5, 0.6, 0.5), 81, "#b5562e", edge=0.012)           # a plant pot
    blob(m, o + V(3.6, 1.7, -3.8), (0.7, 0.7, 0.6), 81, "#3b7a45", edge=0.012)


def world(m):
    a = np.linspace(-200, 200, 161)
    terrain(m, a, a, lambda x, z: 0 * x - 0.06)
    dorm(m, DORM)
    shop(m, SHOP)
    classroom(m, CLASS)
    desk_set(m, DESK)
    court(m, COURT)
    lobby(m, LIFT)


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


# key places
HD = DORM + V(0.9, 0, -0.95)              # hero behind the dorm table
PAP = DORM + V(0.75, 1.53, 0.05)          # paper on the table
FATHER = SHOP + V(-1.5, 0, -1.05)
KIDP = SHOP + V(1.0, 0, 0.95)
AWL0 = SHOP + V(0.35, 1.29, 0.5)          # the awl lying on the bench
GIRLC = CLASS + V(-1.0, 0, -0.4)          # girl behind the class desk
BOOKC = CLASS + V(-1.0, 1.56, 0.75)       # open giant book on the desk
TEACH = CLASS + V(1.8, 0, 1.9)
FRIENDC = CLASS + V(-2.6, 0, 2.2)
HEROC = CLASS + V(1.2, 0, -0.4)
STOVE = CLASS + V(-4.6, 0, -2.6)
DIRP = CLASS + V(-2.6, 0, 1.6)
DESKP = DESK + V(0, 1.5, 0.2)
SOLP = COURT + V(-1.2, 0, 1.2)
HCOURT = COURT + V(1.3, 0, 1.3)
LAUGHF = COURT + V(-1.0, 0, 1.6)
PANEL = LIFT + V(0.4, 1.9, -4.36)
WOMAN = LIFT + V(-0.3, 0, -3.0)
OPEN = F(HD + V(-0.1, 0, 0.4), 2.2, 7.6, 12, 0.5, 46)


def build_shots():
    S = []
    add = lambda name, t0, fr, light="noon", punch=None: S.append((name, t0, fr, light, punch))
    add("dorm", 0.0, OPEN, "dusk", Lw(0, 5))
    add("awl", Lw(0, 7) - 0.06, F(PAP + V(0.1, 0, 0), 0.25, 3.9, 22, 1.5, 42), "dusk", Lw(0, 12))
    add("face", Lw(0, 10) - 0.06, F(HD, 2.6, 5.6, 10, 0.1, 38), "dusk", None)
    add("shop", L(1) - 0.04, F(SHOP + V(0, 0, 0.2), 1.9, 10.5, 14, 0.6, 46), "dawn", Lw(1, 1))
    add("reach", Lw(1, 6) - 0.05, F(KIDP + V(-0.5, 0, -0.45), 1.2, 7.2, -32, 0.7, 44), "dawn", Lw(1, 8))
    add("dark", Lw(1, 10) - 0.04, F(KIDP + V(-0.55, 0, -0.3), 1.6, 7.4, 22, 0.3, 42), "night", None)
    add("school", L(2) - 0.04, F(CLASS + V(0, 0, 0.6), 2.1, 12.5, 8, 0.8, 46), "noon", Lw(2, 4))
    add("heavy", Lw(2, 5) - 0.05, F(GIRLC + V(0.3, 0, 1.0), 2.0, 6.6, 14, 0.2, 40), "noon", Lw(2, 6))
    add("trace", L(3) - 0.04, F(BOOKC, 0.05, 3.6, 8, 2.1, 42), "noon", Lw(3, 2))
    add("tracef", Lw(3, 4) - 0.05, F(GIRLC, 2.4, 5.6, 16, 0.2, 38), "noon", Lw(3, 6))
    add("soldier", L(4) - 0.04, F(COURT + V(0.05, 0, 1.25), 2.2, 11.8, 10, 0.5, 44), "noon", Lw(4, 6))
    add("twelve", Lw(4, 8) - 0.05, F(SOLP + V(0.4, 0, 0.3), 2.4, 5.0, 25, 0.1, 40), "noon", None)
    add("six", Lw(4, 11) - 0.05, F(HCOURT, 2.3, 5.8, 8, 0.2, 40), "noon", Lw(4, 12))
    add("laugh", L(5) - 0.04, F(COURT + V(0.1, 0, 1.2), 2.2, 10.2, 10, 0.3, 44), "noon", Lw(5, 2))
    add("sieve", Lw(5, 7) - 0.05, F(LAUGHF, 2.6, 5.4, 12, 0.1, 38), "noon", Lw(5, 8))
    add("teacher", L(6) - 0.04, F(TEACH + V(-0.6, 0, -0.2), 2.3, 9.0, 10, 0.4, 44), "noon", Lw(6, 3))
    add("eyes", Lw(6, 7) - 0.05, F(TEACH + V(0.3, 0, 0), 2.6, 6.2, 14, 0.1, 40), "noon", Lw(6, 10))
    add("director", L(7) - 0.04, F(DIRP, 2.6, 7.4, 14, 0.3, 42), "noon", Lw(7, 5))
    add("fire", Lw(7, 8) - 0.05, F(STOVE + V(1.0, 0, 0.6), 1.9, 7.0, 24, 0.4, 42), "noon", Lw(7, 9))
    add("saza", Lw(7, 11) - 0.05, F(CLASS + V(0.1, 0, 0.2), 2.3, 9.0, 10, 0.4, 44), "noon", Lw(7, 15))
    add("allreal", L(8) - 0.04, F(HD, 2.4, 6.6, 10, 0.2, 40), "dawn", Lw(8, 4))
    add("sievey", Lw(8, 7) - 0.05, F(PAP + V(-0.2, -0.1, 0), 0.4, 4.6, 14, 0.4, 40), "dawn", Lw(8, 9))
    add("agar", Lw(8, 12) - 0.05, F(HD, 2.5, 5.4, 10, 0.1, 38), "dawn", Lw(8, 14))
    add("stare", Lw(8, 16) - 0.05, F(HD + V(-0.25, 0, 0), 2.35, 6.9, 8, 0.0, 40), "dawn", None)
    add("blanket", L(9) - 0.04, F(DORM + V(-3.2, 0, -1.6), 1.7, 8.6, 14, 0.9, 46), "dusk", Lw(9, 4))
    add("bigbook", L(10) - 0.04, F(GIRLC + V(0.95, 0, 0.5), 2.1, 8.6, 6, 0.4, 44), "noon", Lw(10, 2))
    add("forget", Lw(10, 3) - 0.05, F(GIRLC + V(0.9, 0, 0), 3.3, 9.4, 8, 0.2, 46), "noon", Lw(10, 6))
    add("fall", Lw(10, 9) - 0.05, F(TEACH, 2.0, 7.6, 12, 0.3, 42), "noon", Lw(10, 11))
    add("ruko", L(11) - 0.04, F(FRIENDC, 2.3, 5.6, 12, 0.1, 38), "noon", Lw(11, 1))
    add("dice", Lw(11, 2) - 0.05, F(DESKP + V(0.3, 0.3, 0), 0.1, 3.4, 8, 1.0, 38), "noon", Lw(11, 4))
    add("cell", L(12) - 0.04, F(DESKP + V(0.05, 0, 0), 0.15, 3.4, 4, 1.8, 40), "noon", Lw(12, 3))
    add("aha", Lw(12, 7) - 0.05, F(HEROC, 2.6, 5.6, 10, 0.2, 38), "noon", Lw(12, 8))
    add("bigA", L(13) - 0.04, F(DESKP, 0.1, 4.0, 4, 2.2, 42), "noon", Lw(13, 4))
    add("tukde", Lw(13, 5) - 0.05, F(GIRLC + V(0.95, 0, 0.5), 2.2, 8.6, 10, 0.4, 44), "noon", Lw(13, 7))
    add("later", L(14) - 0.04, F(COURT + V(3.5, 0, 0.5), 1.1, 6.6, -12, 0.6, 42), "dusk", Lw(14, 4))
    add("adopt", Lw(14, 6) - 0.05, F(COURT + V(-0.1, 0, 1.0), 2.6, 12.5, 6, 0.6, 46), "dawn", Lw(14, 11))
    add("lift", L(15) - 0.04, F(WOMAN + V(0.4, 0, -0.2), 2.4, 7.0, 32, 0.3, 42), "noon", Lw(15, 6))
    add("buttons", Lw(15, 7) - 0.05, F(PANEL, 0.0, 2.6, 18, 0.1, 38), "noon", None)
    add("callback", Lw(15, 9) - 0.05, F(HD + V(-0.1, 0, 0.3), 2.1, 7.0, 16, 0.5, 44), "dusk", Lw(15, 12))
    add("smile", Lw(15, 14) - 0.05, F(HD, 2.6, 5.4, 8, 0.1, 38), "dusk", Lw(15, 18))
    add("back", Le(15, 19) + 0.02, OPEN, "dusk", None)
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


FL_END = Le(8, 18)          # "karna."


# ---------------------------------------------------------------- acting
def poke(m, t, spec, o, yaw, pap, expr, ndots, rate=9.0, id=None, nod=0.25, look=True):
    """standing at the table, left hand on the paper, right hand pecking with the awl."""
    hip = hipof(spec, o)
    peck = max(0.0, sin(rate * t))
    hr = pap + V(0.22, 0.5 + 0.2 * peck, 0.05)
    hl = pap + V(-0.32, 0.12, 0.1)
    head, H = P(m, t, spec, o, yaw=yaw, nod=nod, lean=0.12, turn=0.12 * sin(1.7 * t), hands=[hl, hr], expression=expr, id=id or spec.name)
    awl(m, hr)
    paper(m, pap, ndots=ndots)
    return head, H


def dots_at(t, t0=0.0, rate=3.2, base=4):
    return int(base + max(0.0, t - t0) * rate)


def dorm_scene(m, t, n):
    if n in ("dorm", "awl", "face", "back", "callback", "smile"):
        if n in ("callback", "smile", "back"):
            ex = face(t, "content", [(Lw(15, 13), 90, "happy"), (Lw(15, 18), 90, "smile")]) if n != "back" else "determined"
        else:
            ex = face(t, "determined", [(Lw(0, 5), Lw(0, 10), "thinking"), (Lw(0, 10), 90, "determined"), (Lw(0, 13), 90, "content")])
        tt = 0.0 if n == "back" else t
        poke(m, t, hero, HD, 0.15, PAP, ex, dots_at(tt) if n != "callback" and n != "smile" else 40, nod=0.32 if n == "awl" else 0.2)
        candle(m, DORM + V(1.7, 1.51, -0.15), t)
        return
    if n in ("allreal", "agar", "stare", "sievey"):
        hp = HD
        paper(m, PAP, ndots=40)
        if n == "allreal":
            hip = hipof(hero, hp)
            P(m, t, hero, hp, yaw=0.15, nod=0.05 * sin(4 * t), hands=[hip + V(-0.75, 1.25, 0.5), hip + V(0.75, 1.25, 0.5)],
              expression=face(t, "happy", [(Lw(8, 4), 90, "smirk")]), id="hero")
            return
        if n == "sievey":
            hop = 0.18 * abs(sin(7 * (t - Lw(8, 7)))) * (t < Lw(8, 11))
            sieve(m, PAP + V(-0.15, 0.52 + hop, 0.1), t, rot(0.2), look=0.3 * sin(3 * t))
            return
        if n == "agar":
            up_ = ease(Lw(8, 12), Lw(8, 12) + 0.35, t)
            hip = hipof(hero, hp)
            P(m, t, hero, hp, yaw=0.2, turn=0.1 * sin(5 * t), lean=0.16 * up_, hands=[None, hip + V(0.7, 0.9 + 0.5 * up_, 0.6)],
              expression=face(t, "smirk", [(Lw(8, 14), 90, "sly")]), id="hero")
            return
        end = FL_END + 0.05
        shake = 0.26 * sin(13 * t) * ease(Lw(8, 16), Lw(8, 17), t) * (1 - ease(end - 0.2, end, t))
        P(m, t, hero, hp, yaw=0.2, turn=shake, lean=0.05 * (1 - ease(end, end + 0.3, t)),
          expression=face(t, "sly", [(end, 90, "neutral"), (end + 0.5, 90, "blink"), (end + 0.6, 90, "neutral")]), id="hero")
        k = ease(end + 0.05, end + 0.45, t)
        if k > 0.01:    # the chhalni rolls in on the table and stares too
            bl = end + 0.72 < t < end + 0.82
            sieve(m, PAP + V(-1.9 + 1.4 * k, 0.52, 0.15), t, rot(0.15) @ roll(-2.5 * (1 - k)), blink=bl)
        return
    if n == "blanket":
        bed(m, DORM + V(-3.2, 0, -2.2), mound=False)
        c = DORM + V(-3.2, 0.2, -2.0)
        for i, (sp, dx) in enumerate(((hero, -0.45), (friend, 0.5))):
            o = c + V(dx, 0, 0.3)
            hip = hipof(sp, o)
            P(m, t, sp, o, yaw=0.0 + 0.25 * (1 if dx < 0 else -1), nod=0.35, bob=0.04 * abs(sin(6 * t + i)),
              hands=[hip + V(-0.25, 0.55, 0.65), hip + V(0.25, 0.55 + 0.04 * sin(9 * t + i), 0.65)],
              expression=face(t, "content" if i == 0 else "smile", [(Lw(9, 4), 90, "laugh" if i else "happy")]), id=sp.name)
            paper(m, hip + V(0, 0.45, 0.7), ndots=30, s=0.7)
        # the blanket over both of them (a tent, open towards the camera)
        blob(m, c + V(0, 3.15, -0.3), (1.45, 0.55, 1.2), 81, "#3d5a8a", edge=0.014)
        for sx in (-1, 1):
            blob(m, c + V(sx * 1.25, 1.9, -0.3), (0.3, 1.3, 1.1), 81, "#3d5a8a", edge=0.014)
        candle(m, DORM + V(-1.5, 0.72, -1.3), t)
        return


def shop_scene(m, t, n):
    if n == "shop":
        hipf = hipof(father, FATHER)
        P(m, t, father, FATHER, yaw=0.5, nod=0.3, hands=[SHOP + V(-0.9, 1.75, -0.05), SHOP + V(-0.3, 1.75 + 0.08 * sin(8 * t), 0.1)],
          expression="content", id="father")
        P(m, t, kid, KIDP, yaw=-0.5, bob=0.06 * abs(sin(5 * t)), expression=face(t, "happy", [(Lw(1, 1), 90, "excited")]), id="kid")
        awl(m, AWL0 + V(0, 0.0, 0), roll(pi / 2) @ np.eye(3), down=V(1, 0, 0))
        return
    if n == "reach":
        k = ease(Lw(1, 6), Lw(1, 8) + 0.1, t)
        hip = hipof(kid, KIDP)
        hand = lerp(hip + V(-0.3, 0.45, 0.45), AWL0 + V(0.05, 0.12, 0.05), k)
        P(m, t, kid, KIDP, yaw=-1.25, lean=0.15 * k, hands=[hand, None], expression=face(t, "happy", [(Lw(1, 8), 90, "surprised")]), id="kid")
        if k < 0.98:
            awl(m, AWL0, down=V(1, 0, 0))
        else:
            awl(m, hand + V(0, 0.08, 0), down=unit(V(0.3, 0.6, 0.5)))
        return
    if n == "dark":
        hip = hipof(kid, KIDP)
        P(m, t, kid, KIDP, yaw=0.1, nod=0.15, hands=[hip + V(-0.3, 1.1, 0.45), hip + V(0.3, 1.1, 0.45)],
          expression=face(t, "scared", [(Lw(1, 12), 90, "cry")]), id="kid")
        k = ease(Lw(1, 10), Lw(1, 12) + 0.2, t)
        fp = lerp(FATHER, KIDP + V(-1.15, 0, -0.35), k)
        hipf = hipof(father, fp)
        P(m, t, father, fp, yaw=0.9, lean=0.3 * k, hands=[KIDP + V(-0.5, 1.2, 0.0), KIDP + V(0.1, 1.5, -0.4)] if k > 0.6 else None,
          expression="scared", id="father")
        return


def class_scene(m, t, n):
    c = CLASS
    if n in ("school", "heavy"):
        for i in range(3):
            big_book(m, c + V(1.0 + 0.0 * i, 1.75 + 0.48 * i, 0.6), rot(0.1 * i), ["#7a3b22", "#2a3f7a", "#3b7a45"][i])
        if n == "school":
            open_book(m, BOOKC)
            P(m, t, girl, GIRLC, yaw=0.1, nod=0.3, hands=[BOOKC + V(-0.6, 0.25, 0.1), BOOKC + V(-0.1 + 0.25 * sin(1.5 * t), 0.25, 0.1)],
              expression=face(t, "thinking", [(Lw(2, 4), 90, "tired")]), id="girl")
            P(m, t, hero, HEROC, yaw=-0.2, nod=0.2, hands=[c + V(0.6, 1.8, 0.4), c + V(1.5, 1.8, 0.4)], expression="neutral", id="hero")
            return
        # heavy: the girl tries to lift a giant book
        k = abs(sin(3.2 * (t - Lw(2, 5))))
        gp = GIRLC + V(0.3, 0, 0.6)
        hip = hipof(girl, gp)
        bc = hip + V(0, 0.75 + 0.18 * k, 0.75)
        big_book(m, bc, rot(0.15 * sin(4 * t)) @ roll(0.1 * sin(5 * t)), "#8a4a24", 1.05)
        P(m, t, girl, gp, yaw=0.0, lean=-0.15, bob=-0.1 * k, hands=[bc + V(-0.72, 0, 0.1), bc + V(0.72, 0, 0.1)],
          expression=face(t, "worried", [(Lw(2, 6), 90, "tired")]), id="girl")
        return
    if n in ("trace", "tracef"):
        open_book(m, BOOKC)
        u = (t - L(3)) / 3.0
        hx = -1.25 + 0.95 * sat(u)
        if n == "trace":
            blob(m, BOOKC + V(hx, 0.24 + 0.03 * sin(14 * t), -0.1), (0.2, 0.16, 0.2), 81, girl.body, edge=0.014)
            return
        P(m, t, girl, GIRLC, yaw=0.0, nod=0.35, hands=[BOOKC + V(-0.9, 0.22, 0.25), BOOKC + V(hx, 0.2 + 0.03 * sin(14 * t), -0.1)],
          expression=face(t, "thinking", [(Lw(3, 6), 90, "tired")]), id="girl")
        return
    if n in ("teacher", "eyes", "fall"):
        if n == "fall":
            # carrying a tall stack of giant books; at "bhool" the stack topples onto him
            tf = Lw(10, 10)
            hip = hipof(teacher, TEACH)
            for i in range(4):
                u = sat((t - tf - 0.05 * i) / 0.45)
                base = hip + V(1.0, 0.35 + 0.48 * i, 0.35)
                fallp = TEACH + V(0.6 + 0.6 * i, 0.25 + 0.06 * i, 0.7 + 0.25 * (i % 2)) if i < 2 else hip + V(0.9 + 0.5 * (i - 2), 0.45 - 0.2 * (i - 2), 0.6)
                p = lerp(base, fallp, ease(0, 1, u)) + V(0, 1.0 * sin(pi * u) * (1 - u), 0)
                big_book(m, p, rot(0.4 * i * u + 0.05 * sin(5 * t)) @ roll(1.4 * u * (1 if i % 2 else -1)),
                         ["#7a3b22", "#2a3f7a", "#3b7a45", "#8a4a24"][i])
            hands = [hip + V(0.35, 0.55, 0.5), hip + V(1.0, 0.1, 0.5)] if t < tf + 0.1 else [hip + V(-0.7, 2.0, 0.2), hip + V(0.7, 2.1, 0.2)]
            P(m, t, teacher, TEACH, yaw=-0.1, lean=-0.1 if t < tf else 0.15 * sat((t - tf) / 0.3), bob=-0.1 * sat((t - tf) / 0.3),
              hands=hands, expression=face(t, "smirk", [(tf, tf + 0.5, "shock"), (tf + 0.5, 90, "cry")]), id="teacher")
            return
        hip = hipof(teacher, TEACH)
        bc = hip + V(0.0, 0.95, 0.7)
        if n == "teacher":
            big_book(m, bc, rot(0.1) @ roll(0.08 * sin(3 * t)), "#7a3b22")
            P(m, t, teacher, TEACH, yaw=-0.15, nod=-0.05, hands=[bc + V(-0.7, 0, 0.15), bc + V(0.7, 0, 0.15)],
              expression=face(t, "happy", [(Lw(6, 3), 90, "laugh")]), id="teacher")
            for sp, o, i in ((friend, TEACH + V(-1.9, 0, -1.3), 0), (girl, TEACH + V(1.5, 0, -1.4), 1)):
                h = hipof(sp, o)
                kk = abs(sin(8 * t + i))
                P(m, t, sp, o, yaw=yaw_to(o, TEACH) * 0.5, hands=[h + V(-0.55, 1.8 + 0.3 * kk, 0.2), h + V(0.55, 1.8 + 0.3 * (1 - kk), 0.2)],
                  expression="excited" if i else "happy", id=sp.name)
            return
        # eyes: reads the big letters with his eyes (sighted), smug
        R = rot(-0.9) @ tilt(-0.5)
        bk = bc + V(1.3, -0.25, 0.0)
        big_book(m, bk, R, "#7a3b22", 0.75)
        P(m, t, teacher, TEACH, yaw=0.35, turn=0.25, nod=0.15 * sin(2.5 * t) - 0.1, hands=[bk + V(-0.45, -0.1, 0.25), bk + V(0.3, -0.35, 0.3)],
          expression=face(t, "smirk", [(Lw(6, 10), 90, "content")]), id="teacher")
        return
    if n in ("director", "fire", "saza"):
        if n == "director":
            hip = hipof(director, DIRP)
            wag = 0.15 * sin(10 * t) * (t > Lw(7, 4))
            P(m, t, director, DIRP, yaw=0.25, turn=0.1 * sin(3 * t), hands=[hip + V(-0.6, 0.55, 0.3), hip + V(0.65 + wag, 1.9, 0.5)],
              expression=face(t, "angry", [(Lw(7, 5), 90, "furious")]), id="director")
            cell6(m, hip + V(-0.65, 0.6, 0.45), 0.7)
            return
        if n == "fire":
            stove(m, STOVE, t)
            dp = STOVE + V(1.7, 0, 0.9)
            hip = hipof(director, dp)
            tt = Lw(7, 9)
            u = sat((t - tt + 0.35) / 0.6)
            p = lerp(hip + V(-0.5, 1.3, 0.3), STOVE + V(0, 1.75, 0), u) + V(0, 0.9 * sin(pi * u), 0)
            if u < 0.98:
                big_book(m, p, rot(3 * u) @ roll(2 * u), "#2a3f7a", 0.45)
            P(m, t, director, dp, yaw=-0.75, hands=[hip + V(-0.6 - 0.3 * (1 - u), 1.3 + 0.3 * (1 - u), 0.3), hip + V(0.6, 0.6, 0.3)],
              expression=face(t, "furious", [(tt + 0.3, 90, "angry")]), id="director")
            return
        # saza: hero and girl caught, standing at the wall; the director wags at them
        for sp, o in ((hero, c + V(1.0, 0, -2.4)), (girl, c + V(-0.6, 0, -2.4))):
            P(m, t, sp, o, yaw=0.1 * (1 if sp is hero else -1), nod=0.3, expression=face(t, "sad", [(Lw(7, 15), 90, "cry" if sp is girl else "sad")]),
              id=sp.name)
        dp = c + V(-2.5, 0, -0.6)
        hip = hipof(director, dp)
        P(m, t, director, dp, yaw=0.8, hands=[hip + V(-0.5, 0.5, 0.3), hip + rot(0.8) @ V(0.6, 1.9 + 0.12 * sin(11 * t), 0.5)],
          expression="angry", id="director")
        return
    if n in ("bigbook", "forget", "tukde"):
        fade = None
        if n == "forget":
            fade = None
        open_book(m, BOOKC)
        if n == "tukde":
            u = (t - Lw(13, 5)) * 0.8
            hx = -1.2 + 0.5 * (int(u * 4) / 4)
        else:
            u = (t - L(10)) / 3.2
            hx = -1.25 + 1.3 * sat(u)
        P(m, t, girl, GIRLC, yaw=0.0, nod=0.35, hands=[BOOKC + V(-0.9, 0.22, 0.25), BOOKC + V(hx, 0.2 + 0.03 * sin(14 * t), -0.1)],
          expression=face(t, "thinking", [(Lw(10, 8), 90, "confused")]) if n != "tukde" else face(t, "tired", [(Lw(13, 7), 90, "sad")]),
          id="girl")
        hb = BOOKC + V(1.95, 0, 0)
        open_book(m, hb, "BAD", s=0.75, col="#2a3f7a")
        hp2 = GIRLC + V(1.85, 0, 0)
        hx2 = -0.8 + 0.9 * sat((t - L(10)) / 3.2) if n != "tukde" else -0.8 + 0.4 * (int((t - Lw(13, 5)) * 3.2) / 4)
        P(m, t, hero, hp2, yaw=-0.1, nod=0.3, hands=[hb + V(-0.7, 0.2, 0.2), hb + V(hx2, 0.2 + 0.03 * sin(13 * t + 1), -0.05)],
          expression=face(t, "worried", [(Lw(10, 10), 90, "tired")]) if n != "tukde" else face(t, "tired", [(Lw(13, 7), 90, "angry")]), id="hero")
        if n == "forget":
            bubble(m, hipof(girl, GIRLC) + V(1.25, 3.1, 0.3), "ABCD" if t < Lw(10, 10) else "ABC?",
                   lambda i: 1.0 - ease(Lw(10, 4) + 0.55 * i, Lw(10, 4) + 0.55 * i + 0.3, t) if i < 3 else 1.0)
        return
    if n == "ruko":
        hip = hipof(friend, FRIENDC)
        P(m, t, friend, FRIENDC, yaw=0.15, turn=-0.3 + 0.4 * ease(L(11), L(11) + 0.4, t), hands=[hip + V(0.5, 2.0 + 0.08 * sin(10 * t), 0.3), None],
          expression=face(t, "surprised", [(Lw(11, 1), 90, "confused")]), id="friend")
        return
    if n == "aha":
        cell6(m, HEROC + V(0, 1.53, 0.7), 1.0)
        hip = hipof(hero, HEROC)
        tap = 0.05 * abs(sin(6 * t))
        P(m, t, hero, HEROC, yaw=0.0, nod=0.15, hands=[HEROC + V(-0.5, 1.6, 0.7), HEROC + V(0.0, 1.72 + tap, 0.7)],
          expression=face(t, "surprised", [(Lw(12, 8), 90, "excited")]), id="hero")
        if t > Lw(12, 8):
            for i in range(6):
                a = 2 * pi * i / 6 + 2 * t
                blob(m, hip + V(0.7 * cos(a), 2.9 + 0.3 * sin(a), 0.4), (0.07, 0.07, 0.07), 81, "#ffd23a")
        return


def desk_scene(m, t, n):
    c = DESKP
    if n == "dice":
        k = ease(Lw(11, 2), Lw(11, 4), t)
        R = rot(5 * (1 - k)) @ roll(4 * (1 - k)) @ tilt(3 * (1 - k))
        p = c + V(0, 0.45 + 1.0 * (1 - k) * abs(sin(9 * (1 - k))), 0)
        dice(m, p, R)
        return
    if n == "cell":
        dice(m, c + V(-0.95, 0.35, -0.5), rot(0.3), 0.35)
        cell6(m, c + V(0.3, 0.0, 0.0), 0.8)
        k = ease(Lw(12, 2), Lw(12, 4), t)
        finger(m, c + V(0.3, 0.06 + 0.7 * (1 - k) + 0.01 * sin(12 * t) * k, 0.0), "#f3d9c4")
        if t > Lw(12, 8):     # the dots light up: read at once
            cell6(m, c + V(0.3, 0.004, 0.0), 0.8, glow=1.0)
        return
    if n == "bigA":
        R = tilt(-pi / 2)
        letter(m, "A", c + V(0, 0.02, 0.1), R, 1.1, col="#e2d2a8", r=0.06)
        u = (t - L(13)) * 1.2
        st = int(u * 2.5)              # jumps from piece to piece
        pts = [(-0.5, -0.6), (-0.25, 0.0), (0, 0.6), (0.25, 0.0), (0.5, -0.6), (0.0, -0.05)]
        x, y = pts[min(st, 5)]
        finger(m, c + V(x * 1.1, 0.1 + 0.05 * abs(sin(10 * t)), -y * 1.1 + 0.1), "#f3d9c4")
        cell6(m, c + V(1.6, 0.0, 0.6), 0.6)          # the little six-dot card beside it, for scale
        return


def court_scene(m, t, n):
    o = COURT
    snow(m, o, t)
    if n in ("soldier", "twelve", "six"):
        hip = hipof(soldier, SOLP)
        cardp = SOLP + V(0.75, 2.05, 0.55)
        if n in ("soldier", "twelve"):
            card12(m, cardp, rot(0.0), 0.0)
            P(m, t, soldier, SOLP, yaw=0.45, hands=[hip + V(-0.5, 0.55, 0.3), cardp + V(0.0, -0.4, -0.05)],
              expression=face(t, "smile", [(Lw(4, 6), 90, "happy")]), id="soldier")
            if n == "soldier":
                P(m, t, hero, HCOURT, yaw=-0.55, nod=0.1, expression=face(t, "thinking", [(Lw(4, 7), 90, "surprised")]), id="hero")
            return
        k = ease(Lw(4, 11), Lw(4, 12) + 0.2, t)
        hh = hipof(hero, HCOURT)
        cp = hh + V(0.0, 0.62, 0.8)
        card12(m, cp, rot(0.0), k)
        P(m, t, hero, HCOURT, yaw=0.0, nod=0.1, hands=[cp + V(-0.42, -0.2, -0.05), cp + V(0.42, -0.2, -0.05)],
          expression=face(t, "determined", [(Lw(4, 12), 90, "excited")]), id="hero")
        return
    if n in ("laugh", "sieve"):
        hip = hipof(friend, LAUGHF)
        talk = talk_shape(WORDS, t, line=5)
        if n == "laugh":
            P(m, t, friend, LAUGHF, yaw=0.3, nod=0.12 * sin(11 * t), talk=talk, hands=[hip + V(-0.4, 0.4, 0.5), hip + V(0.75, 1.0, 0.6)],
              expression=face(t, "laugh", [(Lw(5, 2), 90, "smirk")]), id="friend")
            hp = o + V(1.05, 0, 0.5)
            hh = hipof(hero, hp)
            paper(m, hh + V(0, 0.5, 0.6), ndots=24, up=True)
            P(m, t, hero, hp, yaw=-0.3, nod=0.15, hands=[hh + V(-0.35, 0.3, 0.55), hh + V(0.35, 0.3, 0.55)], expression="sad", id="hero")
            gp = o + V(-1.9, 0, 0.0)
            P(m, t, girl, gp, yaw=0.4, nod=0.1 * sin(9 * t), expression="laugh", id="girl")
            return
        sp = hip + V(0.8, 1.8, 0.5)
        holes_sheet(m, sp, rot(0.1), lit=True)
        P(m, t, friend, LAUGHF, yaw=0.15, talk=talk, hands=[sp + V(-0.42, -0.3, -0.05), sp + V(0.4, -0.45, -0.05)],
          expression=face(t, "laugh", [(Lw(5, 8), 90, "laugh")]), id="friend")
        return
    if n == "later":
        # dusk, snow on the empty bench: his pointed tool and a pile of dotted pages
        bc = o + V(3.5, 0.95, 0.5)
        for i in range(3):
            paper(m, bc + V(-0.4 + 0.08 * i, 0.01 * i, 0.0), rot(0.2 * i), ndots=30, s=0.8)
        awl(m, bc + V(0.55, 0.06, 0.05), down=V(1, 0, 0))
        candle(m, bc + V(0.8, 0.0, -0.1), t)
        tube(m, [bc + V(-1.0, 0.04, 0.25), bc + V(-0.6, 0.06, 0.3), bc + V(-0.2, 0.05, 0.22), bc + V(0.1, 0.04, 0.32), bc + V(0.15, -0.4, 0.38)],
             0.07, 81, "#f6c337", 0.012)       # his yellow scarf
        return
    if n == "adopt":
        # the school takes the six dots: kids get small dot books, the teacher hands them out
        tp = o + V(1.25, 0, 0.6)
        hip = hipof(teacher, tp)
        up_t = ease(Lw(14, 6), Lw(14, 6) + 0.4, t)
        cardp = hip + V(-0.55, 1.2 + 1.0 * up_t, 0.6)
        card12(m, cardp, rot(-0.25), 1.0)
        P(m, t, teacher, tp, yaw=-0.4, hands=[cardp + V(0.0, -0.35, -0.05), hip + V(0.6, 0.7, 0.3)],
          expression=face(t, "content", [(Lw(14, 11), 90, "happy")]), id="teacher")
        for i, (sp, x) in enumerate(((girl, -1.45), (friend, -0.1))):
            p = o + V(x, 0, 1.3)
            h = hipof(sp, p)
            kk = abs(sin(7 * t + i))
            up_ = t > Lw(14, 11)
            hands = [h + V(-0.5, 1.9 + 0.3 * kk, 0.2), h + V(0.5, 1.9 + 0.3 * (1 - kk), 0.2)] if up_ else [h + V(-0.3, 0.6, 0.6), h + V(0.3, 0.6, 0.6)]
            P(m, t, sp, p, yaw=0.2, hands=hands, bob=0.12 * kk if up_ else 0.0,
              expression=face(t, "smile", [(Lw(14, 11), 90, "laugh" if i else "excited")]), id=sp.name)
            if not up_:
                sbox(m, h + V(0, 0.7, 0.65), (0.3, 0.05, 0.4), "#7a3b22", edge=0.01)
        return


def lift_scene(m, t, n):
    panel(m, PANEL, t, press=((1, 1), Lw(15, 6)))
    if n == "buttons":
        blob(m, PANEL + V(0.13 + 0.12, 0.02 - 0.0, 0.16 + 0.03 * sin(6 * t)), (0.16, 0.13, 0.12), 81, woman.body, edge=0.012)
        return
    hip = hipof(woman, WOMAN)
    k = ease(L(15), Lw(15, 6), t)
    hand = lerp(hip + V(0.4, 0.5, 0.2), PANEL + V(0.13, 0.02, 0.18), k)
    P(m, t, woman, WOMAN, yaw=0.55, turn=0.3, hands=[None, hand], expression=face(t, "content", [(Lw(15, 6), 90, "smile")]), id="woman")
    sbox(m, hip + V(-0.7, 0.3, 0.2), (0.25, 0.32, 0.12), "#7a3b22", edge=0.01)     # her bag


ZONE = {}
for z, names in {"dorm": "dorm awl face allreal sievey agar stare blanket callback smile back",
                 "shop": "shop reach dark",
                 "class": "school heavy trace tracef teacher eyes director fire saza bigbook forget fall ruko aha tukde",
                 "desk": "dice cell bigA",
                 "court": "soldier twelve six laugh sieve later adopt",
                 "lift": "lift buttons"}.items():
    for nm in names.split():
        ZONE[nm] = z


def animate(m, t):
    n = SHOT(t)
    {"dorm": dorm_scene, "shop": shop_scene, "class": class_scene, "desk": desk_scene, "court": court_scene,
     "lift": lift_scene}[ZONE[n]](m, t, n)


CUES = [
    (0.1, "click"), (0.6, "click"), (1.1, "click"), (Lw(0, 12), "click"), (Lw(1, 1), "chime"), (Lw(1, 8), "pass"),
    (Lw(1, 10), "rumble"), (Lw(2, 4), "thump"), (Lw(2, 6), "thump"), (Lw(3, 2), "pass"), (Lw(4, 6), "click"),
    (Lw(4, 12), "chime"), (L(5), "pass"), (Lw(5, 8), "crack"), (Lw(6, 3), "chime"), (Lw(7, 5), "thump"),
    (Lw(7, 9), "rumble"), (Lw(7, 15), "thump"), (Lw(8, 7), "click"), (Lw(8, 16), "pass"), (FL_END + 0.1, "click"),
    (L(9), "pass"), (Lw(9, 4), "click"), (Lw(10, 2), "thump"), (Lw(10, 10), "crack"), (Lw(10, 10) + 0.35, "thump"),
    (L(11), "chime"), (Lw(11, 4), "thump"), (Lw(12, 3), "click"), (Lw(12, 8), "chime"), (Lw(13, 4), "pass"),
    (Lw(13, 7), "click"), (L(14), "wind"), (Lw(14, 11), "chime"), (Lw(15, 6), "click"), (Lw(15, 12), "pass"),
    (Lw(15, 18), "chime"),
]

scene = Scene(length=END, fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES, signs=("1854",))

"""Sachchi Kahaani #18: Hawa Wali Machhli (frozen food). Built on the NoCodeHack animation engine."""

import json
from math import pi, sin, cos
from pathlib import Path

import numpy as np

from engine.animation import gesture, turn, walk
from engine.camera import Shot
from engine.characters import pose
from engine.characters.presets import CharacterSpec
from engine.core import V, ease, lerp, rot, roll, tilt, up, sat
from engine.effects import slab, chunks
from engine.environments import bank, house, lantern, pine, terrain
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words_full.json").read_text(encoding="utf-8"))
LINES = json.loads((HERE / "lines.json").read_text())
END = LINES[-1][1] + 1.05


def Lw(line, k):
    return [w for w in WORDS if w["line"] == line][k]["s"]


def L(i):
    return LINES[i][0]


LAKE = V(0, 0, 0)
CITY = V(60, 0, 0)
SHED = V(60, 0, 40)
LAB = V(-60, 0, 0)
HOLE = LAKE + V(0, 0, 1.0)

from engine.characters.bean import BeanSpec as B
hero = B("Hero", "#1f8f8a", hat="trapper", hatcol="#8a4a24", hatband="#f5e3c4", scarf="#e5262f", belt="#5a3418", collar="")
saathi = B("Saathi", "#7d3fb5", hat="flat", hatcol="#5b5148", mustache="walrus", beardcol="#5a3a28", braces="#f0b429")
local1 = B("Local1", "#ee8a1f", hat="trapper", hatcol="#6b4a34", hatband="#fff3dc", collar="", belt="#4a2c17")
local2 = B("Local2", "#3b74c4", hair="braid", haircol="#1f1716", collar="#fff3dc", sash="#f6c337", buttons="", earrings=True)
rival = B("Rival", "#2a2f4c", hat="top", hatcol="#221d2b", hatband="#b3222f", mustache="handlebar", beardcol="#4a3a36", chain=True, fat=1.22)
buyer = B("Buyer", "#2e8b57", hat="bowler", hatcol="#2b2630", hatband="#c9a227", glasses=True, tie="#d8342c", fat=1.12)
lady = B("Lady", "#e23a6a", hair="topknot", earrings=True)
crowd = [B("C1", "#ffffff", hat="chef", hatcol="#ffffff", apron="#ee7d1a", buttons=""), B("C2", "#2fa35a", hair="curly", haircol="#7a4a35", bowtie="#e5262f"),
         B("C3", "#f2c21c", hat="flat", hatcol="#8a4a24", stubble=True), B("C4", "#d8342c", hat="peaked", hatcol="#2b4aa6", tag=True),
         B("C5", "#35a7d8", hair="long", haircol="#c98a2b"), B("C6", "#f4f6f8", hair="balding", haircol="#a9a3a3", mustache="walrus", beardcol="#b9b3b0", apron="#3b74c4")]
CAST = (hero, saathi, local1, local2, rival, buyer, lady, *crowd)

# ---------------------------------------------------------------- props

def fish(m, o, yaw=0.0, s=1.0, frost=0.0, melt=0.0, pitch=0.0):
    R = rot(yaw) @ roll(pitch)
    flat = 1 - 0.75 * melt
    m.ball(o + up * 0.13 * s * flat, (0.44 * s, 0.15 * s * flat, 0.12 * s * (1 + 0.7 * melt)), 11, R=R, n=18, m=12)
    m.ball(o + up * 0.09 * s * flat, (0.36 * s, 0.07 * s * flat, 0.1 * s * (1 + 0.7 * melt)), 31, R=R, n=14, m=8)
    for d in (-1, 1):
        m.box(o + R @ V(-0.52 * s, (0.13 + 0.07 * d) * s * flat, 0), (0.2 * s, 0.08 * s, 0.025 * s), 11,
              R=R @ roll(0.55 * d))
    m.box(o + R @ V(0.02 * s, 0.27 * s * flat, 0), (0.22 * s, 0.07 * s, 0.02 * s), 11, R=R)
    for d in (-1, 1):
        m.ball(o + R @ V(0.3 * s, 0.17 * s * flat, 0.085 * d * s), (0.035 * s,) * 3, 35)
    if frost > 0:
        rng = np.random.default_rng(5)
        n = int(26 * sat(frost))
        for i in range(n):
            a, b, c = rng.uniform(-1, 1, 3)
            m.ball(o + R @ V(0.38 * a * s, (0.13 + 0.14 * abs(b)) * s * flat, 0.11 * c * s),
                   (0.028 * s,) * 3, 42)
    if melt > 0:
        r = 0.35 + 0.75 * melt
        m.ball(o + up * 0.012, (0.62 * s * r, 0.012, 0.42 * s * r), 49, n=24, m=8)


def ice_hole(m, o, r=0.8):
    m.ball(o + up * 0.016, (r + 0.14, 0.014, r * 0.85 + 0.12), 42, n=28, m=8)
    m.ball(o + up * 0.024, (r, 0.012, r * 0.85), 49, n=28, m=8)


def lake_world(m):
    m.box(LAKE + V(0, 0.0, -2), V(34, 0.03, 26), 40)
    rng = np.random.default_rng(3)
    for i in range(46):
        x, z = rng.uniform(-22, 22), rng.uniform(-24, -9)
        pine(m, LAKE + V(x, 0, z), rng.uniform(4, 11), i)
    for i, (x, z, h) in enumerate([(-7, -6, 5), (6, -6.5, 6), (9, -3, 5), (-9, -2, 6)]):
        pine(m, LAKE + V(x, 0, z), h, i)
        bank(m, LAKE + V(x, 0.05, z), (1.6, 0.6, 1.3))
    # a little row of drying racks for the locals
    for x in (-4.6, -2.0):
        m.rod(LAKE + V(x, 0, -3.6), LAKE + V(x, 1.4, -3.6), 0.05, 44)
    m.rod(LAKE + V(-4.6, 1.35, -3.6), LAKE + V(-2.0, 1.35, -3.6), 0.04, 44)
    lantern(m, LAKE + V(3.2, 0, -1.5))
    ice_hole(m, HOLE)


def city_world(m):
    house(m, CITY + V(-9, 0, -7), w=7, h=6, c=0.5)
    house(m, CITY + V(9.5, 0, -7.5), w=7, h=6.5, c=0.2)
    house(m, CITY + V(-10, 0, 9), w=7, h=6, c=0.8)
    # the cold storage: masonry hall with a red sign
    m.box(CITY + V(0, 3.3, -9), V(9, 6.6, 6), 38)
    m.box(CITY + V(0, 6.9, -9), V(9.4, 0.6, 6.4), 44)
    m.box(CITY + V(0, 5.3, -5.9), V(6.4, 1.3, 0.25), 50)
    m.box(CITY + V(0, 1.6, -5.95), V(2.4, 3.2, 0.2), 35)
    for x in (-3.0, 3.0):
        m.box(CITY + V(x, 2.6, -5.95), V(1.4, 1.3, 0.2), 46)
    # machines beside it
    for i, x in enumerate((2.2, 3.4)):
        m.shape(CITY + V(x, 0, -5.2), [0.55, 0.55, 0.45, 0.2], [0, 2.2, 2.5, 2.7], 48, n=28)
        m.rod(CITY + V(x, 2.4, -5.2), CITY + V(x, 2.4, -7.5), 0.09, 48)
    m.rod(CITY + V(2.2, 1.2, -5.2), CITY + V(3.4, 1.2, -5.2), 0.07, 48)
    # market counter with fish
    m.box(CITY + V(-9, 0.55, -2.6), V(4.2, 1.1, 1.0), 44)
    m.box(CITY + V(-9, 1.12, -2.6), V(4.4, 0.06, 1.15), 31)
    # shelves of frozen packs (for the payoff)
    S = CITY + V(14, 0, 4)
    for y in (0.5, 1.3, 2.1, 2.9):
        m.box(S + V(0, y, 0), V(4.6, 0.08, 1.0), 44)
        for j in range(7):
            k = (36, 12, 11, 36, 30, 12, 11)[j]
            m.box(S + V(-1.95 + j * 0.65, y + 0.3, 0.05), V(0.5, 0.5, 0.36), k, j % 2)
    for x in (-2.35, 2.35):
        m.box(S + V(x, 1.7, 0), V(0.12, 3.4, 1.0), 44)
    m.box(S + V(0, 4.0, 0.2), V(0.2, 1.1, 3.6), 37, R=rot(pi / 2))
    # the buyer's office sign
    m.box(CITY + V(-9, 4.9, 12.25), V(3.6, 1.3, 0.22), 51)
    lantern(m, CITY + V(-4, 0, -2))
    lantern(m, CITY + V(4.5, 0, -2))


def shed_world(m):
    m.box(SHED + V(0, 2.2, -3.2), V(9, 4.4, 0.3), 44)
    m.box(SHED + V(0, 0.45, -1.4), V(3.0, 0.9, 1.2), 44)
    m.box(SHED + V(-3.5, 2.2, -1.5), V(0.3, 4.4, 3.4), 44)
    lantern(m, SHED + V(-2.6, 0, -2.2))


def lab_world(m):
    m.box(LAB + V(0, 4, -3), V(16, 9, 0.3), 13)
    m.box(LAB + V(0, 0.01, 0), V(16, 0.02, 10), 13)


def world(m):
    a = np.linspace(-110, 110, 89)
    terrain(m, a, a, lambda x, z: 0 * x)
    lake_world(m)
    city_world(m)
    shed_world(m)
    lab_world(m)


# ---------------------------------------------------------------- cameras

def cam(name, t0, t1, loc, eye, aim, fov, light="dawn", punch=None, creep=0.16, sd=0.16, drift=(0, 0, 0)):
    e, a, dr = loc + V(*eye), loc + V(*aim), V(*drift)
    path = lambda u: e + (a - e) * (creep * u) + dr * u
    keys = [(t0 - 0.45, e - (a - e) * 0.10, a, fov * 1.12),
            (t0 + 0.24, path(0.05), a + dr * 0.02, fov)]
    if punch is not None and t0 + 0.4 < punch < t1 - 0.2:
        u = (punch - t0) / (t1 - t0)
        keys.append((punch - 0.06, path(u), a + dr * u * 0.5, fov * (1 - 0.06 * u)))
        keys.append((punch + 0.22, path(u + 0.05), a + dr * u * 0.5, fov * 0.86))
        keys.append((t1 + 0.45, path(1.1), a + dr * 0.5, fov * 0.8))
    else:
        keys.append((t1 + 0.45, path(1.1), a + dr * 0.5, fov * 0.9))
    keys = [(t, tuple(map(float, p)), tuple(map(float, q)), float(f)) for t, p, q, f in keys]
    return Shot(name, t0, keys, light=light, shadow=((float(loc[0]), 0, float(loc[2])), 16), sd=sd)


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


HERO_O = LAKE + V(1.05, 0, 1.35)
FISH_SPOT = HOLE + V(-0.55, 0.03, 0.75)
END_FISH = LAKE + V(-2.4, 0.03, 1.6)
RIVAL_O = CITY + V(0.0, 0, -3.6)
CRATE = CITY + V(0.0, 0, -2.0)
SHELF = CITY + V(14, 0, 4)
HOLE_FRAME = F(HOLE + V(0.62, 0, 0.1), 1.55, 6.6, -34, 1.2, 42)


def build_shots():
    S = []
    def add(name, t0, fr, light="dawn", punch=None):
        S.append((name, t0, fr, light, punch))
    noon = "noon"
    add("hole", 0.0, HOLE_FRAME, punch=Lw(0, 7))
    add("lift", 1.6, F(HERO_O + V(-0.45, 0, 0), 1.95, 6.6, -34, 0.6, 42), punch=Lw(0, 11))
    add("walk", 3.3, F(LAKE + V(0.7, 0, 0.0), 1.6, 9.6, -10, 1.6, 46), punch=Lw(0, 16))
    add("bola", L(1), F(HERO_O + V(0.35, 0, 0.6), 2.35, 6.2, 12, 0.2, 38), punch=Lw(1, 3))
    add("locals", 6.6, F(LAKE + V(-3.4, 0, -2.2), 1.75, 9.2, -8, 0.9, 42), punch=Lw(1, 11))
    add("market", L(2), F(CITY + V(-9, 0, -2.6), 1.9, 8.2, 12, 1.6, 54), noon, Lw(2, 1))
    add("mush", 10.9, F(CITY + V(-9.5, 1.15, -2.6), 0.3, 3.6, -8, 1.3, 40), noon, Lw(2, 11))
    add("nobuy", 12.85, F(CITY + V(-8.2, 0, -0.5), 2.6, 4.0, 32, 0.3, 40), noon, Lw(2, 16))
    add("saathi", L(3), F(LAKE + V(1.9, 0, 1.2), 2.0, 9.0, 8, 0.8, 42), punch=Lw(3, 1))
    add("saathi2", 16.2, F(LAKE + V(2.6, 0, 1.0), 2.8, 3.8, -40, 0.1, 38), punch=Lw(3, 7))
    add("storage", L(4), F(RIVAL_O + V(0, 0, -1.0), 3.4, 10.5, 10, 1.4, 50), noon, Lw(4, 3))
    add("machines", 20.0, F(RIVAL_O + V(0.4, 0, 0), 2.1, 7.6, -22, 0.7, 44), noon, Lw(4, 12))
    add("crowd", 22.3, F(RIVAL_O, 2.4, 9.5, -8, 2.6, 46), noon, Lw(4, 16))
    add("hero_det", L(5), F(HERO_O, 2.5, 5.8, -60, 0.2, 38), punch=Lw(5, 2))
    add("minus40", 25.5, F(FISH_SPOT, 0.5, 3.6, -42, 1.2, 40), punch=Lw(5, 6))
    add("freeze", 27.0, F(FISH_SPOT, 0.3, 2.9, -12, 0.7, 34), punch=Lw(5, 10))
    add("build", L(6), F(SHED + V(0.5, 0, -1.0), 2.0, 9.6, -28, 1.4, 46), "dawn", Lw(6, 3))
    add("blow", 29.9, F(SHED + V(0.6, 0, -1.3), 1.3, 4.6, 0, 1.0, 46), "dawn", Lw(6, 10))
    add("sink", L(7), F(SHED + V(0.6, 0, -0.2), 2.6, 4.6, 6, 0.5, 38), "night", Lw(7, 2))
    add("pagal", 33.0, F(CITY + V(-0.6, 0, 0.2), 1.9, 10.2, -10, 0.8, 46), noon, Lw(7, 6))
    add("open", L(8), F(CRATE + V(0, 0, -0.6), 1.9, 6.0, 14, 1.4, 44), noon, Lw(8, 5))
    add("melt", 36.4, F(CRATE + V(0, 0.92, 0), 0.2, 2.6, 0, 1.4, 34), noon, Lw(8, 9))
    add("shock", 37.8, F(RIVAL_O, 2.9, 3.6, 10, 0.2, 40), noon, Lw(8, 10))
    add("ruko", L(9), F(LAB, 1.1, 6.6, 0, 1.9, 54), noon, Lw(9, 1))
    add("kyun", 40.3, F(LAB, 1.1, 5.4, 0, 1.2, 52), noon, Lw(9, 7))
    add("slow", L(10), F(LAB + V(-2.2, 0, 0), 1.6, 7.6, 0, 0.5, 52), noon, Lw(10, 6))
    add("tear", 45.4, F(LAB + V(-2.2, 0, 0), 1.6, 6.8, 0, 0.4, 50), noon, Lw(10, 12))
    add("bottle", 47.0, F(LAB + V(3.2, 0, 0.4), 1.1, 4.6, 0, 0.5, 46), noon, Lw(10, 20))
    add("fast", L(11), F(LAB + V(2.2, 0, 0), 1.6, 7.6, 0, 0.5, 52), noon, Lw(11, 6))
    add("same", 51.5, F(HERO_O, 2.5, 4.0, -22, 0.2, 38), punch=Lw(11, 8))
    add("sold", L(12), F(CITY + V(-9.2, 0, 14.0), 3.2, 8.0, 10, 1.2, 50), noon, Lw(12, 6))
    add("money", 55.8, F(CITY + V(-9.0, 0, 12.3), 3.6, 10.8, 8, -0.4, 52), noon, Lw(12, 7))
    add("shelves", L(13), F(SHELF, 1.8, 7.5, 16, 0.6, 44), noon, Lw(13, 1))
    add("crore", 60.1, F(SHELF, 3.0, 11.0, 4, -0.4, 46), noon, Lw(13, 5))
    add("end", L(14), F(LAKE + V(-0.8, 0, 0.6), 1.6, 11.5, -10, 1.6, 48), punch=None)
    shots = []
    he, ha, hf = HOLE_FRAME
    h0 = (he - (ha - he) * 0.10, ha, hf * 1.12)
    h1 = (he + (ha - he) * 0.16 * 0.05, ha, hf)
    for i, (name, t0, fr, light, punch) in enumerate(S):
        t1 = S[i + 1][1] if i + 1 < len(S) else END
        extra = None
        if name == "end":
            extra = [(END - 1.6, *F(LAKE + V(-0.8, 0, 0.6), 1.6, 10.5, -10, 1.6, 48)),
                     (END - 0.45, *h0), (END + 0.24, *h1)]
        shots.append(cam2(name, t0, t1, fr, light, punch, extra=extra))
    return shots


SHOTS = build_shots()
ZONE = {s.name: z for z, names in {
    "lake": "hole lift walk bola locals saathi saathi2 hero_det minus40 freeze same end",
    "city": "market mush nobuy storage machines crowd pagal open melt shock sold money shelves crore",
    "shed": "build blow sink",
    "lab": "ruko kyun slow tear bottle fast",
}.items() for s in SHOTS for n in names.split() if s.name == n}


# ---------------------------------------------------------------- acting

def face(t, base, beats=()):
    for a, b, f in beats:
        if a <= t < b:
            return f
    for a, b, f in beats:  # blink just before a new face
        if a - 0.09 <= t < a:
            return "blink"
    return base


def hero_lake(m, t):
    o = HERO_O
    yaw = -pi / 2 - 0.25
    if t < L(1):
        tt = t
        rise = ease(1.0, 1.9, tt)
        lay = ease(2.3, 3.2, tt)
        f_hand = lerp(HOLE + up * (-0.2 + 1.9 * rise), FISH_SPOT, lay)
        if tt < 3.3:
            head, H = pose(m, t, hero, o, yaw=yaw, lean=0.42 * (1 - rise) + 0.35 * lay, nod=0.25 * (1 - rise),
                           hands=[f_hand + V(0.1, 0.12, -0.32), f_hand + V(0.1, 0.12, 0.32)],
                           expression=face(tt, "smile", [(1.95, 3.25, "determined")]), id="hero")
        else:
            head, H = walk(m, tt - 3.3, hero, o + V(0.1, 0, 0), yaw=pi + 0.30, stride=0.8, cadence=2.3,
                           expression="smile", id="hero")
        fish(m, f_hand if tt < 3.2 else FISH_SPOT, yaw=0.4, s=1.5, frost=ease(3.2, 4.8, tt))
        if 0.9 < tt < 1.9:
            m.air.powder(HOLE + up * 0.1, (tt - 0.9), 0.6)
        return head, H
    if t >= L(14):  # callback: back at the hole, about to pull the next fish
        fish(m, END_FISH, yaw=0.9, s=1.5, frost=1)
        if t > L(14) + 0.3:
            wind(m, t, END_FISH + up * 0.4)
        k = ease(L(14), END - 0.4, t)
        head, H = pose(m, t, hero, o, yaw=lerp(yaw + 0.6, yaw, k), lean=0.42 * k, nod=0.25 * k + 0.05 * sin(4 * t),
                       hands=[HOLE + V(0.1, 0.0 + 0.6 * (1 - k), -0.32), HOLE + V(0.1, 0.0 + 0.6 * (1 - k), 0.32)],
                       expression="smile", id="hero")
        return head, H
    if t < L(2):  # Bola: talking to camera, one hand pointing at the locals
        w = next((w for w in WORDS if w["s"] <= t < w["e"]), None)
        talk = 0 if w is None or w["line"] != 1 else (1, 2, 3, 2)[int((t - w["s"]) * 9) % 4]
        p = o + V(0.4, 0, 0.6)
        up_ = ease(5.25, 5.65, t) * (1 - ease(6.2, 6.6, t))
        beat = 0.06 * abs(sin(7 * t))
        head, H = pose(m, t, hero, p, yaw=0.3, turn=turn(t, 5.0, 5.6, 0, -0.25), nod=0.05 * sin(9 * t), lean=0.04 * sin(3 * t),
                       hands=[lerp(p + V(-0.75, 1.35, 0.15), p + V(-1.05, 2.15 + beat, 0.35), up_), p + V(0.72, 1.25 + beat, 0.3)],
                       talk=talk, expression=face(t, "excited", [(5.3, 6.2, "sly")]), id="hero")
        fish(m, FISH_SPOT, yaw=0.4, s=1.5, frost=1)
        return head, H
    if t < L(5):  # doubter scene: hero listens, then determined
        head, H = pose(m, t, hero, o + V(0.2, 0, 0.2), yaw=0.5, turn=turn(t, 14.6, 15.2, 0, 0.35),
                       nod=0.04 * sin(5 * t),
                       expression=face(t, "smile", [(16.9, 18.2, "determined")]), id="hero")
        fish(m, FISH_SPOT, yaw=0.4, s=1.5, frost=1)
        return head, H
    if t < L(6):  # minus 40: lays a new fish, it frosts in a moment
        lay = ease(L(5) + 0.3, 25.9, t)
        hand = lerp(HOLE + up * 1.7, FISH_SPOT, lay)
        head, H = pose(m, t, hero, o, yaw=yaw, lean=0.4 * lay, nod=0.2 * lay,
                       hands=[hand + V(0.1, .12, -.32), hand + V(0.1, .12, .32)] if t < 26.1 else None,
                       expression=face(t, "determined", [(27.1, 28.4, "smile")]), id="hero")
        fish(m, hand, yaw=0.4, s=1.5, frost=ease(26.0, 27.5, t))
        if t > 25.7:
            wind(m, t, FISH_SPOT + up * 0.45)
        if 27.0 < t < 27.8:
            m.uniforms["glint"] = 0.8 * gesture(t, 27.0, 27.8)
        return head, H
    if L(11) + 1.9 <= t < L(12):  # 'same': hero holds a perfect fish
        hand = o + V(0.0, 1.9, 0.6)
        head, H = pose(m, t, hero, o, yaw=-0.3, hands=[hand + V(-.38, 0, 0), hand + V(.38, 0, 0)],
                       nod=0.05 * sin(6 * t), expression="smile", id="hero")
        fish(m, hand + V(0, -0.12, 0), yaw=0.2, s=1.5, frost=1)
        return head, H
    return None, None


def wind(m, t, o):
    a = np.arange(60) / 60
    u = (a + t * 1.3) % 1
    pts = o + np.stack((2.2 - 4.4 * u, 0.15 * np.sin(17 * a + t * 3), 0.6 * np.cos(11 * a)), 1)
    m.air.emit(pts, 0.03 + 0.03 * a, 0.75 * np.sin(pi * u), 0, a)


def lake_people(m, t):
    if L(1) <= t < L(5) or t >= L(14) or t < L(1):
        for i, (spec, x) in enumerate(((local1, -4.2), (local2, -2.6))):
            o = LAKE + V(x, 0, -2.6)
            waving = gesture(t, 6.7, 8.3)
            pose(m, t, spec, o, yaw=0.25 * (i - 0.5), turn=0.15 * sin(t + i),
                 hands=[None, o + V(0.6, 2.7 + 0.15 * sin(14 * t), 0.3)] if waving > 0.3 else None,
                 expression="smile", id=spec.name)
        for j in range(4):
            fish(m, LAKE + V(-5.0 + j * 1.0, 0.03, -1.5), yaw=0.1 * j, s=1.1, frost=1)
    if L(3) <= t < L(5):  # the doubter laughs
        o = LAKE + V(2.6, 0, 1.0)
        laugh = gesture(t, L(3), L(3) + 1.6)
        pose(m, t, saathi, o, yaw=-0.9, nod=0.18 * sin(16 * t) * laugh, lean=-0.12 * laugh,
             hands=[None, o + V(-0.9, 2.0, 0.4)] if t > 15.4 else None,
             expression=face(t, "smile", [(14.6, 15.4, "squint")]), id="saathi")


def city_people(m, t):
    n = SHOT(t)
    if n in ("market", "mush", "nobuy"):
        for j in range(3):
            fish(m, CITY + V(-10.3 + j * 1.25, 1.15, -2.6), yaw=0.2, s=1.0, melt=0.25 + 0.75 * ease(11.4, 12.4, t))
        o = CITY + V(-7.4, 0, -0.6)
        back = ease(12.6, 13.2, t)
        pose(m, t, lady, o, yaw=pi + 0.2 + 2.6 * back, lean=-0.1 * back,
             expression=face(t, "neutral", [(11.5, 13.0, "squint"), (13.0, 14.6, "sad")]), id="lady")
        pose(m, t, crowd[5], CITY + V(-10.6, 0, -3.5), yaw=0.3, turn=0.2 * sin(t),
             expression=face(t, "smile", [(11.8, 14.6, "sad")]), id="seller")
    if n in ("storage", "machines", "crowd", "open", "melt", "shock", "pagal"):
        o = CITY + V(0.0, 0, -3.6)
        proud = n in ("storage", "machines", "crowd")
        shocked = n in ("melt", "shock")
        lift = ease(L(8) + 0.6, L(8) + 1.6, t)
        crate = CITY + V(0.0, 0, -2.0)
        if n in ("open", "melt", "shock"):
            m.box(crate + up * 0.45, V(1.6, 0.9, 0.9), 44)
            m.box(crate + V(0, 0.95 + 0.6 * lift, -0.3 * lift), V(1.66, 0.08, 0.96), 44, R=tilt(-1.1 * lift))
            for j in range(2):
                fish(m, crate + V(-0.42 + 0.84 * j, 0.92, 0), yaw=0.3, s=0.9,
                     melt=ease(36.5, 37.9, t), frost=1 - ease(36.4, 37.2, t))
        hands = None
        if proud:
            hands = [None, o + V(0.8, 2.6 + 0.1 * sin(5 * t), 0.4)]
        if n == "open":
            hands = [crate + V(-0.6, 1.0 + 0.6 * lift, 0.1), crate + V(0.6, 1.0 + 0.6 * lift, 0.1)]
        pose(m, t, rival, o, yaw=0.0, turn=0.15 * sin(1.3 * t), lean=0.2 if n == "open" else -0.05,
             hands=hands, nod=-0.1 * shocked,
             expression="surprised" if shocked else ("smile" if proud else "neutral"), id="rival")
        if n in ("storage", "crowd"):
            for i, c in enumerate(crowd[:5]):
                x, z = [(-1.6, -1.9), (1.6, -1.9), (-0.9, -0.8), (0.9, -0.8), (-2.4, -2.9)][i]
                p = CITY + V(x, 0, z)
                a = np.arctan2(-x, -3.6 - z)
                cheer = n == "crowd"
                pose(m, t, c, p, yaw=a, nod=0.08 * sin(10 * t + i) * cheer,
                     hands=[p + V(-0.5, 2.9 + 0.12 * sin(12 * t + i), 0), p + V(0.5, 2.9 + 0.12 * sin(12 * t + i + 1), 0)]
                     if cheer else None,
                     expression="surprised" if shocked else "smile", id=c.name)
        if n == "storage":
            m.air.smoke(CITY + V(2.8, 2.8, -5.2), t, r=0.7)
        if n == "machines":
            m.air.smoke(CITY + V(2.2, 2.7, -5.2), t, r=0.6)
            m.air.smoke(CITY + V(3.4, 2.7, -5.2), t + 0.4, r=0.6)
    if n == "pagal":
        o = CITY + V(-1.4, 0, 0.8)
        laugh = 1
        pose(m, t, saathi, o, yaw=0.4, nod=0.2 * sin(16 * t), lean=-0.15,
             hands=[None, o + V(0.9, 2.1, 0.6)], expression="squint", id="saathi")
        for i, c in enumerate(crowd[:3]):
            p = CITY + V(-0.2 + 1.2 * i, 0, -0.4 - 0.5 * i)
            pose(m, t, c, p, yaw=-0.3, nod=0.15 * sin(14 * t + i), lean=-0.12, expression="smile", id=c.name)
    if n in ("sold", "money"):
        o1, o2 = CITY + V(-10.0, 0, 14.4), CITY + V(-8.4, 0, 14.4)
        shake = CITY + V(-9.2, 1.75 + 0.06 * sin(18 * t), 14.7)
        pose(m, t, hero, o1, yaw=pi / 2 - 0.4 + pi * 0, hands=[None, shake], turn=-0.3,
             expression="smile", id="hero")
        pose(m, t, buyer, o2, yaw=-pi / 2 + 0.4, hands=[shake, None], turn=0.3, expression="smile", id="buyer")
        if n == "money":
            m.air.powder(CITY + V(-9.0, 6.0, 12.6), (t - L(12) - 2.4) / 1.4, 1.1)
    if n in ("shelves", "crore"):
        S = CITY + V(14, 0, 4)
        walk(m, t - L(13), lady, S + V(-3.2, 0, 2.0), yaw=pi / 2, stride=0.6, cadence=1.8, expression="smile", id="lady")
        pose(m, t, crowd[4], S + V(1.3, 0, 1.2), yaw=pi, hands=[None, S + V(1.1, 1.9, 0.6)],
             expression="smile", id="shopper")


def shed_people(m, t):
    n = SHOT(t)
    o = SHED + V(1.5, 0, -0.4)
    if n == "build":
        hit = abs(sin(9 * t))
        box = SHED + V(0, 1.4, -1.4)
        m.box(box, V(1.2 * ease(L(6), 29.2, t) + 0.05, 0.8, 0.8), 44)
        hammer = box + V(0.7, 0.35 + 0.35 * hit, 0.2)
        pose(m, t, hero, o, yaw=-1.2, lean=0.15, hands=[box + V(0.2, 0.3, 0.3), hammer],
             expression="determined", id="hero")
        m.rod(hammer, hammer + V(0.0, 0.45, 0), 0.03, 44)
        m.box(hammer + V(0, 0.45, 0), V(0.25, 0.1, 0.1), 48)
        if hit > 0.95:
            m.air.powder(box + V(0.5, 0.4, 0.2), (t * 9 % pi) / pi, 0.25)
    if n == "blow":
        box = SHED + V(-0.4, 1.4, -1.4)
        m.box(box, V(1.25, 0.8, 0.8), 44)
        for k in range(3):
            a = 14 * t + k * 2.1
            m.box(box + V(0.66, 0, 0), V(0.04, 0.7, 0.1), 48, R=roll(a))
        a = np.arange(70) / 70
        u = (a + t * 0.9) % 1
        pts = box + V(0.7, 0, 0) + np.stack((2.0 * u, 0.15 * np.sin(13 * a) - 0.3 * u, 0.4 * np.cos(9 * a)), 1)
        m.air.emit(pts, 0.05 + 0.15 * u, 0.5 * (1 - u), 2, a)
        for j in range(3):
            fish(m, SHED + V(1.0 + 0.95 * j, 0.92, -1.25), yaw=0.0, s=0.9, frost=ease(30.1 + 0.3 * j, 31.0 + 0.3 * j, t))
        pose(m, t, hero, SHED + V(-1.6, 0, -0.3), yaw=0.8, turn=-0.4, expression="smile", id="hero")
    if n == "sink":
        box = SHED + V(0, 1.4, -1.4)
        m.box(box, V(1.25, 0.8, 0.8), 44)
        pose(m, t, hero, SHED + V(0.6, 0, -0.2), yaw=0.1, lean=0.22, nod=0.3,
             expression=face(t, "sad", ()), id="hero")
        m.air.snow(m.eye, t, count=300, span=10)


def lab_scene(m, t):
    n = SHOT(t)
    if n in ("ruko", "kyun"):
        k = ease(L(9), L(9) + 0.6, t)
        fish(m, LAB + V(-0.75, 1.0, 0), yaw=0.0, s=1.2, melt=1.0)
        fish(m, LAB + V(0.75, 1.0, 0), yaw=0.0, s=1.2, frost=1.0)
        m.box(LAB + V(0, 0.5, 0), V(3.0, 1.0, 1.0), 44)
        m.box(LAB + V(0, 1.0, 0), V(3.1, 0.04, 1.05), 31)
    if n in ("slow", "tear", "bottle"):
        c = LAB + V(-2.2, 1.6, 0)
        tear = ease(L(10) + 3.8, L(10) + 4.4, t)
        grow = ease(Lw(10, 3), Lw(10, 7), t)
        if tear < 0.02:
            m.box(c, V(2.6, 1.6, 0.35), 47)
            m.box(c + V(0, 0, -0.01), V(2.72, 1.72, 0.3), 41)
        else:
            for i in range(14):
                r = np.random.default_rng(i).uniform(-1, 1, 3)
                p = c + V(1.0 * r[0], 0.6 * r[1], 0) + V(r[0], r[1], 0.6 * r[2]) * 1.4 * tear
                slab(m, (i * 7) % len(chunks()), p, V(0.55, 0.45, 0.3), rot(r[2] * 3 * tear) @ roll(r[1] * 2 * tear))
        rng = np.random.default_rng(11)
        for i in range(9):
            x, y, a = rng.uniform(-1.0, 1.0), rng.uniform(-0.6, 0.6), rng.uniform(0, pi)
            L_ = 0.15 + 0.75 * grow
            R = roll(a)
            p = c + V(x, y, 0.2) + V(x, y, 0) * 1.4 * tear
            m.box(p, V(L_, 0.09, 0.09), 42, R=R)
        if n == "bottle":
            b = LAB + V(3.2, 0, 0.4)
            m.box(b + V(0, 0.4, 0), V(1.8, 0.8, 1.2), 13)
            burst = ease(Lw(10, 20) - 0.05, Lw(10, 20) + 0.15, t)
            if burst < 0.05:
                m.shape(b + V(0, 0.8, 0), [0.22, 0.22, 0.22, 0.09, 0.09], [0, 0.6, 0.75, 0.95, 1.1], 49, n=24)
            else:
                for i in range(30):
                    r = np.random.default_rng(40 + i).uniform(-1, 1, 3)
                    age = sat((t - Lw(10, 20)) / 0.8)
                    p = b + V(0, 1.2, 0) + V(r[0], 0.6 + abs(r[1]), r[2]) * 1.5 * age
                    slab(m, (i * 5) % len(chunks()), p, V(0.14, 0.14, 0.05), rot(5 * age * r[0]))
                m.air.powder(b + V(0, 1.2, 0), sat((t - Lw(10, 20)) / 0.9), 0.9)
    if n == "fast":
        c = LAB + V(2.2, 1.6, 0)
        m.box(c, V(2.6, 1.6, 0.35), 47)
        m.box(c + V(0, 0, -0.01), V(2.72, 1.72, 0.3), 41)
        rng = np.random.default_rng(21)
        k = ease(L(11), L(11) + 0.8, t)
        for i in range(int(80 * k)):
            x, y = rng.uniform(-1.2, 1.2), rng.uniform(-0.72, 0.72)
            m.ball(c + V(x, y, 0.19), (0.03,) * 3, 42)
        m.uniforms["glint"] = 0.6 * k


SHOT_AT = {}


def SHOT(t):
    best = SHOTS[0].name
    for s in SHOTS:
        if s.start <= t + 1e-6:
            best = s.name
    return best


def animate(m, t):
    n = SHOT(t)
    z = ZONE.get(n, "lake")
    head = H = None
    if z == "lake":
        lake_people(m, t)
        head, H = hero_lake(m, t)
        if n in ("hole", "lift", "walk", "end", "minus40", "freeze"):
            m.air.snow(m.eye, t, count=380)
        if head is not None:
            m.air.breath(head, H, t)
    elif z == "city":
        city_people(m, t)
    elif z == "shed":
        shed_people(m, t)
    else:
        lab_scene(m, t)


CUES = [
    (0.2, "crack"), (Lw(0, 7), "pass"), (Lw(0, 14), "thump"), (3.6, "step"), (4.0, "step"), (4.4, "step"),
    (Lw(1, 11), "chime"), (Lw(2, 1), "pass"), (Lw(2, 9), "thump"), (Lw(2, 16), "click"),
    (Lw(3, 1), "chime"), (Lw(3, 7), "wind"), (Lw(4, 3), "rumble"), (Lw(4, 12), "click"), (Lw(4, 16), "chime"),
    (Lw(5, 3), "wind"), (Lw(5, 6), "wind"), (Lw(5, 10), "crack"), (Lw(6, 3), "thump"), (28.9, "thump"),
    (29.4, "thump"), (Lw(6, 10), "wind"), (Lw(7, 2), "rumble"), (Lw(7, 6), "click"), (Lw(8, 7), "click"),
    (Lw(8, 10), "thump"), (Lw(9, 0), "chime"), (Lw(9, 7), "pass"), (Lw(10, 6), "crack"), (Lw(10, 12), "crack"),
    (Lw(10, 20), "crack"), (Lw(11, 0), "chime"), (Lw(11, 8), "chime"), (Lw(12, 6), "thump"), (Lw(12, 7), "chime"),
    (Lw(13, 4), "chime"), (Lw(13, 5), "thump"), (Lw(14, 1), "pass"), (Lw(14, 9), "wind"),
]

scene = Scene(length=round(END, 2), fps=30, shots=SHOTS, world=world, animate=animate, cast=CAST, cues=CUES,
              signs=(__import__("os").environ.get("SIGN_TOTAL", "27 LAKH CRORE"), "COLD STORAGE", "SOLD  $22,000,000"))

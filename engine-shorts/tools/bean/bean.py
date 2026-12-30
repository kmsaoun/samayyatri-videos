"""Sachchi Kahaani bean cast for the animation engine.

Big white head, sly lidded eyes, egg body in one flat strong colour with the costume built on top,
thick dark-brown stick limbs. BeanSpec works anywhere the engine takes a CharacterSpec (pose, walk, cast).
Kinds: 80 head+face, 81 cloth, 82 hair/felt, 83 outline, 84 limb ink, 85 shiny. Colours travel in the uv slot.
"""

from dataclasses import dataclass
from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from PIL import ImageColor
from scipy.interpolate import PchipInterpolator

from ..core import V, align, lathe, lerp, normals, roll, rot, roundmesh, tilt, unit, up

INK = "#33221f"
MOODS = ("neutral smirk sly happy laugh excited content sad cry scared shock surprised worried confused "
         "angry furious tired thinking blink yawn").split()
ALIAS = dict(smile="smirk", squint="laugh", determined="sly")
R = 0.62  # head radius
LEG = 1.06


@dataclass(frozen=True)
class BeanSpec:
    name: str
    body: str = "#2f8f86"
    hair: str = "short"        # short sidepart bald balding topknot bun curly braid long spiky none
    haircol: str = "#6b4220"
    hat: str = "none"          # none peaked flat top turban bowler trapper chef
    hatcol: str = "#27408b"
    hatband: str = "#1b2234"
    collar: str = "#ffffff"    # "" = none
    buttons: str = "#ffffff"   # "" = none
    belt: str = ""
    tie: str = ""
    bowtie: str = ""
    braces: str = ""
    sash: str = ""
    apron: str = ""
    scarf: str = ""
    hivis: bool = False
    tag: bool = False
    star: bool = False
    chain: bool = False
    beard: str = ""            # full goatee
    mustache: str = ""         # walrus handlebar
    beardcol: str = "#3a2a24"
    glasses: bool = False
    bindi: bool = False
    earrings: bool = False
    stubble: bool = False
    fat: float = 1.0
    tall: float = 1.0
    skin: str = "#fdfdfb"
    expression: str = "smirk"
    # read by the engine's checks
    ratio: float = 1.0
    band: tuple = (0.9, 1.1)


@lru_cache(None)
def rgb(c):
    return np.array(ImageColor.getrgb(c)) / 255


# ------------------------------------------------------------------ mesh helpers

def put(m, p, k, col, edge=0.0, closed=True, n=None):
    if n is None:
        n = normals(p, closed)
    c = np.broadcast_to(rgb(col) if isinstance(col, str) else col, p.shape)
    m.add(p, k, 0, n=n, uv=c)
    if edge:
        m.add(p + edge * n, 83, 0, n=n, uv=c)


def blob(m, pos, size, k, col, B=np.eye(3), edge=0.0, n=20, r=14):
    size = np.broadcast_to(size, 3).astype(float)
    q = roundmesh(n, r)
    nn = unit(q / size) @ B.T
    put(m, (q * size) @ B.T + pos, k, col, edge, n=nn)


def soft(rad, y, k=5):
    """Round the corners of a lathe profile (Chaikin, end points kept)."""
    p = np.stack((np.asarray(rad, float), np.asarray(y, float)), 1)
    for _ in range(3):
        q = np.empty((2 * len(p) - 2, 2))
        q[0::2] = 0.78 * p[:-1] + 0.22 * p[1:]
        q[1::2] = 0.22 * p[:-1] + 0.78 * p[1:]
        p = np.concatenate((p[:1], q, p[-1:]))
    return p[:, 0], p[:, 1]


def ring(m, pos, rad, y, k, col, B=np.eye(3), edge=0.0, depth=1.0, n=65):
    q = lathe(*soft(rad, y), n)
    q[:, :, 2] *= depth
    put(m, q @ B.T + pos, k, col, edge)


def tube(m, pts, r, k, col, edge=0.0, n=11):
    pts = np.asarray(pts, float)
    d = unit(np.gradient(pts, axis=0))
    ref = V(0, 0, 1) if abs(d[:, 2]).max() < 0.95 else V(1, 0, 0)
    x = unit(np.cross(d, ref))
    z = np.cross(x, d)
    a = np.linspace(0, 2 * pi, n)[None, :, None]
    nn = x[:, None] * np.sin(a) + z[:, None] * np.cos(a)
    rr = np.broadcast_to(r, len(pts))[:, None, None]
    put(m, pts[:, None] + rr * nn, k, col, edge, n=nn)


# ------------------------------------------------------------------ body

@lru_cache(None)
def _egg():
    r = [0.001, 0.25, 0.42, 0.535, 0.592, 0.60, 0.575, 0.515, 0.43, 0.34, 0.25, 0.15, 0.001]
    y = [0.0, 0.004, 0.03, 0.095, 0.20, 0.31, 0.48, 0.68, 0.87, 1.03, 1.15, 1.22, 1.24]
    s = np.r_[0, np.cumsum(np.hypot(np.diff(r), np.diff(y)))]
    u = np.linspace(0, s[-1], 48)
    rr, yy = PchipInterpolator(s, r)(u), PchipInterpolator(s, y)(u)
    return rr, yy


@lru_cache(None)
def _surf():
    rr, yy = _egg()
    i = np.argmax(yy > 0.02)
    return PchipInterpolator(np.maximum.accumulate(yy[i:] + np.arange(len(yy) - i) * 1e-7), rr[i:])


class Torso:
    DEPTH = 0.84

    def __init__(self, m, hip, B, fat):
        self.m, self.hip, self.B, self.fat = m, hip, B, fat

    def at(self, a, y, lift=0.0):
        a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float))
        f = _surf()
        belly = 1 + (self.fat - 1) * np.exp(-(((y - 0.35) / 0.42) ** 2))
        r = f(y) * belly
        dr = (f(y + 0.01) - f(y - 0.01)) / 0.02 * belly
        n = unit(np.stack((np.sin(a), -dr, np.cos(a) / self.DEPTH), -1))
        p = np.stack((r * np.sin(a), y, r * np.cos(a) * self.DEPTH), -1) + lift * n
        return p @ self.B.T + self.hip, n @ self.B.T

    def quad(self, c, col, lift=0.02, k=81, nu=9, nv=9, line=0.0):
        """c = 4 corners (angle, y): bottom-left, bottom-right, top-left, top-right."""
        c = np.asarray(c, float)
        if line:
            mid = c.mean(0)
            d = c - mid
            w = line / np.maximum(np.abs(d).max(0), 1e-3)
            self.quad(mid + d * (1 + w * V(1.7, 1.0)[:2]), INK, lift - 0.008, 84, nu, nv)
        u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv))
        g = ((1 - v)[..., None] * ((1 - u)[..., None] * c[0] + u[..., None] * c[1])
             + v[..., None] * ((1 - u)[..., None] * c[2] + u[..., None] * c[3]))
        p, n = self.at(g[..., 0], g[..., 1], lift)
        put(self.m, p, k, col, n=n)

    def band(self, y0, y1, col, lift=0.02, k=81, line=0.0):
        if line:
            self.band(y0 - line, y1 + line, INK, lift - 0.008, 84)
        a, y = np.meshgrid(np.linspace(0, 2 * pi, 49), np.linspace(y0, y1, 5))
        p, n = self.at(a, y, lift)
        put(self.m, p, k, col, n=n)

    def dot(self, a, y, r, col, k=81, rim=0.014, thick=0.5):
        p, n = self.at(a, y, 0.012)
        F = align(n)
        blob(self.m, p, (r + rim, (r + rim) * thick, r + rim), 84, INK, F, n=14, r=9)
        blob(self.m, p + n * (r + rim) * 0.42, (r, r * thick, r), k, col, F, n=14, r=9)

    def draw(self, col):
        rr, yy = _egg()
        q = lathe(rr, yy, 57)
        belly = 1 + (self.fat - 1) * np.exp(-(((yy - 0.35) / 0.42) ** 2))
        q[:, :, 0] *= belly[:, None]
        q[:, :, 2] *= self.DEPTH * belly[:, None]
        put(self.m, q @ self.B.T + self.hip, 81, col, 0.042)


def _costume(T, s, t):
    m = T.m
    if s.hivis:
        for y in (0.42, 0.66):
            T.band(y, y + 0.075, "#e9eef5", 0.012)
        T.quad([(-0.27, 0.03), (0.27, 0.03), (-0.36, 1.1), (0.36, 1.1)], "#355fa8", 0.02, nv=17)
    if s.apron:
        T.quad([(-0.72, 0.05), (0.72, 0.05), (-0.55, 0.78), (0.55, 0.78)], s.apron, 0.026, nv=17, nu=17, line=0.022)
        for d in (-1, 1):
            T.quad([(0.42 * d - 0.05, 0.78), (0.42 * d + 0.05, 0.78), (0.6 * d - 0.07, 1.1), (0.6 * d + 0.07, 1.1)],
                   s.apron, 0.026, line=0.014)
    elif not s.hivis and s.buttons:
        T.quad([(-0.014, 0.02), (0.014, 0.02), (-0.022, 1.08), (0.022, 1.08)], INK, 0.012, 84, 3, 21)
        for y in (0.22, 0.42, 0.62, 0.80):
            T.dot(0.085, y, 0.027, s.buttons)
    if s.braces:
        for d in (-1, 1):
            T.quad([(0.5 * d - 0.055, 0.06), (0.5 * d + 0.055, 0.06), (0.62 * d - 0.1, 1.06), (0.62 * d + 0.1, 1.06)],
                   s.braces, 0.024, nv=21, line=0.016)
    if s.sash:
        T.quad([(0.95, 0.10), (1.2, 0.16), (-0.95, 1.02), (-0.55, 1.10)], s.sash, 0.028, nv=25, line=0.02)
    if s.belt:
        T.band(0.13, 0.235, s.belt, 0.03, line=0.016)
        T.quad([(-0.12, 0.115), (0.12, 0.115), (-0.12, 0.25), (0.12, 0.25)], "#f2b632", 0.046, 85, line=0.02)
        T.quad([(-0.055, 0.155), (0.055, 0.155), (-0.055, 0.21), (0.055, 0.21)], INK, 0.052, 84)
    if s.tie:
        T.quad([(-0.10, 0.34), (0.10, 0.34), (-0.07, 0.94), (0.07, 0.94)], s.tie, 0.03, nv=17, line=0.018)
        T.quad([(-0.02, 0.24), (0.02, 0.24), (-0.10, 0.345), (0.10, 0.345)], s.tie, 0.03, line=0.0)
    if s.collar:
        for d in (-1, 1):
            T.quad([(0.40 * d, 0.83), (0.42 * d, 0.83), (0.02 * d, 1.06), (0.95 * d, 1.08)][:: 1] if d > 0 else
                   [(-0.42, 0.83), (-0.40, 0.83), (-0.95, 1.08), (-0.02, 1.06)], s.collar, 0.036, line=0.024)
    if s.bowtie:
        p, n = T.at(0, 0.93, 0.07)
        for d in (-1, 1):
            blob(m, p + T.B @ V(0.095 * d, 0, 0), (0.10, 0.065, 0.045), 81, s.bowtie, T.B @ roll(0.25 * d), 0.022)
        blob(m, p + T.B @ V(0, 0, 0.02), 0.042, 81, s.bowtie, T.B, 0.016)
    if s.tag:
        T.quad([(0.34, 0.68), (0.72, 0.68), (0.36, 0.77), (0.78, 0.77)], "#fff6e6", 0.026, line=0.016)
        T.quad([(0.42, 0.715), (0.66, 0.715), (0.42, 0.73), (0.66, 0.73)], INK, 0.034, 84, 5, 3)
    if s.star:
        p, n = T.at(-0.5, 0.74, 0.02)
        F = np.column_stack((unit(np.cross(T.B[:, 1], n)), T.B[:, 1], n))
        for rad, col, lift in ((0.115, INK, 0.0), (0.082, "#ffc93a", 0.014)):
            a = np.linspace(0, 2 * pi, 11)
            q = np.stack((np.sin(a), np.cos(a), 0 * a), 1) * (rad * np.where(np.arange(11) % 2, 0.45, 1))[:, None]
            g = np.stack((q * 0, q)) + V(0, 0, lift)
            put(m, (g @ F.T + p), 85 if lift else 84, col, n=np.broadcast_to(n, g.shape))
    if s.chain:
        a = np.linspace(-0.45, 0.12, 14)
        p, _ = T.at(a, 0.36 - 0.09 * np.sin((a + 0.45) / 0.57 * pi), 0.03)
        tube(m, p, 0.014, 85, "#ffcf4d")
    if s.scarf:
        a, h = np.meshgrid(np.linspace(0, 2 * pi, 45), np.linspace(0, 2 * pi, 13))
        q = np.stack(((0.37 + 0.10 * np.cos(h)) * np.sin(a), 1.045 + 0.105 * np.sin(h) + 0.02 * np.sin(3 * a),
                      (0.35 + 0.10 * np.cos(h)) * np.cos(a)), -1)
        put(m, q @ T.B.T + T.hip, 81, s.scarf, 0.03)
        u = np.linspace(0, 1, 14)
        w = 0.10 * np.sin(u * 7 - t * 8) * u
        mid = np.stack((0.33 + 0.62 * u, 1.02 - 0.30 * u + w, 0.18 - 0.30 * u), 1)
        h2 = np.linspace(0, 2 * pi, 15)
        w2 = (0.075 + 0.035 * u) * np.where(u > 0.97, 0.75, 1)
        g = mid[:, None] + w2[:, None, None] * np.stack((0.15 * np.cos(h2), np.sin(h2), 0.28 * np.cos(h2)), 1)[None]
        g = np.concatenate((g, mid[-1:, None].repeat(15, 1)))
        put(m, g[:, ::-1] @ T.B.T + T.hip, 81, s.scarf, 0.026)


# ------------------------------------------------------------------ head

def _cap(line, r0=1.055, r1=1.10, n=73, rows=22, chin=False):
    """A shell on the head from the crown down to y = line(angle), rolled under at its edge."""
    a = np.linspace(0, 2 * pi, n)
    y = np.clip(line(a), -0.98, 0.98)
    th = np.arccos(y)
    u = np.linspace(0, 1, rows)[:, None]
    ang = u * th
    r = r0 + (r1 - r0) * np.cos(ang * 0.8) ** 2
    q = np.stack((r * np.sin(ang) * np.sin(a), r * np.cos(ang), r * np.sin(ang) * np.cos(a)), 2)
    q = np.concatenate((q, q[-1:] * 0.90))
    return q[::-1] * R


def _wrap(a):
    return (a + pi) % (2 * pi) - pi


def _hair(m, s, head, H):
    col, kind = s.haircol, s.hair
    h = lambda *p: head + H @ (V(*p) * R)

    def side(a, front=0.60, dip=0.0, sweep=0.0, nape=-0.42):
        b = np.abs(_wrap(a))
        base = PchipInterpolator([0, 0.55, 1.0, 1.32, 1.6, 2.1, pi], [front, front - 0.06, 0.30, 0.02, -0.16, -0.32, nape])(b)
        return base + sweep * np.sin(_wrap(a)) * np.exp(-((b / 1.0) ** 2)) - dip * np.exp(-((b / 0.3) ** 2))

    if kind in ("short", "sidepart", "topknot", "bun", "braid", "long", "spiky"):
        sweep = {"short": 0.20, "sidepart": 0.28, "bun": 0.10}.get(kind, 0.0)
        front = {"braid": 0.70, "long": 0.66, "topknot": 0.62}.get(kind, 0.62)
        q = _cap(lambda a: side(a, front, sweep=sweep, nape=-0.7 if kind == "long" else -0.42))
        put(m, q @ H.T + head, 82, col, 0.032)
    if kind == "topknot":
        blob(m, h(0, 1.30, 0), 0.30 * R, 82, col, H, 0.032)
    if kind == "bun":
        blob(m, h(-0.36, 1.10, -0.30), 0.34 * R, 82, col, H, 0.032)
    if kind == "spiky":
        for a, y, l in [(0, .95, .42), (.8, .85, .38), (-.8, .85, .38), (1.7, .7, .34), (-1.7, .7, .34), (2.6, .8, .36),
                        (-2.6, .8, .36), (.35, .8, .36), (-.4, .8, .4)]:
            d = unit(V(sin(a) * 0.75, y, cos(a) * 0.75))
            q = lathe([0.20, 0.17, 0.09, 0.005], [0, 0.12, 0.28, l], 13) * R
            put(m, q @ (H @ align(d)).T + head + H @ d * R * 1.02, 82, col, 0.028)
    if kind == "braid":
        for i in range(8):
            u = i / 7
            blob(m, h(0.86 + 0.10 * sin(3 * u), -0.10 - 1.25 * u, 0.42), R * (0.19 - 0.05 * u), 82, col, H, 0.028, 14, 10)
        blob(m, h(0.95, -1.42, 0.42), (0.10, 0.06, 0.06), 81, "#e03c3c", H, 0.022)
        blob(m, h(0.95, -1.56, 0.42), R * 0.12, 82, col, H, 0.022, 12, 8)
    if kind == "long":
        for d in (-1, 1):
            p = [h(0.93 * d, 0.15, 0.05), h(1.02 * d, -0.35, 0.10), h(0.98 * d, -0.85, 0.10), h(0.84 * d, -1.20, 0.10)]
            tube(m, np.array([p[0], (p[0] + p[1]) / 2, p[1], (p[1] + p[2]) / 2, p[2], p[3]]),
                 np.array([.10, .16, .18, .17, .13, .03]), 82, col, 0.03, 15)
    if kind == "balding":
        for d in (-1, 1):
            blob(m, h(0.93 * d, 0.02, -0.12), (0.11, 0.25, 0.22), 82, col, H, 0.032)
    if kind == "curly":
        g = [(0, .98, .05), (.42, .90, .28), (-.42, .90, .28), (.0, .86, .50), (.75, .66, .25), (-.75, .66, .25), (.36, .72, .62),
             (-.36, .72, .62), (.95, .32, .10), (-.95, .32, .10), (1.0, -.02, -.02), (-1.0, -.02, -.02), (.45, .9, -.4),
             (-.45, .9, -.4), (.85, .5, -.5), (-.85, .5, -.5), (0, .75, -.75), (.5, .3, -.95), (-.5, .3, -.95), (0, .1, -1.05)]
        for x, y, z in g:
            blob(m, h(x * 1.04, y * 1.08, z * 1.04), R * 0.33, 82, col, H, 0.030, 16, 11)
        q = _cap(lambda a: side(a, 0.62))
        put(m, q @ H.T + head, 82, col)


def _hat(m, s, head, H):
    c, band, k = s.hatcol, s.hatband, s.hat
    E = 0.034

    def visor(col, y=0.36, l=0.42, w=0.74, dip=-0.30):
        a = np.linspace(-1.12, 1.12, 27)
        u = np.linspace(0, 1, 7)[:, None]
        rin = 1.0
        x = np.sin(a) * (rin * 0.98)
        z = np.cos(a) * rin + u * l * np.cos(a * 1.25).clip(0)
        yy = y + dip * u ** 1.4 * np.cos(a * 1.2).clip(0)
        top = np.stack((np.broadcast_to(x, z.shape), yy + 0.03, z), 2)
        bot = np.stack((np.broadcast_to(x, z.shape), yy - 0.03, z), 2)
        q = np.concatenate((top, bot[::-1], top[:1])) * R
        put(m, q[::-1] @ H.T + head, 82, col, 0.026, closed=False)

    if k == "peaked":
        ring(m, head, np.array([0.9, 1.02, 1.04, 1.05, 0.9]) * R, np.array([0.30, 0.31, 0.45, 0.60, 0.61]) * R, 82, band, H, E)
        ring(m, head, np.array([0.9, 1.05, 1.22, 1.25, 1.12, 0.7, 0.01]) * R,
             np.array([0.60, 0.61, 0.78, 0.88, 0.99, 1.07, 1.09]) * R, 82, c, H, E)
        visor(band, 0.36, 0.40, dip=-0.16)
        blob(m, head + H @ (V(0, 0.47, 1.06) * R), (0.075, 0.075, 0.04), 85, "#ffc93a", H, 0.02)
    elif k == "flat":
        q = lathe(*soft(np.array([0.9, 1.06, 1.22, 1.20, 0.95, 0.55, 0.01]) * R, np.array([0.34, 0.35, 0.50, 0.70, 0.90, 1.0, 1.02]) * R), 65)
        q[:, :, 2] *= 1.06
        q[:, :, 1] -= 0.10 * q[:, :, 2]
        put(m, q @ H.T + head, 82, c, E)
        visor(c, 0.30, 0.42, dip=-0.12)
        blob(m, head + H @ (V(0, 1.02, 0) * R), (0.05, 0.03, 0.05), 82, c, H, 0.02)
    elif k == "top":
        ring(m, head, np.array([0.8, 1.48, 1.52, 1.48, 0.8]) * R, np.array([0.50, 0.53, 0.57, 0.61, 0.62]) * R, 82, c, H, E, 0.92)
        ring(m, head, np.array([0.86, 0.90, 0.98, 1.0, 0.98, 0.01]) * R, np.array([0.60, 1.0, 1.52, 1.62, 1.66, 1.67]) * R, 82, c, H, E, 0.95)
        ring(m, head, np.array([0.80, 0.90, 0.925, 0.80]) * R, np.array([0.63, 0.63, 0.84, 0.84]) * R, 81, band, H, 0.016, 0.955)
    elif k == "bowler":
        ring(m, head, np.array([0.8, 1.26, 1.36, 1.38, 1.30, 0.8]) * R, np.array([0.44, 0.45, 0.50, 0.58, 0.55, 0.53]) * R, 82, c, H, E, 0.95)
        ring(m, head, np.array([1.0, 1.04, 1.02, 0.88, 0.55, 0.01]) * R, np.array([0.50, 0.66, 0.90, 1.14, 1.29, 1.33]) * R, 82, c, H, E)
        ring(m, head, np.array([0.9, 1.055, 1.06, 0.9]) * R, np.array([0.53, 0.53, 0.70, 0.70]) * R, 81, band, H, 0.014)
    elif k == "turban":
        for i in range(6):
            y = 0.40 + 0.155 * i
            r = [1.10, 1.17, 1.15, 1.02, 0.80, 0.46][i]
            a, h = np.meshgrid(np.linspace(0, 2 * pi, 49), np.linspace(0, 2 * pi, 13))
            q = np.stack(((r - 0.12 + 0.13 * np.cos(h)) * np.sin(a),
                          y + 0.135 * np.sin(h) + 0.07 * np.sin(a) * (1 if i % 2 else -1) + 0.05 * np.cos(a),
                          (r - 0.12 + 0.13 * np.cos(h)) * np.cos(a)), -1) * R
            put(m, q @ H.T + head, 81, c, 0.022)
        blob(m, head + H @ (V(0, 1.18, 0) * R), (0.42 * R, 0.17 * R, 0.42 * R), 81, c, H, 0.03)
        u = np.linspace(0, 1, 8)
        tube(m, np.stack((-0.95 - 0.12 * u, 0.42 - 0.95 * u, -0.45 - 0.05 * u), 1) * R @ H.T + head,
             0.02 + 0.055 * np.sin(u * 2.4 + 0.3), 81, c, 0.026)
    elif k == "trapper":
        ring(m, head, np.array([0.9, 1.08, 1.10, 1.00, 0.70, 0.01]) * R, np.array([0.40, 0.42, 0.72, 1.00, 1.22, 1.30]) * R, 82, c, H, E)
        a, w = np.meshgrid(np.linspace(0, 2 * pi, 129), np.linspace(0, 2 * pi, 17))
        k2 = 1 + 0.09 * np.abs(np.sin(9 * a + 0.4 * np.sin(w))) + 0.03 * np.sin(23 * a + 3 * w)
        q = np.stack(((1.03 + 0.17 * k2 * np.cos(w)) * np.sin(a), 0.66 + 0.18 * k2 * np.sin(w), (1.03 + 0.17 * k2 * np.cos(w)) * np.cos(a)), -1) * R
        put(m, q @ H.T + head, 81, band, 0.034)
        for d in (-1, 1):
            blob(m, head + H @ (V(1.02 * d, 0.05, 0.05) * R), (0.17 * R, 0.52 * R, 0.36 * R), 82, c, H, 0.034)
            blob(m, head + H @ (V(1.10 * d, 0.02, 0.12) * R), (0.15 * R, 0.36 * R, 0.25 * R), 81, band, H, 0.02)
    elif k == "chef":
        ring(m, head, np.array([0.9, 1.0, 1.03, 0.9]) * R, np.array([0.45, 0.46, 0.88, 0.89]) * R, 81, c, H, E)
        for i in range(7):
            a = i * 2 * pi / 7
            blob(m, head + H @ (V(0.62 * sin(a), 1.20, 0.62 * cos(a)) * R), (0.50 * R, 0.44 * R, 0.50 * R), 81, c, H, 0.03)
        blob(m, head + H @ (V(0, 1.38, 0) * R), (0.62 * R, 0.42 * R, 0.62 * R), 81, c, H, 0.03)


def _facial(m, s, head, H):
    h = lambda *p: head + H @ (V(*p) * R)
    if s.beard:
        full = s.beard == "full"
        a = np.linspace(-1.75, 1.75, 49) if full else np.linspace(-0.62, 0.62, 25)
        b = np.abs(a)
        top = (PchipInterpolator([0, 0.32, 0.62, 1.0, 1.4, 1.75], [-0.66, -0.60, -0.36, -0.12, 0.10, 0.30])(b) if full
               else -0.68 + 0.0 * b)
        u = np.linspace(0, 1, 13)[:, None]
        th0 = np.arccos(top)
        th = th0 + (2.86 - th0) * (1 - u)
        edge = np.clip((np.abs(a).max() - np.abs(a)) / 0.22, 0, 1) ** 0.5
        r = 0.93 + (0.13 + (0.20 if full else 0.16) * np.sin(u * pi * 0.9 + 0.3) * np.exp(-((a / 1.1) ** 2))) * edge * np.clip(u / 0.12, 0, 1) ** 0.5
        q = np.stack((r * np.sin(th) * np.sin(a), r * np.cos(th) - 0.10 * (1 - u) * np.exp(-((a / 0.7) ** 2)), r * np.sin(th) * np.cos(a)), 2)
        q = np.concatenate((q, q[-1:] * 0.93)) * R
        put(m, q @ H.T + head, 82, s.beardcol, 0.03, closed=False)
    if s.mustache:
        for d in (-1, 1):
            if s.mustache == "walrus":
                blob(m, h(0.21 * d, -0.34, 0.95), (0.27 * R, 0.15 * R, 0.12 * R), 82, s.beardcol, H @ roll(-0.38 * d), 0.026)
            else:
                p = [(0.02, -0.29, 1.02), (0.18, -0.30, 1.02), (0.36, -0.33, 0.97), (0.52, -0.29, 0.90), (0.58, -0.18, 0.88),
                     (0.52, -0.12, 0.92), (0.46, -0.17, 0.95)]
                u = np.arange(7.0); uu = np.linspace(0, 6, 31)
                f = PchipInterpolator(u, np.array(p)); c = f(uu); c = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3, mode='edge'), np.ones(7) / 7, 'valid'), 0, c)
                tube(m, c * V(d, 1, 1) * R @ H.T + head, PchipInterpolator(u, [.045, .062, .05, .036, .028, .02, .01])(uu), 82, s.beardcol, 0.02)
    if s.glasses:
        for d in (-1, 1):
            a = np.linspace(0, 2 * pi, 25)
            q = np.stack((0.33 * d + 0.235 * np.cos(a), 0.0 + 0.235 * np.sin(a), 1.02 - 0.10 * (0.33 + 0.235 * np.cos(a) * d)), 1)
            tube(m, q * R @ H.T + head, 0.019, 84, INK)
            tube(m, [h(0.56 * d, 0.03, 0.96), h(0.82 * d, 0.05, 0.70), h(1.02 * d, 0.05, 0.10)], 0.017, 84, INK)
        tube(m, [h(-0.10, 0.03, 1.0), h(0, 0.06, 1.03), h(0.10, 0.03, 1.0)], 0.017, 84, INK)
    if s.bindi:
        blob(m, h(0, 0.40, 0.93), (0.036, 0.042, 0.02), 81, "#d8202f", H, 0.0)
    if s.earrings:
        for d in (-1, 1):
            blob(m, h(1.03 * d, -0.22, 0.12), 0.05, 85, "#ffc93a", H, 0.018, 12, 8)


# ------------------------------------------------------------------ pose

def talk_shape(words, t, line=None):
    """Mouth for a character who says these words on camera: 0 between words, else a shape 1-3 that keeps changing.
    words = [{"w","s","e"(,"line")}]; line = only move on that line."""
    for w in words:
        if w["s"] <= t < w["e"] and (line is None or w.get("line") == line):
            return (1, 2, 3, 2)[int((t - w["s"]) * 9) % 4]
    return 0


def bean_pose(m, t, spec, o, yaw=0, turn=0, nod=0, lean=0, bank=0, feet=None, bob=0, hands=None, id=None,
              expression=None, talk=0, squash=0.0):
    s = spec
    o = np.asarray(o, float)
    A = rot(yaw)
    B = A @ roll(bank) @ tilt(lean)
    ph = sum(map(ord, s.name)) % 7
    H = A @ rot(turn) @ roll(bank * 1.1 + 0.035 * sin(t * 3.3 + ph)) @ tilt(nod)
    L = LEG * s.tall
    hip = o + A @ V(0.02 * sin(t * 3.3 + ph), L + 0.012 * sin(t * 5 + ph) + bob - 0.10 * squash, 0)
    head = hip + B @ V(0, 1.24 + 0.43 - 0.10 * squash, 0.05)
    m.__dict__.setdefault("beans", []).append((s.name, head, H, s.hat))  # for tools/headcheck.py
    T = Torso(m, hip, B, s.fat)
    T.draw(s.body)
    _costume(T, s, t)

    name = expression or s.expression
    name = ALIAS.get(name, name)
    code = MOODS.index(name) + 32 * talk + (256 if s.stubble else 0)
    q = roundmesh(61, 41)
    p = q * V(1.0, 0.985, 0.97) * R
    # cartoon cheat: past ~45 degrees the face slides round towards the camera, so a profile still acts
    view = H.T @ unit(m.eye - head)
    az = np.arctan2(view[0], view[2])
    slide = np.sign(az) * np.radians(np.interp(np.degrees(abs(az)), [0, 40, 95, 125, 160, 180], [0, 0, 40, 40, 0, 0]))
    F = rot(slide)
    m.add(p @ H.T + head, 80, code, n=q @ H.T, uv=q @ F)
    m.add(p * (1 + 0.046 / R) @ H.T + head, 83, 0, n=q @ H.T, uv=q)
    if s.hat in ("none", "") or s.hair in ("curly", "long", "braid", "balding"):
        _hair(m, s, head, H)
    elif s.hair not in ("bald", "none"):  # hair showing under a hat
        c = _cap(lambda a: PchipInterpolator([0, 0.95, 1.25, 1.6, pi], [0.5, 0.42, 0.06, -0.12, -0.40])(np.abs(_wrap(a))), 1.03, 1.03)
        put(m, c @ H.T + head, 82, s.haircol, 0.03)
    _hat(m, s, head, H)
    _facial(m, s, head, H @ F)
    if name in ("scared", "shock", "worried"):
        d = V(1.02, 0.66 - 0.10 * ((t * 1.1) % 1), 0.55) * R
        blob(m, head + H @ d, (0.062, 0.085, 0.062), 85, "#bfe6ff", H, 0.02, 14, 10)
        put(m, lathe([0.045, 0.02, 0.002], [0.05, 0.13, 0.19], 11) @ H.T + head + H @ d, 85, "#bfe6ff", 0.018)

    for i, d in enumerate((-1, 1)):
        foot, anchor, *angle = (o + A @ V(0.21 * d, 0, 0.03), 0) if feet is None else feet[i]
        fA = angle[0] if angle else A
        ankle = foot + up * 0.06
        thigh = hip + B @ V(0.20 * d, 0.10, 0)
        gap = max(0.0, L - np.linalg.norm(thigh - ankle))
        knee = A @ V(0.02 * d, 0, 0.02 + gap * 0.62)
        u = np.linspace(0, 1, 13)[:, None]
        tube(m, ankle + u * (thigh - ankle) + 4 * u * (1 - u) * knee, 0.052, 84, INK)
        toe = foot + fA @ V(0.05 * d, 0, 0.13)
        blob(m, toe + up * 0.058, (0.105, 0.058, 0.17), 84, INK, fA @ rot(0.25 * d), n=16, r=10)
        m.soles.append((foot, toe))
        if anchor is not None:
            m.contacts.append((id or s.name, d, anchor, foot, toe))
        sh, sn = T.at(1.42 * d, 0.92, 0.0)
        rest = hip + B @ V((0.66 + 0.55 * (s.fat - 1)) * d, 0.17 + 0.03 * sin(4 * t + d), 0.10)
        hand = np.asarray(hands[i], float) if hands is not None and hands[i] is not None else rest
        reach = np.linalg.norm(hand - sh)
        slack = max(0.10, 0.55 * (1.12 - reach))
        high = hand[1] > sh[1] + 0.15
        bend = B @ V(d * slack, -0.35 * slack if high else 0.05, -0.05)
        path = sh + u * (hand - sh) + 4 * u * (1 - u) * bend * 0.5
        tube(m, path, 0.056, 84, INK)
        blob(m, sh, 0.056, 84, INK, n=12, r=8)
        blob(m, hand, 0.094, 84, INK, n=16, r=11)
    return head, H


# ------------------------------------------------------------------ the channel's cast

B = BeanSpec
officer = B("Officer", "#c4ea1f", hat="peaked", hatcol="#eef0f4", hivis=True, belt="#33221f")
prisoner = B("Prisoner", "#ee7d1a", hair="bun", expression="sly")
pilot = B("Pilot", "#d8342c", hat="peaked", hatcol="#2b4aa6", star=True, tag=True, expression="neutral")
kid = B("Kid", "#f2c21c", hair="short", tag=True, tall=0.82, expression="excited")
woman = B("Woman", "#7d3fb5", hair="topknot", earrings=True)
oldman = B("Oldman", "#3b7a45", hair="balding", haircol="#a9a3a3", mustache="walrus", beardcol="#b9b3b0", belt="#4a2c17", fat=1.16,
           expression="worried")
dad = B("Dad", "#f3e8cf", hat="turban", hatcol="#f0982a", hair="none", beard="full", beardcol="#2e2320")
didi = B("Didi", "#e23a6a", hair="braid", haircol="#1f1716", sash="#f6c337", bindi=True, earrings=True, buttons="", expression="happy")
scientist = B("Scientist", "#f4f6f8", hair="curly", haircol="#7a4a35", bowtie="#4aa3e8", glasses=True, tag=True, buttons="#8fc7f5",
              expression="shock")
worker = B("Worker", "#4d82b8", hat="flat", hatcol="#6a5846", braces="#8b3a22", stubble=True, expression="tired")
richman = B("Richman", "#2a2f4c", hat="top", hatcol="#221d2b", hatband="#b3222f", mustache="handlebar", beardcol="#4a3a36", chain=True,
            fat=1.22, expression="sly")
explorer = B("Explorer", "#1f8f8a", hat="trapper", hatcol="#8a4a24", hatband="#f5e3c4", scarf="#e5262f", belt="#5a3418", collar="",
             expression="sly")
CAST = (officer, prisoner, pilot, kid, woman, oldman, dad, didi, scientist, worker, richman, explorer)

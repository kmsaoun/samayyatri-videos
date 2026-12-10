# A pop-up subscribe (YouTube) / follow (Instagram) button with a tapping hand, drawn as a transparent PNG sequence.
# usage: python3 subbtn.py yt|ig outdir   (1080x1920, 30 fps, 3.2 s)
import math, os, sys
from PIL import Image, ImageDraw, ImageFont

KIND, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
FONT = ImageFont.truetype('/home/claude/work/hd/style-short/chaand-wali-rocket/public/fonts/ArchivoBlack-Regular.ttf', 58)
W, H, FPS, DUR = 1080, 1920, 30, 3.2
CX, CY = 540, 250  # top of the screen, clear of the captions (y 70%) and the hook action
if KIND == 'yt':
    ON, DONE, C_ON, C_DONE = 'SUBSCRIBE', 'SUBSCRIBED', (230, 33, 23), (60, 60, 66)
else:
    ON, DONE, C_ON, C_DONE = 'FOLLOW', 'FOLLOWING', (0, 149, 246), (60, 60, 66)
INK = (20, 16, 16)


def ease_out_back(x):
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2


def clamp(x):
    return max(0.0, min(1.0, x))


def bell(d, x, y, s, ang):
    # a simple bell outline, rotated by ang (radians) around its top
    pts = []
    for i in range(21):
        u = i / 20
        px = -0.5 + u
        py = 0.15 + 0.75 * (1 - (2 * u - 1) ** 2) ** 0.35
        pts.append((px, -py + 1.0))
    body = [(-0.55, 0.95), (-0.42, 0.55), (-0.38, 0.15), (-0.2, -0.05), (0, -0.1), (0.2, -0.05), (0.38, 0.15), (0.42, 0.55), (0.55, 0.95)]
    rot = lambda p: (x + s * (p[0] * math.cos(ang) - p[1] * math.sin(ang)), y + s * (p[0] * math.sin(ang) + p[1] * math.cos(ang)))
    d.polygon([rot(p) for p in body], fill=(255, 255, 255), outline=INK, width=5)
    cx, cy = rot((0, 1.05))
    d.ellipse([cx - s * 0.13, cy - s * 0.13, cx + s * 0.13, cy + s * 0.13], fill=(255, 255, 255), outline=INK, width=4)


def hand(d, x, y, s):
    # a cartoon pointing hand (index finger up-left), white with ink outline
    d.rounded_rectangle([x - 0.05 * s, y - 0.62 * s, x + 0.17 * s, y + 0.1 * s], radius=int(0.11 * s), fill=(255, 255, 255), outline=INK, width=6)
    d.rounded_rectangle([x - 0.08 * s, y - 0.05 * s, x + 0.55 * s, y + 0.5 * s], radius=int(0.18 * s), fill=(255, 255, 255), outline=INK, width=6)
    for k in range(3):
        fx = x + (0.17 + k * 0.13) * s
        d.arc([fx - 0.02 * s, y - 0.12 * s, fx + 0.14 * s, y + 0.12 * s], 180, 360, fill=INK, width=5)


n = int(DUR * FPS)
for f in range(n):
    t = f / FPS
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pop = ease_out_back(clamp(t / 0.3)) if t < 2.85 else 1 - clamp((t - 2.85) / 0.3) ** 2
    tapped = t >= 1.35
    if pop > 0.01:
        label = DONE if tapped else ON
        col = C_DONE if tapped else C_ON
        tw = d.textlength(label, font=FONT)
        bw, bh = (tw + 190) * pop, 128 * pop
        press = 0.92 if 1.3 <= t < 1.45 else 1.0
        bw, bh = bw * press, bh * press
        x0, y0 = CX - bw / 2, CY - bh / 2
        d.rounded_rectangle([x0 + 8, y0 + 10, x0 + bw + 8, y0 + bh + 10], radius=int(bh / 2), fill=(0, 0, 0, 110))
        d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=int(bh / 2), fill=col + (255,), outline=INK, width=max(1, int(7 * pop)))
        if pop > 0.6:
            small = ImageFont.truetype('/home/claude/work/hd/style-short/chaand-wali-rocket/public/fonts/ArchivoBlack-Regular.ttf', max(8, int(58 * pop * press)))
            ring = math.sin((t - 1.4) * 28) * 0.45 * math.exp(-(t - 1.4) * 2.5) if t > 1.4 else 0
            bell(d, x0 + 78 * pop, CY - 8 * pop, 62 * pop * press, ring)
            d.text((x0 + 140 * pop + (bw - 140 * pop) / 2 - 10, CY + 2), label, font=small, fill=(255, 255, 255), anchor='mm', stroke_width=3, stroke_fill=INK)
    # the hand slides in, taps, slides away
    if 0.55 <= t < 2.7:
        a = clamp((t - 0.55) / 0.6)
        a = 1 - (1 - a) ** 3
        b = clamp((t - 2.2) / 0.5) ** 2
        hx = CX + 260 - 140 * a + 200 * b
        hy = CY + 380 - 245 * a + 300 * b  # the fingertip lands on the button's lower edge, the label stays readable
        hs = 150 * (0.88 if 1.28 <= t < 1.45 else 1.0)
        hand(d, hx, hy, hs)
    im.save(f'{OUT}/f{f:03d}.png')
print('frames', n)

"""Subscribe / Follow pop-up (skill 8): a 3.2 s transparent PNG sequence, 1080x1920, button centred at y=250.
   python3 scripts/subbtn.py yt|ig OUTDIR
   It pops in, a hand taps it, it turns grey (SUBSCRIBED / FOLLOWING), the bell rings, then it shrinks away.
   Composite after the render: ffmpeg -i film.mp4 -framerate 30 -itsoffset T -i OUTDIR/f%03d.png -i mix.wav
   -filter_complex "[0:v][1:v]overlay=0:0:eof_action=pass[v]" -map "[v]" -map 2:a ..."""
import math, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS, DUR = 1080, 1920, 30, 3.2
FONT = '/home/claude/br/ArchivoBlack.ttf'
INK = (24, 20, 22, 255)
kind, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
ON = {'yt': ((228, 38, 38), 'SUBSCRIBE', 'SUBSCRIBED'), 'ig': ((30, 150, 245), 'FOLLOW', 'FOLLOWING')}[kind]
GREY = (64, 66, 74)
S = 2  # draw at 2x, then downsample for clean edges

def ease_back(x):
    c1 = 1.70158; c3 = c1 + 1; x = min(max(x, 0), 1)
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
def ease(x): x = min(max(x, 0), 1); return x * x * (3 - 2 * x)

def bell(d, cx, cy, s, ang, col):
    """a little bell: dome + rim + clapper, rotated by ang around its top"""
    pts = []
    for i in range(21):
        t = i / 20
        x = -26 + 52 * t
        y = -30 + 40 * (1 - math.sin(t * math.pi)) * 0.0 + (-math.sin(t * math.pi) * 0)
        pts.append((x, y))
    dome = [(-28, 18), (-24, -6), (-16, -24), (0, -32), (16, -24), (24, -6), (28, 18), (36, 26), (-36, 26)]
    ca, sa = math.cos(ang), math.sin(ang)
    R = lambda p: (cx + (p[0] * ca - (p[1] + 34) * sa) * s, cy + (p[0] * sa + (p[1] + 34) * ca - 34) * s)
    d.polygon([R(p) for p in dome], fill=col)
    cl = R((0, 34)); d.ellipse([cl[0] - 8 * s, cl[1] - 8 * s, cl[0] + 8 * s, cl[1] + 8 * s], fill=col)
    tp = R((0, -36)); d.ellipse([tp[0] - 6 * s, tp[1] - 6 * s, tp[0] + 6 * s, tp[1] + 6 * s], fill=col)

def button(col, text, scale, squash, bell_ang):
    f = ImageFont.truetype(FONT, int(52 * S))
    tw = f.getlength(text)
    bw, bh = int(tw + 210 * S), int(118 * S)
    im = Image.new('RGBA', (bw + 60 * S, bh + 60 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x0, y0 = 24 * S, 20 * S
    # drop shadow
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([x0 + 8 * S, y0 + 12 * S, x0 + bw + 8 * S, y0 + bh + 12 * S], bh // 2, fill=(0, 0, 0, 110))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6 * S)))
    d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], bh // 2, fill=INK)
    p = 9 * S
    d.rounded_rectangle([x0 + p, y0 + p, x0 + bw - p, y0 + bh - p], (bh - 2 * p) // 2, fill=col + (255,))
    # top gloss
    gl = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(gl).rounded_rectangle([x0 + 3 * p, y0 + 2 * p, x0 + bw - 3 * p, y0 + bh * 0.42], bh // 4, fill=(255, 255, 255, 45))
    im.alpha_composite(gl)
    bell(d, x0 + 78 * S, y0 + bh / 2 + 4 * S, 1.0 * S, bell_ang, (255, 255, 255, 255))
    d.text((x0 + 140 * S, y0 + bh / 2), text, font=f, fill=(255, 255, 255, 255), anchor='lm', stroke_width=0)
    w, h = im.size
    im = im.resize((max(1, int(w / S * scale)), max(1, int(h / S * scale * squash))), Image.LANCZOS)
    return im

def hand(press):
    """a white cartoon pointing hand (finger up), heavy ink outline"""
    s = 1.0 * (0.92 if press else 1.0)
    im = Image.new('RGBA', (220, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    def shape(fill, grow):
        g = grow
        d.rounded_rectangle([88 - g, 20 - g, 128 + g, 170], 20 + g, fill=fill)           # finger
        d.rounded_rectangle([60 - g, 130 - g, 190 + g, 260 + g], 46 + g, fill=fill)       # palm
        for i in range(3): d.rounded_rectangle([128 + i * 22 - g, 118 - g, 152 + i * 22 + g, 170], 12 + g, fill=fill)  # knuckles
    shape(INK, 10); shape((255, 255, 255, 255), 0)
    for i in range(3): d.line([(140 + i * 22, 128), (140 + i * 22, 150)], fill=INK, width=4)
    return im.resize((int(220 * 0.62 * s), int(300 * 0.62 * s)), Image.LANCZOS)

N = int(DUR * FPS)
CY = 250
for fi in range(N):
    t = fi / FPS
    fr = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    tap = 1.0
    pressed = abs(t - tap) < 0.08
    done = t >= tap
    if t < 0.3: scale = ease_back(t / 0.3)
    elif t > 2.85: scale = 1 - ease((t - 2.85) / 0.35)
    else: scale = 1.0
    squash = 0.9 if pressed else 1.0
    ring = math.sin((t - tap) * 30) * 0.45 * math.exp(-(t - tap) * 2.2) if done else 0.0
    col, text = (GREY, ON[2]) if done else (ON[0], ON[1])
    if scale > 0.01:
        b = button(col, text, scale * (1.0 + (0.06 * math.exp(-(t - tap) * 8) if done else 0)), squash, ring)
        fr.alpha_composite(b, (int(W / 2 - b.width / 2), int(CY - b.height / 2)))
    # the hand: in from lower right, taps at ~1.0 s, leaves by 1.8 s
    if 0.45 < t < 1.9:
        if t < 0.9: k = ease((t - 0.45) / 0.45); hx, hy = W / 2 + 160 + (1 - k) * 260, CY + 40 + (1 - k) * 260
        elif t < 1.45: hx, hy = W / 2 + 160, CY + 40 + (8 if pressed else 0)
        else: k = ease((t - 1.45) / 0.45); hx, hy = W / 2 + 160 + k * 300, CY + 40 + k * 300
        h = hand(pressed)
        fr.alpha_composite(h, (int(hx - h.width * 0.42), int(hy - 12)))
    fr.save(f'{out}/f{fi:03d}.png')
print(kind, N, 'frames ->', out)

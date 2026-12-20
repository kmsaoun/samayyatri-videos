# cover.py frame.png out.jpg : 9:16 frame + a big English title, no caption, no pop-up
import sys
from PIL import Image, ImageDraw, ImageFont
im = Image.open(sys.argv[1]).convert('RGB').resize((1080, 1920))
d = ImageDraw.Draw(im)
F = '/home/claude/sk17/fonts/ArchivoBlack-Regular.ttf'
lines = [('HE BLEW', '#ffffff', 150), ('COLD AIR', '#7fd4ff', 150), ('INTO MOLTEN', '#ffffff', 118), ('IRON...', '#ffd23a', 150)]
y = 150
for t, c, s in lines:
    f = ImageFont.truetype(F, s)
    w = d.textlength(t, font=f)
    d.text(((1080 - w) / 2, y), t, font=f, fill=c, stroke_width=12, stroke_fill='#1a1010')
    y += int(s * 1.12)
im.save(sys.argv[2], quality=90)

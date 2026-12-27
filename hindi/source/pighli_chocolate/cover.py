# English cover: a clean 9:16 frame (no caption, no pop-up) + big English title. usage: cover.py FILM.mp4 T OUT.jpg
import sys, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
film, T, out = sys.argv[1], sys.argv[2], sys.argv[3]
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', T, '-i', film, '-frames:v', '1', '-vf', 'eq=saturation=1.30:contrast=1.10', '_cov.png'], check=True)
im = Image.open('_cov.png').convert('RGB')
d = ImageDraw.Draw(im)
F = ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/ofl/archivoblack/ArchivoBlack-Regular.ttf', 100)
for i, (txt, col) in enumerate([('HIS CHOCOLATE', '#ffffff'), ('MELTED…', '#ffd23f')]):
    w = d.textlength(txt, font=F); y = 150 + i * 150
    d.text(((1080 - w) / 2, y), txt, font=F, fill=col, stroke_width=12, stroke_fill='#2a1a10')
G = ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/ofl/archivoblack/ArchivoBlack-Regular.ttf', 84)
txt = '= MICROWAVE!'; w = d.textlength(txt, font=G)
d.text(((1080 - w) / 2, 1500), txt, font=G, fill='#ffffff', stroke_width=10, stroke_fill='#2a1a10')
im.save(out, quality=90); print(out, im.size)

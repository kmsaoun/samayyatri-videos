# one-word captions as ASS: white Archivo Black ~80 px, dark outline, centred at y 70%; usage caps.py words.json out.ass
import json, sys, re
W = json.load(open(sys.argv[1])); out = sys.argv[2]; lead = 0.05
def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'
hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: W,Archivo Black,86,&H00FAFCFC,&H00FAFCFC,&H00060608,&H8C000000,0,0,0,0,100,100,0,0,1,6,3,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
lines = []
for i, w in enumerate(W):
    txt = re.sub(r'["“”]', '', w.get('raw', w['w'] + w.get('p', ''))).strip()
    txt = txt.rstrip(':')
    on = w['s'] - lead
    off = W[i + 1]['s'] - lead if i + 1 < len(W) else w['e'] + 0.6
    off = max(off, on + 0.12)
    if i + 1 < len(W) and W[i + 1]['s'] - w['e'] > 0.5: off = w['e'] + 0.25
    lines.append(f'Dialogue: 0,{ts(on)},{ts(off)},W,,0,0,0,,{{\\pos(540,1344)}}{txt}')
open(out, 'w').write(hdr + '\n'.join(lines) + '\n')
print(len(lines), 'captions')

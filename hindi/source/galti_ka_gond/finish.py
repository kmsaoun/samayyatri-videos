# grade + one-word captions (ASS) + pop-up + mix -> two mp4s.  usage: finish.py hi|en FILM.mp4 MIX.wav POPUP_T OUTBASE [crf]
import json, re, sys, subprocess
lang, film, mix, T, base = sys.argv[1:6]; crf = sys.argv[6] if len(sys.argv) > 6 else '18'
PRESET = __import__('os').environ.get('PRESET', 'medium')
GRADE = __import__('os').environ.get('GRADE', 'eq=saturation=1.30:contrast=1.10')
if lang == 'hi':
    W = json.loads(re.search(r'WORDS = (\[.*?\]);', open('times.js').read()).group(1))
else:
    W = json.load(open('en_words.json'))
# merge "Post" + "it" into one caption
M = []
for w in W:
    if M and M[-1]['w'] == 'Post' and w['w'].lower().startswith('it'): M[-1]['w'] = 'Post-it'; M[-1]['e'] = w['e']; continue
    M.append(dict(w))
def ts(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f'{h}:{m:02d}:{s:05.2f}'
ass = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 2', '',
       '[V4+ Styles]', 'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
       'Style: W,Archivo Black,104,&H00FFFFFF,&H00FFFFFF,&H00301E14,&H80000000,0,0,0,0,100,100,1,0,1,8,3,5,40,40,0,1', '',
       '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
for i, w in enumerate(M):
    e = min(M[i + 1]['s'] if i + 1 < len(M) else w['e'] + 0.3, w['e'] + 0.35)
    txt = re.sub(r'[^\w\-\'%]', '', w['w'])
    ass.append(f'Dialogue: 0,{ts(w["s"])},{ts(e)},W,,0,0,0,,{{\\pos(540,1344)\\fscx92\\fscy92\\t(0,80,\\fscx100\\fscy100)}}{txt}')
open(f'cap_{lang}.ass', 'w').write('\n'.join(ass) + '\n')
for K in ['yt', 'ig']:
    out = f'{base}_{K}.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', film, '-framerate', '30', '-itsoffset', T, '-i', f'sub_{K}/f%03d.png', '-i', mix,
        '-filter_complex', f'[0:v]{GRADE},ass=cap_{lang}.ass[g];[g][1:v]overlay=0:0:eof_action=pass[v]', '-map', '[v]', '-map', '2:a',
        '-c:v', 'libx264', '-crf', crf, '-preset', PRESET, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
    print(out)

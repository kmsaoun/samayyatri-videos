# usage: python3 render.py <episode_dir> <worker> <nworkers>   (run 2 workers in parallel)
# also: python3 render.py <episode_dir> snap t1 t2 ...  -> contact.jpg of those times (for checking)
import sys,json,os,soundfile as sf
from playwright.sync_api import sync_playwright
ep=os.path.abspath(sys.argv[1]);os.chdir(ep);fps=24
D={k:round(sf.info(f'vo/{k}.wav').duration,3) for k,*_ in json.load(open('lines.json'))} if os.path.isdir('vo') else {}
CH='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH) if CH else p.chromium.launch();pg=b.new_page(viewport={"width":1080,"height":1920})
    errs=[];pg.on("pageerror",lambda e:(errs.append(str(e)),print("JS ERROR",e)))
    if D:pg.add_init_script(f"window.DUR={json.dumps(D)}")
    pg.goto(f"file://{ep}/episode.html");pg.wait_for_timeout(400)
    T=pg.evaluate("TOTAL")
    if sys.argv[2]=='snap':
        ts=[float(x) for x in sys.argv[3:]]
        for i,t in enumerate(ts):pg.evaluate(f"setT({t})");pg.screenshot(path=f"/tmp/snap_{i}.jpg",type="jpeg",quality=80)
        from PIL import Image
        ims=[Image.open(f"/tmp/snap_{i}.jpg").resize((216,384)) for i in range(len(ts))];Wn=6;rows=(len(ims)+Wn-1)//Wn
        s=Image.new('RGB',(216*Wn,384*rows));[s.paste(im,((i%Wn)*216,(i//Wn)*384)) for i,im in enumerate(ims)];s.save('contact.jpg');print('TOTAL',T,'-> contact.jpg')
        b.close();sys.exit()
    w,nw=int(sys.argv[2]),int(sys.argv[3])
    if w==0:
        tl={'total':T,'lines':pg.evaluate("LINES"),'shots':pg.evaluate("SH.map(s=>({name:s.name,s:s.s,e:s.e}))"),
            'spk':{r[0]:r[1] for r in json.load(open('lines.json'))}}
        json.dump(tl,open('timeline.json','w'),indent=1)
    os.makedirs('frames',exist_ok=True);N=int(T*fps)
    for i in range(w,N,nw):
        f=f'frames/{i:05d}.jpg'
        if not os.path.exists(f):pg.evaluate(f"setT({i/fps})");pg.screenshot(path=f,type="jpeg",quality=92)
    b.close();print('done',w,N)

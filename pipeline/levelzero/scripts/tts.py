# Generate ONE missing voice line per process (RAM is ~6 GB; a second line in the same process OOMs).
# Run from the episode dir. Loop it with gen_all.sh. Env: ONLY=<key> SEED=<int> to redo one line.
import json,os,time,torch,soundfile as sf
torch.set_num_threads(max(1,len(os.sched_getaffinity(0))) if hasattr(os,"sched_getaffinity") else 2)
MODEL=os.environ.get('MODEL_DIR','/home/claude/tts/VoxCPM2')
import voxcpm.model.voxcpm2 as V2
from safetensors import safe_open
_orig=V2.load_file
def _lf(path,device="cpu"):
    if path.endswith("model.safetensors"):return {}
    return _orig(path,device=device)
V2.load_file=_lf
torch.set_default_dtype(torch.bfloat16)          # build the 2.3B model in bf16 (fp32 would need 9 GB)
from voxcpm import VoxCPM
m=VoxCPM.from_pretrained(MODEL,load_denoiser=False)
torch.set_default_dtype(torch.float32)
tm=m.tts_model
P={k.replace("_orig_mod.",""):v for k,v in list(tm.named_parameters())+list(tm.named_buffers())}
with torch.no_grad(), safe_open(f"{MODEL}/model.safetensors","pt") as f:   # stream weights one tensor at a time
    for k in f.keys():
        if k in P:P[k].copy_(f.get_tensor(k).to(P[k].dtype))
sr=tm.sample_rate
# Voice = description + fixed seed per speaker (no reference cloning: it OOMs). Keep these stable across episodes.
D={"N":"(A deep, slow, dramatic male documentary narrator voice, Indian, serious and mysterious)",
   "V":"(A cocky teenage Indian boy, mocking and loud, laughing tone)",
   "P":"(A small 8-year-old Indian girl, soft, sweet and innocent voice)",
   "R":"(A quiet, shy 17-year-old Indian boy, soft and sad voice)",
   "A":"(A calm, cold, emotionless female AI system voice, slow and precise)",
   "M":"(A confident, sharp 17-year-old Indian girl, clear and slightly cold voice)",
   "K":"(A calm, smooth, menacing 21-year-old Indian man, quiet and polite but dangerous)",
   "B":"(An old Indian man around 75, slow, raspy and wise voice)",
   "S":"(A tired, gentle Indian mother around 40, soft and worried voice)",
   "D":"(A middle-aged Indian school principal, deep, slow, polite but chilling voice)",
   "X":"(An Indian man around 25, normal casual voice)"}
SEEDS={"N":11,"V":22,"P":33,"R":44,"A":55,"M":66,"K":77,"B":88,"S":99,"D":111,"X":122}
ONLY=os.environ.get('ONLY');os.makedirs('vo',exist_ok=True)
for row in json.load(open('gen_lines.json')):
    key,sp,hi=row[0],row[1],row[2]
    if ONLY and key!=ONLY: continue
    out=f'vo/{key}.wav'
    if os.path.exists(out): continue
    t=time.time()
    torch.manual_seed(int(os.environ.get("SEED",0)) or (row[4] if len(row)>4 else SEEDS[sp]))
    with torch.inference_mode():
        w=m.generate(text=D[sp]+hi,cfg_value=2.0,inference_timesteps=10)
    sf.write(out,w,sr)
    print(key,round(len(w)/sr,2),'s audio in',round(time.time()-t),'s',flush=True)
    break

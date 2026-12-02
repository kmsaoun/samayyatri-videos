# usage: bash gen_all.sh <episode_dir>   (runs tts.py once per missing line; each run = fresh process)
cd "$1"; S=$(dirname "$(readlink -f "$0")")
N=$(python3 -c "import json;print(len(json.load(open('gen_lines.json'))))")
for i in $(seq 1 $((N*2))); do
  have=$(python3 -c "import json,os;print(sum(os.path.exists(f'vo/{r[0]}.wav') for r in json.load(open('gen_lines.json'))))")
  [ "$have" -ge "$N" ] && break
  python3 $S/tts.py 2>/dev/null | grep -E "s audio in" >> gen.log
done; echo "generated $have/$N"

# usage: bash gen_all.sh <episode_dir>   (runs tts.py once per missing line; each run = fresh process)
S=$(dirname "$(readlink -f "$0")"); cd "$1"
N=$(python3 -c "import json;print(len(json.load(open('gen_lines.json'))))")
for i in $(seq 1 $((N*3))); do
  have=$(python3 -c "import json,os;print(sum(os.path.exists(f'vo/{r[0]}.wav') for r in json.load(open('gen_lines.json'))))")
  [ "$have" -ge "$N" ] && break
  k=$(python3 -c "import json,os;print(next(r[0] for r in json.load(open('gen_lines.json')) if not os.path.exists(f'vo/{r[0]}.wav')))")
  seed=$(( (i-1) % 4 )); [ $seed -gt 0 ] && seed=$((seed*101))   # retry an OOM-killed line with another seed
  ONLY=$k SEED=$seed python3 $S/tts.py 2>/dev/null | grep -E "s audio in" >> gen.log
done; echo "generated $have/$N"

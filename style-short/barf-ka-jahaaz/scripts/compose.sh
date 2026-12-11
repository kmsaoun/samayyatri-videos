# usage: bash scripts/compose.sh <picture.mp4> <popup time s> <outdir>   -> outdir/yt.mp4, outdir/ig.mp4
set -e
V=$1; T=$2; O=$3; mkdir -p $O
for k in yt ig; do
  [ -d out/sub_$k ] || /root/.claude/skills/reverse-video/.venv/bin/python scripts/subbtn.py $k out/sub_$k > /dev/null
  ffmpeg -v error -y -i $V -framerate 30 -itsoffset $T -i out/sub_$k/f%03d.png -i sound/mix.wav \
    -filter_complex "[0:v][1:v]overlay=0:0:eof_action=pass[v]" -map "[v]" -map 2:a \
    -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest $O/$k.mp4
done
ls -la $O

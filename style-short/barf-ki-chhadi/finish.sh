#!/bin/sh
set -e
export PATH=/root/.local/ff9:$PATH
P=/home/claude/pop; V=$P/hi/out/scene.mp4; A=$P/snd/hi_mix.wav; T=${1:-30.0}
G="eq=gamma=1.3:saturation=1.15,colorbalance=rm=0.05:bm=-0.05:rh=0.04:bh=-0.04"
for K in yt ig; do
  ffmpeg -y -loglevel error -i $V -framerate 30 -itsoffset $T -i $P/sub_$K/f%03d.png -i $A \
    -filter_complex "[0:v]$G[g];[g][1:v]overlay=0:0:eof_action=pass[v]" -map "[v]" -map 2:a \
    -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart $P/sk12_barf_ki_chhadi_${K}.mp4.tmp.mp4
  mv $P/sk12_barf_ki_chhadi_${K}.mp4.tmp.mp4 $P/sk12_barf_ki_chhadi_${K}.mp4
done
ls -la $P/sk12_*

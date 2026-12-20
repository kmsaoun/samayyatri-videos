# usage: bash post.sh CLEAN.mp4 "GRADE" CAPS.ass MIX.wav POPUP_T OUTPREFIX CRF  -> OUTPREFIX_yt.mp4, OUTPREFIX_ig.mp4
set -e
V=$1; G=$2; A=$3; M=$4; T=$5; O=$6; C=${7:-18}
for k in yt ig; do
  ffmpeg -v error -y -i $V -framerate 30 -itsoffset $T -i /home/claude/sk17/kit/out/sub_$k/f%03d.png -i $M \
    -filter_complex "[0:v]${G},ass=${A}:fontsdir=/home/claude/sk17/fonts[g];[g][1:v]overlay=0:0:eof_action=pass[v]" \
    -map "[v]" -map 2:a -c:v libx264 -preset medium -crf $C -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest ${O}_$k.mp4
done
ls -la ${O}_*.mp4

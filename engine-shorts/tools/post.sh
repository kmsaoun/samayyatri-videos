# usage: SUB=<folder with sub_yt/ sub_ig/> bash post.sh film.mp4 outdir [popup_seconds] -> outdir/yt.mp4, outdir/ig.mp4 (loop dissolve + pop-up)
set -e
V=$1; O=$2; T=${3:-30}; SUB=${SUB:-pop}; mkdir -p $O
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $V)
OFF=$(python3 -c "print(round($D-0.9,3))")
W=$(ffprobe -v error -select_streams v -show_entries stream=width -of csv=p=0 $V)
ffmpeg -v error -y -i $V -vf "select=eq(n\,0)" -frames:v 1 $O/first.png
ffmpeg -v error -y -loop 1 -framerate 30 -t 0.9 -i $O/first.png -i $V -filter_complex \
 "[0:v]format=yuv420p,setsar=1[f];[1:v]format=yuv420p,setsar=1,fps=30[a];[a][f]xfade=transition=fade:duration=0.9:offset=$OFF[v]" \
 -map "[v]" -map 1:a -c:v libx264 -preset veryfast -crf 14 -c:a copy $O/loop.mp4
for k in yt ig; do
  ffmpeg -v error -y -i $O/loop.mp4 -framerate 30 -itsoffset $T -i $SUB/sub_$k/f%03d.png \
    -filter_complex "[1:v]scale=$W:-1[s];[0:v][s]overlay=0:0:eof_action=pass,format=yuv420p[v]" -map "[v]" -map 0:a \
    -c:v libx264 -preset medium -crf 19 -c:a aac -b:a 192k -movflags +faststart $O/$k.mp4
done
ls -la $O

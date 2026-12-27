# usage: bash finalize.sh <episode_dir> <partNN e.g. 02>  -> final.mp4 (+cover.jpg), -14 LUFS
set -e; cd "$1"
ffmpeg -y -loglevel error -framerate 24 -i frames/%05d.jpg -i mix.wav -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest tmp.mp4
ffmpeg -y -loglevel error -i tmp.mp4 -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -movflags +faststart final.mp4 && rm tmp.mp4
cp frames/00012.jpg cover.jpg
ffprobe -v error -show_entries format=duration -of csv=p=0 final.mp4

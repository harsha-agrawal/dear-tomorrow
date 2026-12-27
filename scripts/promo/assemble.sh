#!/usr/bin/env bash
# Usage: assemble.sh RAWDIR OUT.mp4   (RAWDIR holds s1..s7.webm and starts.json from promo.mjs)
set -euo pipefail
RAW=${1:?raw dir}; OUT=${2:?out.mp4}; HERE=$(cd "$(dirname "$0")" && pwd)
W=$(mktemp -d)
declare -A DUR=([s1]=6.2 [s2]=12 [s3]=7.4 [s4]=11.5 [s5]=11 [s6]=10.9 [s7]=6)
for s in s1 s2 s3 s4 s5 s6 s7; do
  st=$(python3 -c "import json;print(json.load(open('$RAW/starts.json'))['$s'])")
  d=${DUR[$s]}; fo=$(python3 -c "print($d-0.4)")
  ffmpeg -y -loglevel error -ss "$st" -i "$RAW/$s.webm" -t "$d" \
    -vf "scale=1920:1080:flags=lanczos,fps=30,fade=t=in:d=0.4,fade=t=out:st=$fo:d=0.4,format=yuv420p" \
    -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p "$W/$s.tmp.mp4"
  mv "$W/$s.tmp.mp4" "$W/$s.mp4"; echo "file '$W/$s.mp4'" >> "$W/list.txt"
done
ffmpeg -y -loglevel error -f concat -safe 0 -i "$W/list.txt" -c copy "$W/video.mp4"
python3 "$HERE/music.py" "$W/music.wav" 65
ffmpeg -y -loglevel error -i "$W/video.mp4" -i "$W/music.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$OUT.tmp.mp4"
mv "$OUT.tmp.mp4" "$OUT"; echo "wrote $OUT"

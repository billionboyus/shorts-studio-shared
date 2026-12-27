#!/bin/bash
# in.mp4 out.mp4 processes a complete 30 fps edit and copies its audio.
# in.mp4 start end out.mp4 retains the original clip-extraction interface.
set -euo pipefail
input=$1
trim=()
audio=(-c:a copy)
case $# in
  2) output=$2 ;;
  4) trim=(-ss "$2" -to "$3"); output=$4; audio=(-c:a aac -b:a 192k) ;;
  *) echo "Usage: $0 input [start end] output" >&2; exit 2 ;;
esac
models="$(cd "$(dirname "$0")/../models" && pwd)/realesrgan"
for ext in param bin; do
  test -s "$models/realesr-animevideov3-x2.$ext" || { echo "Missing AnimeVideo x2 weights in $models" >&2; exit 1; }
done
work=$(mktemp -d "$(dirname "$output")/.esrgan.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir "$work/frames" "$work/up"
ffmpeg -nostdin -v error ${trim[@]+"${trim[@]}"} -i "$input" -vf fps=30 -compression_level 1 "$work/frames/%06d.png"
realesrgan-ncnn-vulkan -i "$work/frames" -o "$work/up" -n realesr-animevideov3 -s 2 -m "$models" -f png
inputs=("$work/frames"/*.png)
outputs=("$work/up"/*.png)
test -s "${outputs[0]}" && test "${#inputs[@]}" -eq "${#outputs[@]}" || { echo "Incomplete upscale" >&2; exit 1; }
ffmpeg -nostdin -v error -framerate 30 -i "$work/up/%06d.png" ${trim[@]+"${trim[@]}"} -i "$input" \
  -map 0:v:0 -map '1:a:0?' -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p \
  "${audio[@]}" -movflags +faststart "$work/final.mp4"
mv -f "$work/final.mp4" "$output"

#!/bin/zsh
# Extract EVERY frame of each video, build contact sheets (every frame, 6x5 grid = 30 frames/sheet,
# each tile labeled with frame number + timestamp), and compute per-frame scene-change scores.
cd "$(dirname "$0")/../analysis/swiperadar"
for v in videos/*.mp4; do
  id=${v:t:r}
  out=analysis/$id
  mkdir -p $out/frames $out/sheets
  [[ -f $out/done ]] && continue
  ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames,r_frame_rate,width,height,duration -of json $v > $out/probe.json
  # every frame as jpg
  ffmpeg -v error -i $v -vsync 0 -q:v 3 $out/frames/f_%04d.jpg
  # contact sheets: every frame, labeled
  ffmpeg -v error -i $v -vsync 0 -vf "scale=216:384,drawtext=text='%{frame_num} %{pts\:hms}':x=4:y=4:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.7,tile=6x5:padding=4:color=black" -q:v 3 $out/sheets/s_%03d.jpg
  # per-frame scene score (all frames)
  ffmpeg -v error -i $v -vf "select='gte(scene,0)',metadata=print:file=$out/scene.txt" -an -f null -
  # audio: loudness + silence
  ffmpeg -v info -i $v -af "ebur128,silencedetect=n=-35dB:d=0.3" -f null - 2> $out/audio.txt
  touch $out/done
done

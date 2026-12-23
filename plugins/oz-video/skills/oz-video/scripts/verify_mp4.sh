#!/usr/bin/env bash
# Report duration, size, resolution, audio level and hard-cut count; write a 24-frame contact sheet next to the MP4.
# Usage: verify_mp4.sh <video.mp4>
set -euo pipefail
f="$1"; sheet="${f%.*}-sheet.jpg"
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$f" | sed 's/^/video: /'
printf "duration: %.2fs  size: %s\n" "$d" "$(du -h "$f" | cut -f1)"
ffmpeg -hide_banner -i "$f" -vn -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume" | sed 's/.*\] /audio: /' || echo "audio: none"
cuts=$(ffmpeg -hide_banner -i "$f" -vf "scale=320:-2,select='gt(scene,0.25)',showinfo" -an -f null - 2>&1 | grep -c pts_time || true)
echo "hard cuts (scene>0.25): $cuts"
ffmpeg -v error -y -i "$f" -vf "fps=24/$d,scale=400:-2,drawtext=text='%{pts\:hms}':x=6:y=6:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=6x4" -frames:v 1 "$sheet" 2>/dev/null \
 || ffmpeg -v error -y -i "$f" -vf "fps=24/$d,scale=400:-2,tile=6x4" -frames:v 1 "$sheet"
echo "contact sheet: $sheet  (fps-sampled; times can be ~1 s off — confirm with ffmpeg -ss <t> -frames:v 1)"

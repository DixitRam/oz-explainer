#!/usr/bin/env bash
# Detect HDR (PQ/HLG) or 10-bit footage and convert to SDR BT.709 8-bit H.264 so renders stay fast.
# Usage: check_footage.sh <in> [out.mp4]   (no out: only report)
set -euo pipefail
in="$1"; out="${2:-}"
info=$(ffprobe -v error -select_streams v:0 -show_entries stream=color_transfer,color_primaries,pix_fmt,width,height -of default=nw=1 "$in")
echo "$info"
if echo "$info" | grep -qE "smpte2084|arib-std-b67|bt2020|10le|10be"; then
  echo "HDR/10-bit: yes"
  if [ -n "$out" ]; then
    ffmpeg -v error -y -i "$in" -vf "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p" \
      -c:v libx264 -crf 18 -preset medium -c:a aac -b:a 160k -movflags +faststart "$out" \
    || ffmpeg -v error -y -i "$in" -vf "colorspace=all=bt709:iall=bt2020:fast=1,format=yuv420p" -c:v libx264 -crf 18 -c:a aac -movflags +faststart "$out"
    echo "converted -> $out"
  fi
else
  echo "HDR/10-bit: no"
  if [ -n "$out" ] && [ "$in" != "$out" ]; then cp "$in" "$out"; echo "copied -> $out"; fi
fi

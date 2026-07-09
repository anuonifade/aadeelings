#!/usr/bin/env bash
# Slice a 1080p clip into 72 scroll frames + a poster.
# Usage: ./slice_frames.sh <name> <path-or-url-to-mp4>
set -euo pipefail
NAME="$1"; SRC="$2"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/assets/frames/$NAME"
mkdir -p "$OUT" "$ROOT/assets/video"

if [[ "$SRC" == http* ]]; then
  curl -fSL "$SRC" -o "$ROOT/assets/video/$NAME.mp4"
  SRC="$ROOT/assets/video/$NAME.mp4"
else
  cp -f "$SRC" "$ROOT/assets/video/$NAME.mp4"
fi

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$SRC")
FPS=$(python3 -c "print(72/float('$DUR'))")

# 72 evenly spaced frames, 1600px wide (crisp on canvas, light on disk)
ffmpeg -y -v error -i "$SRC" -vf "fps=$FPS,scale=1600:-2" -frames:v 72 -q:v 4 "$OUT/frame_%04d.jpg"

# Posters (mid-clip stills reused as section art)
ffmpeg -y -v error -ss "$(python3 -c "print(float('$DUR')*0.45)")" -i "$SRC" -frames:v 1 -q:v 3 "$OUT/poster.jpg"
ffmpeg -y -v error -ss "$(python3 -c "print(float('$DUR')*0.8)")"  -i "$SRC" -frames:v 1 -q:v 3 "$OUT/poster2.jpg"

echo "$NAME: $(ls "$OUT" | grep -c frame_) frames"

#!/usr/bin/env bash
# Compile shader channels. The only art input is the unlit scarf design.
set -euo pipefail
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export MAGICK_THREAD_LIMIT=3
mkdir -p ../Build/Maps512
for size in 1024 512; do
  d=Textiles
  if [ "$size" = 512 ]; then
    d=../Build/Maps512
    magick Textiles/Silk.webp -filter Lanczos -resize 512x512 -quality 96 "$d/Silk.webp"
  fi
  src="$d/Silk.webp"
  # Gold and raised thread coverage from the red channel. Green ramp controls spec intensity.
  magick "$src" -channel R -separate +channel -level 24%,73% -depth 8 "$tmp/thread.png"
  magick "$src" -colorspace gray -level 18%,85% -evaluate multiply .34 "$tmp/thread.png" -compose Lighten -composite -blur 0x.56 -depth 8 "$tmp/h.png"
  magick "$tmp/h.png" -evaluate multiply .09 -evaluate add 91% "$tmp/ao.png"
  magick "$tmp/thread.png" -evaluate multiply .61 -evaluate add 26% "$tmp/spec.png"
  magick "$tmp/h.png" -evaluate multiply .45 -evaluate add 42% "$tmp/ramp.png"
  magick "$tmp/ao.png" "$tmp/spec.png" "$tmp/ramp.png" -set colorspace sRGB -combine -depth 8 -define webp:lossless=true "$d/ILM.webp"
  # Tangent-space normals. v is up in UV space, down in raster coordinates.
  magick "$tmp/h.png" -virtual-pixel edge -bias 50% -morphology Convolve '3x1:-0.105,0,0.105' "$tmp/nx.png"
  magick "$tmp/h.png" -virtual-pixel edge -bias 50% -morphology Convolve '1x3:0.105,0,-0.105' "$tmp/ny.png"
  magick "$tmp/h.png" -evaluate set 100% "$tmp/nz.png"
  magick "$tmp/nx.png" "$tmp/ny.png" "$tmp/nz.png" -set colorspace sRGB -combine -depth 8 -define webp:lossless=true "$d/NormalGL.webp"
  magick -size "${size}x${size}" xc:black -depth 8 -define webp:lossless=true "$d/EmissiveMask.webp"
done

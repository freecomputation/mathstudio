#!/bin/sh
# Produce browser copies of the PNG masters. Keeps the original canvas and alpha.
set -eu
cd "$(dirname "$0")"
mkdir -p assets/rooms assets/cast assets/collections
for input in ../art/*.png ../art/*/*.png; do
  stem=${input#../art/}
  output="assets/${stem%.png}.webp"
  if [ ! -e "$output" ] || [ "$input" -nt "$output" ]; then
    magick "$input" -define webp:method=6 -quality 93 "$output"
  fi
done

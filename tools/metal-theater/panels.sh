#!/bin/bash
# Export Metal preview sheets separately from the hand-directed illustrated edition.
set -euo pipefail
cd "$(dirname "$0")/../.."
export OUT=${OUT:-"$HOME/Movies/NewEffects-Metal"}
export EDITION=metal
src=tools/metal-theater
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for id in "${@:-wedding}"; do
  bash "$src/render.sh" "$id" 20
  mkdir -p "$OUT/panels/$id" theater/metal
  cwebp -quiet -resize 960 540 -q 83 "$OUT/預覽/$id-01.jpg" -o "theater/metal/$id.webp"
  frames=$(node - "$OUT/work/$id.json" "$tmp/panels.json" <<'JS'
const film = require(process.argv[2])
if (!film.panels?.length) throw Error('Missing storyboard')
film.illustration=true
require('node:fs').writeFileSync(process.argv[3],JSON.stringify(film))
const frames=film.panels.map((start,i)=>{
 const end=film.panels[i+1]??Math.floor(film.seconds*film.fps)
 return Math.min(end-1,start+Math.min(24,Math.round((end-start)*.41)))
})
while(frames.length%4)frames.push(frames.at(-1))
console.log(frames.join(' '))
JS
)
  # shellcheck disable=SC2086
  "$OUT/work/stage" "$tmp/panels.json" "$src/Stage.metal" 720 $frames |
    ffmpeg -v error -nostdin -y -f rawvideo -pix_fmt bgra -s:v 1280x720 -i pipe:0 \
      -vf 'scale=960:540:flags=lanczos,tile=2x2' "$tmp/$id-%d.png"
  for sheet in "$tmp/$id-"*.png; do
    n=${sheet##*-}
    cwebp -quiet -q 81 -m 3 "$sheet" -o "$OUT/panels/$id/${n%.png}.webp"
  done
done

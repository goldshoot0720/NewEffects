#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
src=tools/metal-theater
out=${OUT:-"$HOME/Movies/NewEffects-Metal"}
edition=Metal
comment='NewEffects · C++ / Metal'
if [[ ${EDITION:-} == art ]]; then
  edition=圖片影片
  comment="NewEffects · C++ / Metal · $edition"
fi
mkdir -p "$out/work" "$out/成片" "$out/預覽"
bin="$out/work/stage"
compile() {
  xcrun clang++ -std=c++20 -O3 -Wall -fobjc-arc "$src/Renderer.mm" "$src/Show.cpp" \
    -o "$bin.tmp.$$" -framework Foundation -framework Metal -framework MetalKit -framework CoreGraphics -framework CoreText
  mv "$bin.tmp.$$" "$bin"
}

if [[ ! -x "$bin" ]]; then
  compile
else
  for f in "$src"/*.hpp "$src"/*.cpp "$src"/*.mm; do
    if [[ "$f" -nt "$bin" ]]; then
      compile
      break
    fi
  done
fi

render() {
  local id=$1
  shift
  local meta="$out/work/$id.json"
  if [[ $edition != Metal ]]; then meta="$out/work/$id-art.json"; fi
  local title width fps count audio
  IFS=$'\t' read -r title width fps count audio < <(node "$src/prepare.cjs" "$id" "$meta")
  local args=(-v error -nostdin -y -f rawvideo -pix_fmt bgra -s:v "${width}x1080" -r "$fps" -i pipe:0)
  if [[ $# -gt 0 ]]; then
    "$bin" "$meta" "$src/Stage.metal" 1080 "$@" | \
      ffmpeg "${args[@]}" -q:v 2 "$out/預覽/$id-%02d.jpg"
    return
  fi

  local tmp="$out/work/$id-$edition.mp4"
  local sound=(-i "theater/$id/sound.m4a" -c:a copy)
  local bitrate=8500k
  local suffix=
  if [[ ( "$id" == engagement || "$id" == yearbook-talk || "$id" == exam || "$id" == duet ) && -n "${DUB:-}" && "${DUB:-}" != zh-TW ]]; then suffix="-$DUB"; fi
  if [[ "$id" == engagement ]]; then
    sound=(-i "${audio:-theater/$id/sound.m4a}" -c:a copy)
    bitrate=4200k
  elif [[ -n "$suffix" || "$id" == duet ]]; then
    sound=(-i "$audio" -c:a copy)
  elif [[ -n "$audio" ]]; then
    sound=(-i "$audio" -c:a aac -b:a 224k)
    bitrate=5400k
    if [[ $edition != Metal ]]; then bitrate=4200k; fi
  fi
  "$bin" "$meta" "$src/Stage.metal" 1080 | \
    ffmpeg "${args[@]}" "${sound[@]}" -map 0:v -map 1:a \
      -vf 'scale=out_color_matrix=bt709:out_range=tv,format=nv12' \
      -c:v h264_videotoolbox -profile:v high -b:v "$bitrate" -g "$((fps*2))" \
      -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart \
      -metadata title="$title" -metadata comment="$comment" "$tmp"
  local actual
  actual=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 "$tmp")
  if [[ "$actual" != "$count" ]]; then
    echo "$id expected $count frames, got $actual" >&2
    return 1
  fi
  mv "$tmp" "$out/成片/$title-$edition$suffix.mp4"
}

if [[ ${1:-all} == all ]]; then
  for id in third-year gemini minimax agi duet lottery taipei penguin exam tori ika rap arcade engagement yearbook-talk wedding evolution bubu plumbing century yearbook prince legend; do render "$id"; done
else
  render "$@"
fi

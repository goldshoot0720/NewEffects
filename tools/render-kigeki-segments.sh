#!/bin/bash
# 分段渲染〈喜劇〉的歌詞 PV：每段渲染完立刻壓成小檔，刪掉原始片段，
# 最後再把六段接回一支完整影片。這台機器同時有多個 session 在渲染，
# 磁碟空間會被搶走，所以整支一次輸出常常寫到一半就爆磁碟。
set -e
cd /Users/feng33/Documents/NewEffects

SEG_DIR=.zwork/kigeki/seg
SMALL_DIR=.zwork/kigeki/small
mkdir -p "$SEG_DIR" "$SMALL_DIR"

SEGMENTS=("0 39" "39 78" "78 117" "117 156" "156 195" "195 231")

for pair in "${SEGMENTS[@]}"; do
  set -- $pair
  FROM=$1; TO=$2
  echo "=== 渲染 ${FROM}-${TO}s ==="
  node render-pv.mjs 250 --encoder h264_videotoolbox --from "$FROM" --to "$TO" --out "$SEG_DIR"
  SRC=$(ls -t "$SEG_DIR"/*.mp4 2>/dev/null | head -1)
  if [ -z "$SRC" ]; then echo "找不到 ${FROM}-${TO}s 的輸出"; exit 1; fi
  echo "=== 壓縮 ${SRC} ==="
  node tools/compress-pv.mjs --in "$SEG_DIR" --out "$SMALL_DIR" --max-mb 15
  rm -f "$SRC"
  df -h / | tail -1
done

echo "=== 合併六段 ==="
: > .zwork/kigeki/concat.txt
for f in $(ls "$SMALL_DIR"/*.mp4 | sort -t'(' -k2 -n); do
  echo "file '$PWD/$f'" >> .zwork/kigeki/concat.txt
done
cat .zwork/kigeki/concat.txt
ffmpeg -v error -y -f concat -safe 0 -i .zwork/kigeki/concat.txt -c copy -movflags +faststart "pv/kigeki PV.mp4"
ffprobe -v error -show_entries format=duration -of csv=p=0 "pv/kigeki PV.mp4"
ls -la "pv/kigeki PV.mp4"

#!/usr/bin/env python3
"""把〈パラダイスSOS〉的三位主唱（志田黒羽・可知白草・桃坂真理愛）排成一列合圖，
當歌詞 PV 的主視覺。

立繪沿用官方角色頁的透明原圖（assets/ref/osamake/*-full.png），
切圖已在 assets/ref/cast/osamake-1..3.png 與 cast.json 的 osamake 群裡。

用法：/usr/bin/python3 tools/build-osamake-sos-cover.py
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/osamake')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'paradise-sos-cover.png')
COVER_W, COVER_H = 960, 720

# cast.json 的 osamake 群順序：0 丸末晴、1 志田黒羽、2 可知白草、3 桃坂真理愛、4 甲斐哲彦。
# 合圖只放唱這首歌的三位。
ORDER = [1, 2, 3]


def main():
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)

    images, heads = [], []
    for idx in ORDER:
        meta = next(m for m in cast['osamake'] if m['file'] == f'osamake-{idx}.png')
        img = Image.open(os.path.join(OUT, meta['file'])).convert('RGBA')
        images.append(img)
        heads.append((meta['headX'], meta['headY']))

    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    cell = COVER_W // len(images)
    faces = []
    for i, img in enumerate(images):
        ratio = min((cell * 0.94) / img.width, (COVER_H * 0.94) / img.height)
        resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))),
                             Image.LANCZOS)
        cx = i * cell + (cell - resized.width) // 2
        cy = (COVER_H - resized.height) // 2
        canvas.alpha_composite(resized, (cx, cy))
        head_x, head_y = heads[i]
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])

    canvas.save(COVER)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""把「幼なじみが絶対に負けないラブコメ」四位主角排成 2×2 合圖，
當歌詞 PV 的主視覺（ED〈戦略的で予測不能なラブコメディのエンディング曲〉）。

立繪沿用官方角色頁的透明原圖（assets/ref/osamake/*-full.png），
切圖已在 assets/ref/cast/osamake-0..4.png 與 cast.json 的 osamake 群裡。

用法：python3 tools/build-osamake-ed-cover.py
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/osamake')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'ed-cover.png')
COVER_SIZE = 720

# cast.json 的 osamake 群順序：0 丸末晴、1 志田黒羽、2 可知白草、3 桃坂真理愛、4 甲斐哲彦。
# 合圖順序：兩位主唱（黒羽、白草）在上排，剩下兩位在下排。
ORDER = [1, 2, 3, 0]


def main():
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    members = {m['name']: m for m in cast['osamake']}

    images, heads = [], []
    for idx in ORDER:
        meta = next(m for m in cast['osamake'] if m['file'] == f'osamake-{idx}.png')
        img = Image.open(os.path.join(OUT, meta['file'])).convert('RGBA')
        images.append(img)
        heads.append((meta['headX'], meta['headY']))

    canvas = Image.new('RGBA', (COVER_SIZE, COVER_SIZE), (0, 0, 0, 0))
    cell = COVER_SIZE // 2
    faces = []
    for i, img in enumerate(images):
        ratio = min((cell * 0.94) / img.width, (cell * 0.94) / img.height)
        resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))),
                             Image.LANCZOS)
        cx = (i % 2) * cell + (cell - resized.width) // 2
        cy = (i // 2) * cell + (cell - resized.height) // 2
        canvas.alpha_composite(resized, (cx, cy))
        head_x, head_y = heads[i]
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])

    canvas.save(COVER)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')


if __name__ == '__main__':
    main()

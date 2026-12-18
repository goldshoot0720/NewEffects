#!/usr/bin/env python3
"""把「暗殺教室」的殺せんせー（Koro-sensei）官方立繪登錄進 cast.json 與頭像圖集。

立繪來源（官方網站角色頁的全身像，自帶 alpha）：
  https://www.ansatsu-anime.com/2014-2016/character/chara/img/chara1.png

3年E組五人的切圖由 tools/register-ansatsu-cast.py 處理，群組鍵是 ansatsu；
殺せんせー另外開一個單人群組 ansatsuKoro，這樣兩邊並行工作時不會互相覆寫
cast.json（pv.js 的 cast 清單可以同時引用不同群組）。

用法：/usr/bin/python3 tools/register-ansatsu-koro-cast.py
（需要 numpy、Pillow）
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/ansatsu')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
GROUP = 'ansatsuKoro'

NAME = '殺せんせー'
CV = '福山潤'
SRC = 'koro.png'


def head_anchor(arr):
    """頭髮區（上方 16%）不透明像素的平均 x、頭頂下 10.5%。"""
    alpha = arr[:, :, 3] >= 10
    rows = np.nonzero(alpha.any(axis=1))[0]
    top, bottom = int(rows.min()), int(rows.max())
    height = bottom - top + 1
    band = alpha[top:top + max(1, int(height * 0.16))]
    sel = np.nonzero(band)
    head_x = int(round(float(sel[1].mean()))) if len(sel[1]) else arr.shape[1] // 2
    head_y = top + int(round(height * 0.105))
    return head_x, head_y


def build_portraits(images, heads, base):
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
    need_rows = (base + len(images) + cols - 1) // cols
    if need_rows * tile > atlas.height:
        grown = Image.new('RGBA', (atlas.width, need_rows * tile), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    for i, img in enumerate(images):
        head_x, head_y = heads[i]
        size = min(img.width, int(round(img.height * 0.3)))
        left = max(0, min(img.width - size, int(round(head_x - size * 0.5))))
        top = max(0, min(img.height - size, int(round(head_y - size * 0.4))))
        face = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        atlas.alpha_composite(face, ((base + i) % cols * tile, (base + i) // cols * tile))
    atlas.save(atlas_path, 'WEBP', quality=88)
    return list(range(base, base + len(images)))


def main():
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    if GROUP in cast:
        print(f'cast.json 已有 {GROUP} 群，略過。')
        return
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    src = os.path.join(REF, SRC)
    arr = np.array(Image.open(src).convert('RGBA'))
    alpha = arr[:, :, 3] >= 10
    ys, xs = np.nonzero(alpha)
    pad = 6
    top = max(0, int(ys.min()) - pad)
    bottom = min(arr.shape[0] - 1, int(ys.max()) + pad)
    left = max(0, int(xs.min()) - pad)
    right = min(arr.shape[1] - 1, int(xs.max()) + pad)
    img = Image.fromarray(arr[top:bottom + 1, left:right + 1])
    file = 'ansatsu-koro.png'
    img.save(os.path.join(OUT, file))
    head_x, head_y = head_anchor(np.array(img))

    members = [{
        'name': NAME,
        'cv': CV,
        'sheet': f'ansatsu/{SRC}',
        'file': file,
        'intact': True,
        'w': img.width,
        'h': img.height,
        'headX': head_x,
        'headY': head_y,
        'source': [left, top],
    }]
    print(f'{file}  {img.width}x{img.height}  head=({head_x},{head_y})  {NAME}')

    portraits = build_portraits([img], [(head_x, head_y)], base)
    members[0]['portrait'] = portraits[0]
    print(f'→ portraits.webp：頭像 {portraits[0]}')

    cast[GROUP] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 {GROUP}')


if __name__ == '__main__':
    main()

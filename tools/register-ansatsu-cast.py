#!/usr/bin/env python3
"""把「暗殺教室」3年E組うた担五人的官方立繪切圖登錄進 cast.json 與頭像圖集。

官方原圖在 assets/ref/ansatsu/<key>.png（自帶 alpha），本檔只負責：

  1. 裁掉四周透明留白，輸出 assets/ref/cast/ansatsu-0..4.png（intact 站姿全身像）。
  2. 依 tools/cutout-ameagari.py 的算法算 headX／headY（頭髮區的平均 x、頭頂下 10.5%）。
  3. 把五張頭像接到 assets/ref/cast/portraits.webp 圖集的最後面。
  4. 在 assets/ref/cast/cast.json 登錄 ansatsu 群。

用法：python3 tools/register-ansatsu-cast.py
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

ORDER = ['nagisa', 'kaede', 'karuma', 'yuma', 'haruto']


def alpha_of(path):
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    return arr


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
    if 'ansatsu' in cast:
        print('cast.json 已有 ansatsu 群，略過。')
        return
    with open(os.path.join(REF, 'cast-meta.json'), encoding='utf-8') as f:
        meta = {m['key']: m for m in json.load(f)}

    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    images, heads, members = [], [], []
    for i, key in enumerate(ORDER):
        info = meta[key]
        src = os.path.join(REF, info['file'])
        arr = alpha_of(src)
        alpha = arr[:, :, 3] >= 10
        ys, xs = np.nonzero(alpha)
        top, bottom, left, right = int(ys.min()), int(ys.max()), int(xs.min()), int(xs.max())
        # 四周留一點餘白，避免切到衣服邊緣。
        pad = 4
        top = max(0, top - pad)
        bottom = min(arr.shape[0] - 1, bottom + pad)
        left = max(0, left - pad)
        right = min(arr.shape[1] - 1, right + pad)
        img = Image.fromarray(arr[top:bottom + 1, left:right + 1])
        file = f'ansatsu-{i}.png'
        img.save(os.path.join(OUT, file))
        head_x, head_y = head_anchor(np.array(img))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': info['name'],
            'cv': info['cv'],
            'sheet': f'ansatsu/{info["file"]}',
            'file': file,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
        })
        print(f'{file}  {img.width}x{img.height}  head=({head_x},{head_y})  {info["name"]}')

    portraits = build_portraits(images, heads, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['ansatsu'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 ansatsu {len(members)} 人')


if __name__ == '__main__':
    main()

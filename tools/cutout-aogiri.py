#!/usr/bin/env python3
"""あおぎり高校 音霊魂子・栗駒こまる的官方立繪切成角色圖，並登錄進 cast.json。

素材：assets/ref/aogiri/{tamako,komaru}-full.png
  官方成員頁的全全身立繪（https://www.aogirihighschool.com/members/otodama-tamako
  與 /members/kurikoma-komaru 的 img-01.png）。原圖是白底 PNG，先用
  tools/key-white-bg.py 的邊界連通填色去掉白底，被深色線稿包住的白襯衫與白襪不會被挖掉。

兩人就是《女神のカフェテラス》OP「運命共同体！」翻唱版的雙主唱。

步驟：
  1. 去白底、依 alpha 取最大連通塊（去掉離群的小碎點），再把透明邊界裁掉。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/aogiri-0..1.png。
  3. headX／headY 用 recut-cast.cjs 的算法（頭髮區的平均 x、頭頂下 10.5%），
     讓 pv.js 的臉部錨點與其他群一致。
  4. 把兩人排成並排的合圖 assets/ref/aogiri/cover.png（1600×720）當歌詞 PV 的主視覺。
  5. 在 assets/ref/cast/cast.json 登錄 aogiri 群，頭像寫進 portraits.webp。

用法：/usr/bin/python3 tools/cutout-aogiri.py
"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/aogiri')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# (來源檔, 切圖檔, 名字)
CHARS = [
    ('tamako-full.png', 'aogiri-0.png', '音霊魂子'),
    ('komaru-full.png', 'aogiri-1.png', '栗駒こまる'),
]

COVER = os.path.join(REF, 'cover.png')
COVER_W, COVER_H = 1600, 720
KEY_WHITE = os.path.join(ROOT, 'tools/key-white-bg.py')


def components(mask):
    """8 連結的連通成分（numpy 實作）。"""
    h, w = mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    current = 0
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or labels[y, x]:
                continue
            current += 1
            stack = [(y, x)]
            labels[y, x] = current
            while stack:
                cy, cx = stack.pop()
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dx, cx + dy
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not labels[ny, nx]:
                            labels[ny, nx] = current
                            stack.append((ny, nx))
    return labels, current


def cut(path):
    """去雜點、裁邊、補留白，並回傳 (PIL 影像, 裁切位置, 臉部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    alpha = arr[:, :, 3] >= 10
    labels, count = components(alpha)
    sizes = [(int((labels == i).sum()), i) for i in range(1, count + 1)]
    sizes.sort(reverse=True)
    keep = max(4, sizes[0][0] * 0.00002)
    ids = {i for n, i in sizes if n >= keep}
    mask = np.isin(labels, list(ids))

    ys, xs = np.nonzero(mask)
    minX, maxX = int(xs.min()), int(xs.max())
    minY, maxY = int(ys.min()), int(ys.max())
    height = maxY - minY + 1
    pad = max(5, int(np.ceil(height * 0.009)))
    left, top = minX - pad, minY - pad
    w = maxX - minX + 1 + 2 * pad
    h = height + 2 * pad

    out = np.zeros((h, w, 4), dtype=np.uint8)
    width = maxX - minX + 1
    src = arr[minY:maxY + 1, minX:maxX + 1]
    out[pad:pad + height, pad:pad + width] = src

    # 臉部錨點：頭髮區（上方 16%）不透明像素的平均 x。
    band = out[:max(1, int(height * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float((np.nonzero(sel)[1] + pad).mean()))) if sel.any() else w // 2
    head_y = int(round(height * 0.105)) + pad
    return Image.fromarray(out, 'RGBA'), (left, top), (head_x, head_y)


def build_cover(images, heads):
    """兩人並排排成 1600×720 的合圖，並回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    cell = COVER_W // len(images)
    faces = []
    for i, img in enumerate(images):
        ratio = min((cell * 0.92) / img.width, (COVER_H * 0.94) / img.height)
        resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))),
                             Image.LANCZOS)
        cx = i * cell + (cell - resized.width) // 2
        cy = COVER_H - resized.height
        canvas.alpha_composite(resized, (cx, cy))
        head_x, head_y = heads[i]
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, base):
    """把兩人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
    for i, img in enumerate(images):
        head_x, head_y = heads[i]
        span = 0.3
        size = min(img.width, int(round(img.height * span)))
        left = max(0, min(img.width - size, int(round(head_x - size * 0.5))))
        top = max(0, min(img.height - size, int(round(head_y - size * 0.4))))
        face = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        index = base + i
        atlas.alpha_composite(face, ((index % cols) * tile, (index // cols) * tile))
    atlas.save(atlas_path, 'WEBP', quality=88)
    return list(range(base, base + len(images)))


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    images, heads, members = [], [], []
    for src, dst, name in CHARS:
        source = os.path.join(REF, src)
        keyed = source.replace('.png', '-keyed.png')
        # 先把官方白底轉成真 alpha，再用最大連通塊取人物本體。
        subprocess.run([sys.executable, KEY_WHITE, source, keyed, '18'], check=True)
        img, (left, top), (head_x, head_y) = cut(keyed)
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'aogiri/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
        })
        print(f'{dst}  {img.width}x{img.height}  head=({head_x},{head_y})')

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')

    portraits = build_portraits(images, heads, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['aogiri'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 aogiri {len(members)} 人')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""TwinCrew（神宮寺小也香・牧野花）の官方立繪切成角色圖，並登錄進 cast.json。

素材：assets/ref/hachinai/37_jinguji_pc_a.png、38_makino_pc_a.png
  TV 動畫／遊戲《八月のシンデレラナイン》官方角色頁的全身制服立繪（有 alpha）。
  兩人就是專輯「ground no koe」裡翻唱〈全力少年〉的雙人組 TwinCrew：
  神宮寺小也香（CV 明坂聡美）與牧野花（CV 佳村はるか）。

步驟（與 tools/cutout-hachinai.py 相同）：
  1. 依 alpha 取最大連通塊（去掉離群的小碎點），再把透明邊界裁掉。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/twincrew-0..1.png。
  3. headX／headY 用 recut-cast.cjs 的算法（頭髮區的平均 x、頭頂下 10.5%）。
  4. 把兩人排成 720×720 的合圖 assets/ref/hachinai/twincrew-cover.png 當歌詞 PV 的封面。
  5. 在 assets/ref/cast/cast.json 登錄 twincrew 群。

用法：/usr/bin/python3 tools/cutout-twincrew.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/hachinai')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# (來源檔, 切圖檔, 名字, 聲優)
CHARS = [
    ('37_jinguji_pc_a.png', 'twincrew-0.png', '神宮寺小也香', '明坂聡美'),
    ('38_makino_pc_a.png', 'twincrew-1.png', '牧野花', '佳村はるか'),
]

COVER = os.path.join(REF, 'twincrew-cover.png')
COVER_SIZE = 720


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
                        ny, nx = cy + dy, cx + dx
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
    """兩人並排排成 720×720 的合圖，並回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_SIZE, COVER_SIZE), (0, 0, 0, 0))
    cell = COVER_SIZE // len(images)
    faces = []
    for i, img in enumerate(images):
        ratio = min((cell * 0.94) / img.width, (COVER_SIZE * 0.94) / img.height)
        resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))),
                             Image.LANCZOS)
        cx = i * cell + (cell - resized.width) // 2
        cy = (COVER_SIZE - resized.height) // 2
        canvas.alpha_composite(resized, (cx, cy))
        head_x, head_y = heads[i]
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
    return faces


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    images, heads, members = [], [], []
    for src, dst, name, cv in CHARS:
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'hachinai/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
            'cv': cv,
        })
        print(f'{dst}  {img.width}x{img.height}  head=({head_x},{head_y})  {name}')

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')

    cast['twincrew'] = members
    # cast.json 是共用的檔案（別的工作階段也會改），先寫暫存檔再置換。
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登錄 twincrew {len(members)} 人')


if __name__ == '__main__':
    main()

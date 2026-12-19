#!/usr/bin/env python3
"""《乙女ゲー世界はモブに厳しい世界です》（モブせか）官方立繪切成角色圖，並登錄進 cast.json。

素材：assets/ref/mobseka/{lion,olivia,angelica,marie,julkus,jilk,brad,luxion,kris}-full.png
  官方角色頁（https://mobseka.com/1st/character.html）的全身立繪，原本就帶 alpha。
  這首〈selfish〉是 TV 動畫 ED，主角是轉生成莫比角色的リオン，副歌唱的是自己的路。

步驟：
  1. 依 alpha 取最大連通塊（去掉離群的小碎點），再把透明邊界裁掉。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/mobseka-0..8.png。
  3. headX／headY 用 recut-cast.cjs 的算法（頭髮區的平均 x、頭頂下 10.5%），
     讓 pv.js 的臉部錨點與其他群一致。
  4. 把九人排成 3×3 的合圖 assets/ref/mobseka/cover.png（1080×1080）當歌詞 PV 的封面。
  5. 在 assets/ref/cast/cast.json 登錄 mobseka 群。

用法：python3 tools/cutout-mobseka.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/mobseka')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# (來源檔, 切圖檔, 名字, 聲優)
CHARS = [
    ('lion-full.png', 'mobseka-0.png', 'リオン・フォウ・バルトファルト', '大塚剛央'),
    ('olivia-full.png', 'mobseka-1.png', 'オリヴィア', '市ノ瀬加那'),
    ('angelica-full.png', 'mobseka-2.png', 'アンジェリカ・ラファ・レッドグレイブ', 'ファイルーズあい'),
    ('marie-full.png', 'mobseka-3.png', 'マリエ・フォウ・ラーファン', '佐倉綾音'),
    ('julius-full.png', 'mobseka-4.png', 'ユリウス・ラファ・ホルファート', '鈴村健一'),
    ('jilk-full.png', 'mobseka-5.png', 'ジルク・フィア・マーモリア', '鳥海浩輔'),
    ('brad-full.png', 'mobseka-6.png', 'ブラッド・フォウ・フィールド', '立花慎之介'),
    ('luxion-full.png', 'mobseka-7.png', 'ルクシオン', '石田彰'),
    ('kris-full.png', 'mobseka-8.png', 'クリス・フィア・アークライト', '遊佐浩二'),
]

COVER = os.path.join(REF, 'cover.png')
COVER_SIZE = 1080
COLS = 3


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
    """九人排成 3×3 的 1080×1080 合圖，並回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_SIZE, COVER_SIZE), (0, 0, 0, 0))
    cell = COVER_SIZE // COLS
    faces = []
    for i, img in enumerate(images):
        ratio = min((cell * 0.94) / img.width, (cell * 0.94) / img.height)
        resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))),
                             Image.LANCZOS)
        cx = (i % COLS) * cell + (cell - resized.width) // 2
        cy = (i // COLS) * cell + (cell - resized.height) // 2
        canvas.alpha_composite(resized, (cx, cy))
        head_x, head_y = heads[i]
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, indices):
    """把九人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。

    圖集滿了（每列 16 格）就把圖集加高，再寫入新的頭像。
    """
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
    rows = atlas.height // tile
    need = (max(indices) // cols) + 1
    if need > rows:
        grown = Image.new('RGBA', (atlas.width, need * tile), (0, 0, 0, 0))
        grown.alpha_composite(atlas, (0, 0))
        atlas = grown
        print(f'→ portraits.webp：圖集加高到 {atlas.width}×{atlas.height}')
    for img, (head_x, head_y), index in zip(images, heads, indices):
        span = 0.3
        size = min(img.width, int(round(img.height * span)))
        left = max(0, min(img.width - size, int(round(head_x - size * 0.5))))
        top = max(0, min(img.height - size, int(round(head_y - size * 0.4))))
        face = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        atlas.paste(face, ((index % cols) * tile, (index // cols) * tile))
    atlas.save(atlas_path, 'WEBP', quality=88)
    return list(indices)


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0
    # 已經登錄過 mobseka 群時沿用原來的頭像編號，只重畫那一格，
    # 不然每次重跑都會在圖集後面多留一排沒人用的頭像。
    old = {m['file']: m.get('portrait') for m in (cast.get('mobseka') or [])}
    slots = [old.get(dst) for _, dst, _, _ in CHARS]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]
    else:
        print(f'沿用既有的頭像編號 {slots[0]}–{slots[-1]}')

    images, heads = [], []
    members = []
    for (src, dst, name, cv), slot in zip(CHARS, slots):
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'mobseka/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
            'cv': cv,
        })
        print(f'{dst}  {img.width}x{img.height}  head=({head_x},{head_y})')

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')

    portraits = build_portraits(images, heads, slots)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['mobseka'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 mobseka {len(members)} 人')


if __name__ == '__main__':
    main()

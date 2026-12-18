#!/usr/bin/env python3
"""TVアニメ「女神のカフェテラス」官方角色頁的十二人立繪切成角色圖，並登錄 cast.json。

素材：assets/ref/goddess-cafe/NN-full.png
  官方角色頁（https://goddess-cafe.com/character）的全身立繪，原圖已含 alpha。
  編號沿用官方網站：01–07 是喫茶店「Familia」的人（粕壁隼、小野白菊、月島流星、
  鶴河秋水、鳳凰寺紅葉、幕澤桜花、粕壁幸子），08–12 是咖啡餐廳「Family」的人
  （高崎舞乙、千代田莉々歌、宗谷萌美、吉野碧流、ヴァレンティーナ吾妻）。

步驟：
  1. 依 alpha 取最大連通塊（去掉離群的小碎點），再把透明邊界裁掉。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/goddess-0..11.png。
  3. headX／headY 用 recut-cast.cjs 的算法（髮區的平均 x、頭頂下 10.5%），
     讓 pv.js 的臉部錨點與其他群一致。
  4. 十二人排成 1920×1080 的合圖 assets/ref/goddess-cafe/cover.png 當歌詞 PV 的主視覺。
  5. 把十二人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  6. 在 assets/ref/cast/cast.json 登錄 goddess 群。

用法：/usr/bin/python3 tools/cutout-goddess.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/goddess-cafe')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# (來源檔, 切圖檔, 名字, 聲優)
CHARS = [
    ('01-full.png', 'goddess-0.png', '粕壁隼', '水中雅章'),
    ('02-full.png', 'goddess-1.png', '小野白菊', '和氣あず未'),
    ('03-full.png', 'goddess-2.png', '月島流星', '山根綺'),
    ('04-full.png', 'goddess-3.png', '鶴河秋水', '鈴代紗弓'),
    ('05-full.png', 'goddess-4.png', '鳳凰寺紅葉', '瀬戸麻沙美'),
    ('06-full.png', 'goddess-5.png', '幕澤桜花', '青木瑠璃子'),
    ('07-full.png', 'goddess-6.png', '粕壁幸子', '伊倉一恵'),
    ('08-full.png', 'goddess-7.png', '高崎舞乙', '高橋李依'),
    ('09-full.png', 'goddess-8.png', '千代田莉々歌', '竹達彩奈'),
    ('10-full.png', 'goddess-9.png', '宗谷萌美', '上田麗奈'),
    ('11-full.png', 'goddess-10.png', '吉野碧流', '花澤香菜'),
    ('12-full.png', 'goddess-11.png', 'ヴァレンティーナ吾妻', '芹澤優'),
]

COVER = os.path.join(REF, 'cover.png')
COVER_W, COVER_H = 1920, 1080
COVER_MARGIN = 24
COLS = 6


def cut(path):
    """去雜點、裁邊、補留白，並回傳 (PIL 影像, 裁切位置, 臉部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    alpha = arr[:, :, 3] >= 10
    labels, count = ndimage.label(alpha, structure=np.ones((3, 3), int))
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

    # 臉部錨點：髮區（上方 16%）不透明像素的平均 x。
    band = out[:max(1, int(height * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float((np.nonzero(sel)[1] + pad).mean()))) if sel.any() else w // 2
    head_y = int(round(height * 0.105)) + pad
    return Image.fromarray(out), (left, top), (head_x, head_y)


def build_cover(images, heads):
    """十二人排成 1920×1080 的合圖（兩排各六人），腳踩同一條底線，並回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    cell_w = COVER_W // COLS
    cell_h = COVER_H // 2
    faces = []
    for i, img in enumerate(images):
        ratio = min((cell_w * 0.94) / img.width, (cell_h - COVER_MARGIN) / img.height)
        resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))),
                             Image.LANCZOS)
        cx = (i % COLS) * cell_w + (cell_w - resized.width) // 2
        cy = (i // COLS) * cell_h + cell_h - COVER_MARGIN - resized.height
        canvas.alpha_composite(resized, (cx, cy))
        head_x, head_y = heads[i]
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, indices):
    """把十二人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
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
    # 已經登錄過 goddess 群時沿用原來的頭像編號，只重畫那一格，
    # 不然每次重跑都會在圖集後面多留一排沒人用的頭像。
    old = {m['file']: m.get('portrait') for m in (cast.get('goddess') or [])}
    slots = [old.get(dst) for dst in [c[1] for c in CHARS]]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads = [], []
    members = []
    for src, dst, name, cv in CHARS:
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'goddess-cafe/' + src,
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

    portraits = build_portraits(images, heads, slots)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['goddess'] = members
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登錄 goddess {len(members)} 人')


if __name__ == '__main__':
    main()

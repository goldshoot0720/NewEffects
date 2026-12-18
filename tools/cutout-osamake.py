#!/usr/bin/env python3
"""TVアニメ「幼なじみが絶対に負けないラブコメ」官方角色页的五人立绘切成角色图，并登录 cast.json。

素材：assets/ref/osamake/*-full.png
  官方角色页（https://osamake.com/character.html）的全身立绘，原图已含 alpha。
  五人就是 OP〈Chance! & Revenge!〉的主视觉：丸末晴・志田黒羽・可知白草・桃坂真理愛・甲斐哲彦。

步骤：
  1. 依 alpha 取最大连通块（去掉离群的小碎点），再把透明边界裁掉。
  2. 补上与 tools/recut-cast.cjs 相同的留白，输出 assets/ref/cast/osamake-0..4.png。
  3. headX／headY 用 recut-cast.cjs 的算法（发区的平均 x、头顶下 10.5%），
     让 pv.js 的脸部锚点与其他群一致。
  4. 五人并排成 1600×720 的合图 assets/ref/osamake/cover.png 当歌词 PV 的主视觉。
  5. 把五人的头部裁成 96×96 头像，接到 cast/portraits.webp 图集的最后面。
  6. 在 assets/ref/cast/cast.json 登录 osamake 群。

用法：python3 tools/cutout-osamake.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/osamake')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# (来源档, 切图档, 名字, 声优)
CHARS = [
    ('maru-sueharu-full.png', 'osamake-0.png', '丸末晴', '松岡禎丞'),
    ('shida-kuroha-full.png', 'osamake-1.png', '志田黒羽', '水瀬いのり'),
    ('kachi-shiokusa-full.png', 'osamake-2.png', '可知白草', '佐倉綾音'),
    ('momosaka-maria-full.png', 'osamake-3.png', '桃坂真理愛', '大西沙織'),
    ('kai-tetsuhiko-full.png', 'osamake-4.png', '甲斐哲彦', '島﨑信長'),
]

COVER = os.path.join(REF, 'cover.png')
COVER_W, COVER_H = 1600, 720
COVER_MARGIN = 18


def cut(path):
    """去杂点、裁边、补留白，并回传 (PIL 影像, 裁切位置, 脸部锚点)。"""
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

    # 脸部锚点：发区（上方 16%）不透明像素的平均 x。
    band = out[:max(1, int(height * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float((np.nonzero(sel)[1] + pad).mean()))) if sel.any() else w // 2
    head_y = int(round(height * 0.105)) + pad
    return Image.fromarray(out), (left, top), (head_x, head_y)


def build_cover(images, heads):
    """五人并排成 1600×720 的合图，脚踩同一条底线，并回传每人的脸部座标。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    cell = COVER_W // len(images)
    faces = []
    for i, img in enumerate(images):
        ratio = min((cell * 0.94) / img.width, (COVER_H - COVER_MARGIN * 2) / img.height)
        resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))),
                             Image.LANCZOS)
        cx = i * cell + (cell - resized.width) // 2
        cy = COVER_H - COVER_MARGIN - resized.height
        canvas.alpha_composite(resized, (cx, cy))
        head_x, head_y = heads[i]
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, indices):
    """把五人的头部裁成 96×96 头像，写进 cast/portraits.webp 图集里指定的那几格。"""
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
    # 已经登记过 osamake 群时沿用原来的头像编号，只重画那一格，
    # 不然每次重跑都会在图集后面多留一排没人用的头像。
    old = {m['file']: m.get('portrait') for m in (cast.get('osamake') or [])}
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
            'sheet': 'osamake/' + src,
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
    print(f'→ portraits.webp：头像 {portraits[0]}–{portraits[-1]}')

    cast['osamake'] = members
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登录 osamake {len(members)} 人')


if __name__ == '__main__':
    main()

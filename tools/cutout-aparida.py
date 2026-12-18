#!/usr/bin/env python3
"""TVアニメ「Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。」（エパリダ）
官方立繪切成角色圖，並登錄進 cast.json。

素材：assets/ref/aparida/<slug>-full.png
  官方角色頁（https://www.arank-party-ridatsu-official.com/character/）的全身立繪，
  原圖自帶 alpha。下載方式見 tools/fetch-aparida.mjs。
  十人就是第2部 ED〈MIRROR〉的主視覺：ED 當擔當的ニーベルン站在中間，
  圍著《クローバー》的三人與周圍的同伴。

步驟：
  1. 依 alpha 取最大連通塊（去掉離群的小碎點），再把透明邊界裁掉。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/aparida-0..9.png。
  3. headX／headY 用 recut-cast.cjs 的算法（髮區的平均 x、頭頂下 10.5%），
     讓 pv.js 的臉部錨點與其他群一致。
  4. 把十人排成兩排的舞台合照 assets/ref/aparida/cover.png（1920×1080）當歌詞 PV 的主視覺。
  5. 把十人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  6. 在 assets/ref/cast/cast.json 登錄 aparida 群。

用法：python3 tools/cutout-aparida.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/aparida')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

COVER = os.path.join(REF, 'cover.png')
COVER_W, COVER_H = 1920, 1080

# (來源檔, 切圖檔, 名字, 聲優)
CHARS = [
    ('niberune-full.png', 'aparida-0.png', 'ニーベルン', '田中有紀'),
    ('marina-full.png', 'aparida-1.png', 'マリナ', '伊南羽桜'),
    ('silk-full.png', 'aparida-2.png', 'シルク', '川井田夏海'),
    ('rain-full.png', 'aparida-3.png', 'レイン', '稗田寧々'),
    ('yuke-full.png', 'aparida-4.png', 'ユーク', '峯田大夢'),
    ('nene-full.png', 'aparida-5.png', 'ネネ', '指出毬亜'),
    ('simon-full.png', 'aparida-6.png', 'サイモン', '中島ヨシキ'),
    ('jamie-full.png', 'aparida-7.png', 'ジェミー', 'M・A・O'),
    ('camilla-full.png', 'aparida-8.png', 'カミラ', '南條愛乃'),
    ('barry-full.png', 'aparida-9.png', 'バリー', '世界（EXILE/FANTASTICS）'),
]


def cut(path):
    """去雜點、裁邊、補留白，並回傳 (PIL 影像, 裁切位置, 臉部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    alpha = arr[:, :, 3] >= 10
    labels, count = _components(alpha)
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
    return Image.fromarray(out, 'RGBA'), (left, top), (head_x, head_y)


def _components(mask):
    """8 連通的連通成分（numpy 實作）。"""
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


def build_cover(images, heads):
    """十人排成兩排的迷宮舞台合照，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 255))
    bg = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 255))
    dr = ImageDraw.Draw(bg)
    # 夜空 → 迷宮的紫霧 → 石板地面
    for y in range(COVER_H):
        k = y / COVER_H
        if k < .56:
            u = k / .56
            col = (int(12 + 34 * u), int(14 + 26 * u), int(38 + 54 * u))
        elif k < .80:
            u = (k - .56) / .24
            col = (int(46 + 58 * u), int(40 + 34 * u), int(92 + 34 * u))
        else:
            u = (k - .80) / .20
            col = (int(104 + 46 * u), int(74 + 30 * u), int(126 - 26 * u))
        dr.line([(0, y), (COVER_W, y)], fill=col)
    # 中央的暖光（鏡子的意象）
    glow = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([COVER_W * .30, COVER_H * .18, COVER_W * .70, COVER_H * .86],
               fill=(255, 214, 170, 78))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    bg = Image.alpha_composite(bg, glow)
    # 星屑
    stars = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    for i in range(200):
        x = (i * 977) % COVER_W
        y = (i * 613) % int(COVER_H * .56)
        r = 1 + (i % 3)
        sd.ellipse([x - r, y - r, x + r, y + r], fill=(255, 246, 226, 110 + (i % 5) * 26))
    bg = Image.alpha_composite(bg, stars)
    canvas.alpha_composite(bg)

    # 兩排：後排五人（ヤを大きく）、前排五人（主角位在中央）。
    rows = [list(range(5, 10)), list(range(0, 5))]
    row_h = [430, 620]
    row_base = [660, COVER_H - 12]
    faces = [None] * len(images)
    for ids, hmax, base in zip(rows, row_h, row_base):
        cell = COVER_W / len(ids)
        for pos, mi in enumerate(ids):
            img = images[mi]
            scale = min(cell * 1.25 / img.width, hmax / img.height)
            w = max(1, int(img.width * scale))
            h = max(1, int(img.height * scale))
            resized = img.resize((w, h), Image.LANCZOS)
            x = int(pos * cell + (cell - w) / 2)
            y = int(base - h)
            canvas.alpha_composite(resized, (x, y))
            hx, hy = heads[mi]
            faces[mi] = [x + int(hx * scale), y + int(hy * scale)]
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, base):
    """把每人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面（不夠就長高）。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
    need = base + len(images)
    rows = max(atlas.height // tile, (need + cols - 1) // cols)
    if rows * tile > atlas.height:
        grown = Image.new('RGBA', (atlas.width, rows * tile), (0, 0, 0, 0))
        grown.alpha_composite(atlas, (0, 0))
        atlas = grown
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
    # 已經登錄過 aparida 群時沿用原來的頭像編號，只重畫那一格。
    old = {m['file']: m.get('portrait') for m in (cast.get('aparida') or [])}
    slots = [old.get(dst) for dst in [c[1] for c in CHARS]]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for src, dst, name, cv in CHARS:
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'aparida/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
            'cv': cv,
        })
        print(f'{dst}  {name}  {img.width}x{img.height}  head=({head_x},{head_y})  {cv}')

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')
    with open(os.path.join(REF, 'faces.json'), 'w', encoding='utf-8') as f:
        json.dump(faces, f, ensure_ascii=False)
        f.write('\n')

    portraits = build_portraits(images, heads, slots)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['aparida'] = members
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登錄 aparida {len(members)} 人')


if __name__ == '__main__':
    main()

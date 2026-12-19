#!/usr/bin/env python3
"""少女☆歌劇 レヴュースタァライト -Re LIVE-（スタリラ）官方立繪切成角色圖，並登錄進 cast.json。

素材：assets/ref/revue/<slug>-full.png
  官方角色頁（https://revuestarlight.bushimo.jp/character/）的「レヴュー衣装」全身立繪，
  原圖自帶 alpha。下載方式見 tools/fetch-revue.mjs。
  三十三人就是 TV 動畫版 OP〈星のダイアローグ〉裡輪流登場的全員。

步驟：
  1. 依 alpha 取最大連通塊（去掉離群的小碎點），再把透明邊界裁掉。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/revue-0..32.png。
  3. headX／headY 用 recut-cast.cjs 的算法（頭髮區的平均 x、頭頂下 10.5%），
     讓 pv.js 的臉部錨點與其他群一致。
  4. 把三十三人排成四排的舞台合照 assets/ref/revue/cover.png（1920×1080）當歌詞 PV 的主視覺。
  5. 在 assets/ref/cast/cast.json 登錄 revue 群。

用法：python3 tools/cutout-revue.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/revue')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

COVER = os.path.join(REF, 'cover.png')
COVER_W, COVER_H = 1920, 1080

# 各校的名牌色（依官方校色系：聖翔紅、凛明館藍、フロンティア綠、
# シークフェルト紫金、青嵐青、える金）。
SCHOOL_COLORS = {
    'seisho':    ['#c8202f', '#e24a52', '#a31726', '#ef6f72', '#8d1220'],
    'rinmeikan': ['#2f5fa8', '#4b86d8', '#1d3c70', '#6fa3e0', '#16305c'],
    'frontier':  ['#3f9e6a', '#63c48c', '#256a46', '#7fd6a8', '#1c5237'],
    'seekfelt':  ['#8a5cd6', '#b48ae8', '#5d3aa0', '#d4b24a', '#6f45b8'],
    'special':   ['#e8b84a', '#2f9fa8', '#5fd0d8', '#1c6b72', '#f0d060'],
    'seiran':    ['#2f9fa8', '#5fd0d8', '#1c6b72'],
}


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


def build_cover(members, images, heads):
    """三十三人排成四排的舞台合照，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 255))
    bg = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 255))
    dr = ImageDraw.Draw(bg)
    # 夜空 → 紅幕 → 舞台地板
    for y in range(COVER_H):
        k = y / COVER_H
        if k < .58:
            u = k / .58
            col = (int(18 + 88 * u), int(10 + 26 * u), int(46 + 34 * u))
        elif k < .82:
            u = (k - .58) / .24
            col = (int(106 + 96 * u), int(26 + 40 * u), int(80 + 30 * u))
        else:
            u = (k - .82) / .18
            col = (int(202 + 36 * u), int(66 + 44 * u), int(110 - 40 * u))
        dr.line([(0, y), (COVER_W, y)], fill=col)
    # 中央舞台光
    glow = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([COVER_W * .18, COVER_H * .30, COVER_W * .82, COVER_H * 1.25],
               fill=(255, 208, 120, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(140))
    bg = Image.alpha_composite(bg, glow)
    # 星屑
    stars = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    for i in range(220):
        x = (i * 977) % COVER_W
        y = (i * 613) % int(COVER_H * .62)
        r = 1 + (i % 3)
        sd.ellipse([x - r, y - r, x + r, y + r], fill=(255, 244, 214, 120 + (i % 5) * 24))
    bg = Image.alpha_composite(bg, stars)
    canvas.alpha_composite(bg)

    # 四排：聖翔九人在最前排，其餘三校由後往前排。
    # 由後往前畫（最後一排先畫），前面的人才會擋住後排，像真的站在舞台上。
    rows = [list(range(25, 33)), list(range(17, 25)), list(range(9, 17)), list(range(0, 9))]
    row_h = [400, 465, 545, 640]           # 前排最高，往後依序縮小
    row_base = [552, 700, 872, COVER_H - 14]
    faces = [None] * len(members)
    for row, (ids, hmax, base) in enumerate(zip(rows, row_h, row_base)):
        cell = COVER_W / len(ids)
        for pos, mi in enumerate(ids):
            img = images[mi]
            scale = min(cell * 1.22 / img.width, hmax / img.height)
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

    meta = json.load(open(os.path.join(REF, 'cast-meta.json'), encoding='utf-8'))
    images, heads, members = [], [], []
    color_used = {}
    for i, m in enumerate(meta):
        src = f"{m['slug']}-full.png"
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        dst = f"revue-{i}.png"
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        palette = SCHOOL_COLORS.get(m['school'], ['#c8202f'])
        used = color_used.get(m['school'], 0)
        color_used[m['school']] = used + 1
        members.append({
            'name': m['name'],
            'sheet': 'revue/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
            'cv': m['cv'],
        })
        print(f'{dst}  {m["name"]}  {img.width}x{img.height}  head=({head_x},{head_y})  {m["cv"]}')

    faces = build_cover(members, images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={len(faces)}')
    with open(os.path.join(REF, 'faces.json'), 'w', encoding='utf-8') as f:
        json.dump(faces, f, ensure_ascii=False)
        f.write('\n')

    portraits = build_portraits(images, heads, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['revue'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 revue {len(members)} 人')

    # 名牌色一併輸出，供 pv.js 的 cast 陣列使用（同一校依序循環該校色系）。
    colors = []
    counters = {}
    for m in meta:
        palette = SCHOOL_COLORS.get(m['school'], ['#c8202f'])
        k = counters.get(m['school'], 0)
        counters[m['school']] = k + 1
        colors.append(palette[k % len(palette)])
    with open(os.path.join(REF, 'colors.json'), 'w', encoding='utf-8') as f:
        json.dump(colors, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()

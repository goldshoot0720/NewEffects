#!/usr/bin/env python3
"""OVA『こえでおしごと！』的三位歌手切成角色圖，並登錄 cast.json。

素材：
  assets/ref/koe/art/1295589841_1_1.jpg
      官方角色設定畫（Studio五組官方網站／アニメイトタイムズ 2011-01-21 刊載）。
      橫排三人，官方圖說寫「（左から）青柳柑奈、牧野小鳥、能家葉月」，
      穿的是體操服版。這張圖就是三位主唱（高島南高校こえごとがーるず）的官方設定畫。
      已用 tools/vision-cutout.swift --instances 切成三張：
        set-cut-0 = 能家葉月（金髮）
        set-cut-1 = 青柳柑奈（茶髮）
        set-cut-2 = 牧野小鳥（黑髮雙馬尾）
  assets/ref/koe/cover.jpg
      單曲封面（使用者提供），歌詞 PV 的主視覺（pv.js 的 ARTS.koeKv）。

步驟：
  1. 依 alpha 裁掉透明邊界，補上與 tools/recut-cast.cjs 相同的留白，
     輸出 assets/ref/cast/koe-0..2.png（整張畫，intact）。
  2. headX／headY 用 recut-cast.cjs 的算法（髮區的平均 x、頭頂下 10.5%）。
  3. 三人排成 1920×1080 的合圖 assets/ref/koe/group.png 當人物 PV 的合照。
  4. 把三人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  5. 在 assets/ref/cast/cast.json 登錄 koe 群。

用法：/usr/bin/python3 tools/cutout-koe.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/koe')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
GROUP = os.path.join(REF, 'group.png')

# (切圖檔, 名字, 聲優, 站位)　名字用官方設定畫的寫法，姓名之間不空格。
CHARS = [
    ('set-cut-1.png', '青柳柑奈', 'MAKO', 'center'),
    ('set-cut-2.png', '牧野小鳥', '島形麻衣奈', 'left'),
    ('set-cut-0.png', '能家葉月', '長妻樹里', 'right'),
]

COVER_W, COVER_H = 1920, 1080
FIG_H = 760          # 三人身高
BASE = 1040          # 腳底線


def cut(path):
    """依 alpha 裁掉透明邊界並補留白，回傳 (影像, 裁切位置, 臉部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    mask = arr[:, :, 3] >= 10
    ys, xs = np.nonzero(mask)
    if not len(ys):
        raise RuntimeError(f'找不到人物：{path}')
    min_x, max_x = int(xs.min()), int(xs.max())
    min_y, max_y = int(ys.min()), int(ys.max())
    h = max_y - min_y
    pad = max(5, int(np.ceil(h * 0.009)))
    left, top = min_x - pad, min_y - pad
    w = max_x - min_x + 1 + 2 * pad
    out_h = h + 2 * pad

    out = np.zeros((out_h, w, 4), dtype=np.uint8)
    src = arr[min_y:max_y + 1, min_x:max_x + 1]
    out[pad:pad + src.shape[0], pad:pad + src.shape[1]] = src

    # 臉部錨點：髮區（上方 16%）不透明像素的平均 x，頭頂下 10.5%。
    band = out[:max(1, int(h * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float((np.nonzero(sel)[1] + pad).mean()))) if sel.any() else w // 2
    head_y = int(round(h * 0.105)) + pad
    return Image.fromarray(out), (left, top), (head_x, head_y)


def build_cover(images, heads):
    """三人排成合圖，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    # 夜色轉成單曲封面的粉白：三個人站在柔光裡。
    sky = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        t = y / (COVER_H - 1)
        if t < .58:
            u = t / .58
            top = np.array([12, 14, 38])
            mid = np.array([64, 42, 88])
            col = top + (mid - top) * u
        else:
            u = (t - .58) / .42
            mid = np.array([64, 42, 88])
            warm = np.array([246, 206, 214])
            col = mid + (warm - mid) * u
        sky[y, :, :3] = col.astype(np.uint8)
        sky[y, :, 3] = 255
    canvas.alpha_composite(Image.fromarray(sky, 'RGBA'))

    # 中央柔光
    glow = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        for x in range(COVER_W):
            dx = (x - COVER_W * .5) / (COVER_W * .42)
            dy = (y - COVER_H * .40) / (COVER_H * .42)
            v = max(0.0, 1.0 - (dx * dx + dy * dy)) ** 2
            glow[y, x, 0] = 255
            glow[y, x, 1] = 216
            glow[y, x, 2] = 226
            glow[y, x, 3] = int(150 * v)
    canvas.alpha_composite(Image.fromarray(glow, 'RGBA'))

    slots = {'left': 560, 'center': COVER_W // 2, 'right': COVER_W - 560}
    faces = []
    for img, (head_x, head_y), (_, _, _, slot) in zip(images, heads, CHARS):
        ratio = FIG_H / img.height
        w = max(1, int(img.width * ratio))
        h = max(1, int(img.height * ratio))
        resized = img.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=3))
        cx = int(slots[slot] - w / 2)
        cy = int(BASE - h)
        canvas.alpha_composite(resized, (cx, cy))
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(GROUP)
    return faces


def build_portraits(images, heads, indices):
    """把三人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile, cols = 96, 16
    need = (max(indices) // cols + 1) * tile
    if need > atlas.height:
        grown = Image.new('RGBA', (atlas.width, need), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    for img, (head_x, head_y), index in zip(images, heads, indices):
        size = min(img.width, int(round(img.height * .22)))
        left = max(0, min(img.width - size, int(round(head_x - size * .5))))
        top = max(0, min(img.height - size, int(round(head_y - size * .35))))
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
    old = {m['file']: m.get('portrait') for m in (cast.get('koe') or [])}
    slots = [old.get(f'koe-{i}.png') for i in range(len(CHARS))]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for i, (src, name, cv, slot) in enumerate(CHARS):
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, 'art', src))
        dst = f'koe-{i}.png'
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'koe/art/' + src,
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
    print(f'→ {os.path.relpath(GROUP, ROOT)}  faces={faces}')

    portraits = build_portraits(images, heads, slots)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['koe'] = members
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登錄 koe {len(members)} 人')


if __name__ == '__main__':
    main()

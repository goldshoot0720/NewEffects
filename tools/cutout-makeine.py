#!/usr/bin/env python3
"""TVアニメ『負けヒロインが多すぎる！』官方角色立繪切成角色圖，並登錄 cast.json。

素材：assets/ref/makeine/img_mainNN.png（官方角色頁，透明 PNG 全身立繪，386×1135）
  這次只取三位女主角：八奈見杏菜、焼塩檸檬、小鞠知花。

步驟：
  1. 立繪依 alpha 裁掉透明邊界，補上與 tools/cutout-hyouka.py 相同的留白，
     輸出 assets/ref/cast/makeine-0..2.png（整張畫，intact）。
  2. headX／headY 用同樣的算法（髮區的平均 x、頭頂下 10.5%）。
  3. 三人排成 1920×1080 的合圖 assets/ref/makeine/group.png 當歌詞 PV 的主視覺：
     主角燒塩檸檬站中間，另外兩人分站兩側；背景是青空與加油應援的青草地。
  4. 把三人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  5. 在 assets/ref/cast/cast.json 登錄 makeine 群。

用法：/usr/bin/python3 tools/cutout-makeine.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/makeine')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'group.png')

# (原始檔, 名字, 聲優, 合圖位置)　名字用官方設定頁的寫法，姓名之間不空格。
CHARS = [
    ('img_main02.png', '八奈見杏菜', '遠野ひかる', 'left'),
    ('img_main03.png', '焼塩檸檬', '若山詩音', 'center'),
    ('img_main04.png', '小鞠知花', '寺澤百花', 'right'),
]

COVER_W, COVER_H = 1920, 1080
# 中央站中間（燒塩檸檬是主唱），左右兩人退到後排、站位稍外。
SLOTS = {
    'left': {'x': 470, 'height': 790, 'base': 1020},
    'center': {'x': 960, 'height': 900, 'base': 1045},
    'right': {'x': 1450, 'height': 790, 'base': 1020},
}


def cut(path):
    """裁掉透明邊界並補留白，回傳 (影像, 裁切位置, 臉部錨點)。"""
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
    """三人站成合圖，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    # 青空往下轉成加油應援的青草地，底部留一條深一點的草地收邊。
    sky = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        t = y / (COVER_H - 1)
        if t < .60:
            u = t / .60
            top = np.array([126, 196, 236])
            mid = np.array([238, 250, 255])
            col = top + (mid - top) * u
        else:
            u = (t - .60) / .40
            mid = np.array([238, 250, 255])
            warm = np.array([150, 205, 74])
            col = mid + (warm - mid) * u
        sky[y, :, :3] = col.astype(np.uint8)
        sky[y, :, 3] = 255
    canvas.alpha_composite(Image.fromarray(sky))

    # 頂端的柔光，讓主角從天空裡浮出來。
    glow = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    g = glow.load()
    for y in range(0, COVER_H, 4):
        for x in range(0, COVER_W, 4):
            d = ((x - 960) / 760) ** 2 + ((y - 250) / 520) ** 2
            a = int(max(0, 1 - d) * 120)
            if a:
                for dy in range(4):
                    for dx in range(4):
                        if x + dx < COVER_W and y + dy < COVER_H:
                            g[x + dx, y + dy] = (255, 255, 255, a)
    canvas.alpha_composite(glow)

    faces = []
    for index, (_src, _name, _cv, place) in enumerate(CHARS):
        img, (head_x, head_y) = images[index], heads[index]
        slot = SLOTS[place]
        ratio = slot['height'] / img.height
        w = max(1, int(img.width * ratio))
        h = max(1, int(img.height * ratio))
        resized = img.resize((w, h), Image.LANCZOS)
        cx = int(slot['x'] - w / 2)
        cy = int(slot['base'] - h)
        canvas.alpha_composite(resized, (cx, cy))
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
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
        size = min(img.width, int(round(img.height * .3)))
        left = max(0, min(img.width - size, int(round(head_x - size * .5))))
        top = max(0, min(img.height - size, int(round(head_y - size * .4))))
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
    old = {m['file']: m.get('portrait') for m in (cast.get('makeine') or [])}
    slots = [old.get(f'makeine-{i}.png') for i in range(len(CHARS))]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for i, (src, name, cv, _place) in enumerate(CHARS):
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        dst = f'makeine-{i}.png'
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'cv': cv,
            'sheet': 'makeine/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
        })
        print(f'{dst}  {img.width}x{img.height}  head=({head_x},{head_y})  {name}')

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')

    portraits = build_portraits(images, heads, slots)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['makeine'] = members
    tmp_manifest = MANIFEST + '.tmp'
    with open(tmp_manifest, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp_manifest, MANIFEST)
    print(f'→ cast.json：登錄 makeine {len(members)} 人')


if __name__ == '__main__':
    main()

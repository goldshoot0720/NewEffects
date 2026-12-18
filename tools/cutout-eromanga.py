#!/usr/bin/env python3
"""TVアニメ『エロマンガ先生』官方角色立繪切成角色圖，並登錄 cast.json。

素材：assets/ref/eromanga/chara_01.png ～ chara_06.png
  官方角色頁 https://eromanga-sensei.com/character/ 的立繪原圖已含 alpha
  （400×917），單一人物全身像，可以直接裁切。

步驟：
  1. 依 alpha 裁掉透明邊界，補上與 tools/recut-cast.cjs 相同的留白，
     輸出 assets/ref/cast/eromanga-0..5.png（整張畫，intact）。
  2. headX／headY 用 recut-cast.cjs 的算法（髮區的平均 x、頭頂下 10.5%）。
  3. 六人排成 1920×1080 的合圖 assets/ref/eromanga/group.png 當歌詞 PV 的主視覺。
  4. 把六人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  5. 在 assets/ref/cast/cast.json 登錄 eromanga 群。

用法：/usr/bin/python3 tools/cutout-eromanga.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/eromanga')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'group.png')

# (key, 官方檔名, 名字, 聲優, 排版列, 排版位)
# 名字依官方角色頁寫法，姓名之間不空格。
CHARS = [
    ('masamune', 'chara_01.png', '和泉正宗',   '松岡禎丞', 'front', 0),
    ('sagiri',   'chara_02.png', '和泉紗霧',   '藤田茜',   'front', 1),
    ('elf',      'chara_03.png', '山田エルフ', '高橋未奈美', 'back',  0),
    ('muramasa', 'chara_04.png', '千寿ムラマサ', '大西沙織', 'back',  1),
    ('megumi',   'chara_05.png', '神野めぐみ', '木戸衣吹', 'back',  2),
    ('tomoe',    'chara_06.png', '高砂智恵',   '石川由依', 'front', 2),
]

COVER_W, COVER_H = 1920, 1080
BACK_H, FRONT_H = 520, 660
BACK_BASE, FRONT_BASE = 730, 1040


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
    """六人排成兩排合圖，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    # 紗霧房間的夜：上方深紫，往下轉成窗邊的暖粉。
    sky = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        t = y / (COVER_H - 1)
        if t < .55:
            u = t / .55
            top = np.array([26, 16, 48])
            mid = np.array([58, 32, 84])
            col = top + (mid - top) * u
        else:
            u = (t - .55) / .45
            mid = np.array([58, 32, 84])
            warm = np.array([212, 138, 158])
            col = mid + (warm - mid) * u
        sky[y, :, :3] = col.astype(np.uint8)
        sky[y, :, 3] = 255
    canvas.alpha_composite(Image.fromarray(sky))
    # 書桌前的一盞暖燈
    lamp = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    for r, a in ((320, 10), (250, 16), (180, 26), (120, 40)):
        glow = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
        for y in range(COVER_H):
            for x in range(COVER_W):
                dx, dy = x - 1490, y - 250
                if dx * dx + dy * dy < r * r:
                    glow.putpixel((x, y), (255, 226, 170, a))
        lamp.alpha_composite(glow)
    canvas.alpha_composite(lamp)

    index_of = {key: i for i, (key, *_rest) in enumerate(CHARS)}
    faces = [None] * len(CHARS)
    for row, max_h, base in (('back', BACK_H, BACK_BASE), ('front', FRONT_H, FRONT_BASE)):
        seats = [seat for seat in CHARS if seat[4] == row]
        cell = COVER_W / len(seats)
        for slot, (key, _src, _name, _cv, _row, _seat) in enumerate(seats):
            index = index_of[key]
            img, (head_x, head_y) = images[index], heads[index]
            ratio = min(cell * .9 / img.width, max_h / img.height)
            w = max(1, int(img.width * ratio))
            h = max(1, int(img.height * ratio))
            resized = img.resize((w, h), Image.LANCZOS)
            cx = int(slot * cell + (cell - w) / 2)
            cy = int(base - h)
            canvas.alpha_composite(resized, (cx, cy))
            faces[index] = [cx + int(head_x * ratio), cy + int(head_y * ratio)]
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, indices):
    """把六人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。"""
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
    # 讀 manifest 的時間壓到最後一刻，避免蓋掉別人剛剛登錄的角色。
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0
    # 已經登錄過 eromanga 群時沿用原來的頭像編號，只重畫那一格。
    old = {m['file']: m.get('portrait') for m in (cast.get('eromanga') or [])}
    slots = [old.get(f'eromanga-{i}.png') for i in range(len(CHARS))]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for i, (key, src, name, cv, _row, _seat) in enumerate(CHARS):
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        dst = f'eromanga-{i}.png'
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'eromanga/' + src,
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

    cast['eromanga'] = members
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登錄 eromanga {len(members)} 人')


if __name__ == '__main__':
    main()

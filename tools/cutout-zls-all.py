#!/usr/bin/env python3
"""TVアニメ「ゾンビランドサガ リベンジ」官方角色立繪（官方角色總覽列出的全部十人）切成角色圖，
並登錄 cast.json。

素材：assets/ref/zls/<key>.png
  官方角色頁 https://zombielandsaga.com/character/ 的立繪原圖已含 alpha（405×790），
  單一人物全身像，可以直接裁切。偶像曲所以偶像們用 アイドルVer.，其餘用通常Ver.。

步驟：
  1. 依 alpha 裁掉透明邊界，補上與 tools/recut-cast.cjs 相同的留白，
     輸出 assets/ref/cast/zls-0..9.png（整張畫，intact）。
  2. headX／headY 用 recut-cast.cjs 的算法（髮區的平均 x、頭頂下 10.5%）。
  3. 十人排成兩排合圖 assets/ref/zls/group10.png 當歌詞 PV 的主視覺。
  4. 把十人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  5. 在 assets/ref/cast/cast.json 登錄 zls 群（十人）。

用法：/usr/bin/python3 tools/cutout-zls-all.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/zls')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'group10.png')

# (key, 名字, 聲優, 排版列)　名字用官方角色頁的寫法，姓名之間不空格。
CHARS = [
    ('sakura',   '源さくら',   '本渡楓',   'front'),
    ('tatsumi',  '巽幸太郎',   '宮野真守', 'front'),
    ('ai',       '水野愛',     '種田梨沙', 'front'),
    ('saki',     '二階堂サキ', '田野アサミ', 'front'),
    ('junko',    '紺野純子',   '河瀬茉希', 'front'),
    ('yuugiri',  'ゆうぎり',   '衣川里佳', 'back'),
    ('lily',     '星川リリィ', '田中美海', 'back'),
    ('tae',      '山田たえ',   '三石琴乃', 'back'),
    ('keibin',   '警察官A',    '吉野裕行', 'back'),
    ('romero',   'ロメロ',     '高戸靖広', 'back'),
]

COVER_W, COVER_H = 1920, 1080
BACK_H, FRONT_H = 520, 660
BACK_BASE, FRONT_BASE = 730, 1040

# 合圖排版：前排五人靠下，後排五人站得高又小，頭部不會被擋住。
# 小吉祥物ロメロ站在前排最右邊，用原尺寸當吉祥物看。
COVER_LAYOUT = [
    ('tatsumi', 'front', 0),
    ('sakura',  'front', 1),
    ('ai',      'front', 2),
    ('saki',    'front', 3),
    ('romero',  'front', 4),
    ('yuugiri', 'back', 0),
    ('junko',   'back', 1),
    ('lily',    'back', 2),
    ('tae',     'back', 3),
    ('keibin',  'back', 4),
]

# 小尺寸的吉祥物不要放大太多，避免糊掉。
SCALE_CAP = {'romero': 1.0}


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
    """十人排成兩排合圖，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    # 黃昏天空：上方深紫，往下轉成帶橘的舞台光。
    sky = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        t = y / (COVER_H - 1)
        if t < .58:
            u = t / .58
            top = np.array([22, 16, 48])
            mid = np.array([72, 48, 96])
            col = top + (mid - top) * u
        else:
            u = (t - .58) / .42
            mid = np.array([72, 48, 96])
            warm = np.array([196, 112, 92])
            col = mid + (warm - mid) * u
        sky[y, :, :3] = col.astype(np.uint8)
        sky[y, :, 3] = 255
    canvas.alpha_composite(Image.fromarray(sky))

    index_of = {key: i for i, (key, *_rest) in enumerate(CHARS)}
    faces = [None] * len(CHARS)
    for row, max_h, base in (('back', BACK_H, BACK_BASE), ('front', FRONT_H, FRONT_BASE)):
        seats = [seat for seat in COVER_LAYOUT if seat[1] == row]
        cell = COVER_W / len(seats)
        for slot, (key, _row, _seat) in enumerate(seats):
            index = index_of[key]
            img, (head_x, head_y) = images[index], heads[index]
            ratio = min(cell * .92 / img.width, max_h / img.height, SCALE_CAP.get(key, 9))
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
    """把十人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。"""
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
    # 已經登錄過 zls 群時沿用原來的頭像編號，只重畫那一格。
    old = {m['file']: m.get('portrait') for m in (cast.get('zls') or [])}
    slots = [old.get(f'zls-{i}.png') for i in range(len(CHARS))]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for i, (key, name, cv, _row) in enumerate(CHARS):
        src = f'{key}.png'
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        dst = f'zls-{i}.png'
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'zls/' + src,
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

    cast['zls'] = members
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登錄 zls {len(members)} 人')


if __name__ == '__main__':
    main()

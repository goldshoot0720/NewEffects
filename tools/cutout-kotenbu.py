#!/usr/bin/env python3
"""TVアニメ『氷菓』官方立繪切成角色圖，並登錄 cast.json。

素材：assets/ref/kotenbu/<key>-01.png ～ <key>-03.png
  京都アニメーション官方角色頁（https://www.kyotoanimation.co.jp/kotenbu/character/）
  每個角色資料夾放的是同一個人的透明 PNG 三視圖：01 正面、02 側面、03 背面，
  每張 240×480，腳底在下緣。

步驟：
  1. 正面圖依 alpha 裁掉透明邊界，補上與 tools/recut-cast.cjs 相同的留白，
     輸出 assets/ref/cast/kotenbu-0..3.png（整張畫，intact）。
  2. headX／headY 用 recut-cast.cjs 的算法（髮區的平均 x、頭頂下 10.5%）。
  3. 正面圖放大兩倍存成 assets/ref/kotenbu/<key>.png（角色圖鑑用的立繪）。
  4. 四人排成 1920×1080 的合圖 assets/ref/kotenbu/group.png 當歌詞 PV 的主視覺。
  5. 把四人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  6. 在 assets/ref/cast/cast.json 登錄 kotenbu 群。

用法：/usr/bin/python3 tools/cutout-kotenbu.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/kotenbu')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'group.png')

# (key, 名字, 聲優, 合圖格位)　名字用官方設定頁的寫法，姓名之間不空格。
# 格位：四個槽位由左至右，前排在槽 1、2（中間），後排在槽 0、3（兩側）。
CHARS = [
    ('hotaro',  '折木奉太郎', '中村悠一', 1),
    ('eru',     '千反田える', '佐藤聡美', 2),
    ('satoshi', '福部里志',   '阪口大助', 0),
    ('mayaka',  '伊原摩耶花', '茅野愛衣', 3),
]

COVER_W, COVER_H = 1920, 1080
SLOT_W = COVER_W / 4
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


def build_sheet(key):
    """角色圖鑑用的正面立繪：官方原圖 240×480，放大兩倍存成 PNG。"""
    img = Image.open(os.path.join(REF, f'{key}-01.png')).convert('RGBA')
    sheet = img.resize((img.width * 2, img.height * 2), Image.LANCZOS)
    sheet.save(os.path.join(REF, f'{key}.png'))
    return sheet


def build_cover(images, heads):
    """四人站成合圖，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    # 氷菓的意象：雪白的天光，往下轉成琥珀色的燈。
    sky = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        t = y / (COVER_H - 1)
        if t < .62:
            u = t / .62
            top = np.array([206, 224, 240])
            mid = np.array([236, 238, 236])
            col = top + (mid - top) * u
        else:
            u = (t - .62) / .38
            mid = np.array([236, 238, 236])
            warm = np.array([214, 168, 108])
            col = mid + (warm - mid) * u
        sky[y, :, :3] = col.astype(np.uint8)
        sky[y, :, 3] = 255
    canvas.alpha_composite(Image.fromarray(sky))

    faces = [None] * len(CHARS)
    for index, (key, _name, _cv, slot) in enumerate(CHARS):
        img, (head_x, head_y) = images[index], heads[index]
        max_h = FRONT_H if slot in (1, 2) else BACK_H
        base = FRONT_BASE if slot in (1, 2) else BACK_BASE
        ratio = min(SLOT_W * .8 / img.width, max_h / img.height)
        w = max(1, int(img.width * ratio))
        h = max(1, int(img.height * ratio))
        resized = img.resize((w, h), Image.LANCZOS)
        cx = int(slot * SLOT_W + (SLOT_W - w) / 2)
        cy = int(base - h)
        canvas.alpha_composite(resized, (cx, cy))
        faces[index] = [cx + int(head_x * ratio), cy + int(head_y * ratio)]
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, indices):
    """把四人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。"""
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
    old = {m['file']: m.get('portrait') for m in (cast.get('kotenbu') or [])}
    slots = [old.get(f'kotenbu-{i}.png') for i in range(len(CHARS))]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for i, (key, name, cv, _slot) in enumerate(CHARS):
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, f'{key}-01.png'))
        dst = f'kotenbu-{i}.png'
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'kotenbu/' + key + '.png',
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
        build_sheet(key)

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')

    portraits = build_portraits(images, heads, slots)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['kotenbu'] = members
    tmp_manifest = MANIFEST + '.tmp'
    with open(tmp_manifest, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp_manifest, MANIFEST)
    print(f'→ cast.json：登錄 kotenbu {len(members)} 人')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""劇場版「暗殺教室」みんなの時間 官方角色立繪切成角色圖，並登錄 cast.json。

素材：assets/ref/anpk/chara<N>_main.png
  官方角色頁 https://ansatsu-anime.com/character/ 的立繪原圖已含 alpha
  （1000×1456），單一人物全身像，可以直接裁切。

步驟：
  1. 依 alpha 裁掉透明邊界，補上與 tools/recut-cast.cjs 相同的留白，
     輸出 assets/ref/cast/anpk-0..5.png（整張畫，intact）。
  2. headX／headY 用 recut-cast.cjs 的算法（髮區的平均 x、頭頂下 10.5%）。
  3. 六人排成 1920×1080 的合圖 assets/ref/anpk/group.png 當歌詞 PV 的主視覺。
  4. 把六人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  5. 在 assets/ref/cast/cast.json 登錄 anpk 群。

用法：/usr/bin/python3 tools/cutout-anpk.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/anpk')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'group.png')

# (key, 官方檔名, 名字, 聲優, 排版列, 排版位, 頭部錨點覆寫, 頭像縮放)
# 名字依官方角色頁寫法，姓名之間不空格。
# 唱歌的是 3年E組うた担（渚&茅野&業&磯貝&前原），殺せんせー站在後排當目標。
# 注意：官方 character.json 把 5／25 號的角色名寫反了（JSON 說 5 是磯貝、25 是前原），
# 但官方縮圖與《暗殺教室 10th anniversary Music Collection》封面都是橘髮＝磯貝悠馬、
# 黑髮＝前原陽斗，立繪檔案才對得上，所以以形象為準。
# 殺せんせー的立繪最上方是伸出去的觸手，通用算法抓不到臉，頭部錨點另外指定。
CHARS = [
    ('nagisa',   'chara14_main.png', '潮田渚',     '渕上舞',     'front', 0, None,      1.0),
    ('kaede',    'chara10_main.png', '茅野カエデ', '洲崎綾',     'back',  0, None,      1.0),
    ('karma',    'chara4_main.png',  '赤羽業',     '岡本信彦',   'front', 1, None,      1.0),
    ('isogai',   'chara25_main.png', '磯貝悠馬',   '逢坂良太',   'front', 2, None,      1.0),
    ('maehara',  'chara5_main.png',  '前原陽斗',   '浅沼晋太郎', 'back',  1, None,      1.0),
    ('kill',     'chara1_main.png',  '殺せんせー', '福山潤',     'back',  2, (515, 285), 0.60),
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
    # 黑板教室：上方深墨綠，往下轉成夕照的暖橘。
    sky = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        t = y / (COVER_H - 1)
        if t < .6:
            u = t / .6
            top = np.array([16, 34, 28])
            mid = np.array([34, 62, 48])
            col = top + (mid - top) * u
        else:
            u = (t - .6) / .4
            mid = np.array([34, 62, 48])
            warm = np.array([188, 118, 58])
            col = mid + (warm - mid) * u
        sky[y, :, :3] = col.astype(np.uint8)
        sky[y, :, 3] = 255
    canvas.alpha_composite(Image.fromarray(sky))
    # 黑板下緣的木框
    frame = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    for x in range(COVER_W):
        frame.putpixel((x, COVER_H - 26), (92, 58, 34, 255))
        frame.putpixel((x, COVER_H - 25), (120, 78, 46, 255))
    canvas.alpha_composite(frame)

    index_of = {key: i for i, (key, *_rest) in enumerate(CHARS)}
    faces = [None] * len(CHARS)
    for row, max_h, base in (('back', BACK_H, BACK_BASE), ('front', FRONT_H, FRONT_BASE)):
        seats = [seat for seat in CHARS if seat[4] == row]
        cell = COVER_W / len(seats)
        for slot, (key, _src, _name, _cv, _row, _seat, _head, _zoom) in enumerate(seats):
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


def build_portraits(images, heads, indices, zooms):
    """把六人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile, cols = 96, 16
    need = (max(indices) // cols + 1) * tile
    if need > atlas.height:
        grown = Image.new('RGBA', (atlas.width, need), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    for img, (head_x, head_y), index, zoom in zip(images, heads, indices, zooms):
        size = min(img.width, int(round(img.height * .3 * zoom)))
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
    # 已經登錄過 anpk 群時沿用原來的頭像編號，只重畫那一格。
    old = {m['file']: m.get('portrait') for m in (cast.get('anpk') or [])}
    slots = [old.get(f'anpk-{i}.png') for i in range(len(CHARS))]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for i, (key, src, name, cv, _row, _seat, head_override, zoom) in enumerate(CHARS):
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        if head_override:
            head_x, head_y = head_override
        dst = f'anpk-{i}.png'
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'anpk/' + src,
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

    portraits = build_portraits(images, heads, slots, [c[7] for c in CHARS])
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['anpk'] = members
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登錄 anpk {len(members)} 人')


if __name__ == '__main__':
    main()

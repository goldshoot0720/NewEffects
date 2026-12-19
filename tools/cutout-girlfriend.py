#!/usr/bin/env python3
"""TVアニメ『ガールフレンド（仮）』五位女主角的官方全身立繪：切圖、註冊 cast.json、合成主視覺。

素材：assets/ref/girlfriend/p_002.png .. p_006.png
  （官方角色頁 https://girlfriend-kari-anime.jp/character 的透明全身立繪 full.png，
   p_002 椎名心実、p_003 櫻井明音、p_004 村上文緒、p_005 クロエ・ルメール、
   p_006 望月エレナ；皆為頭到鞋的全身圖。）

輸出：
  assets/ref/cast/girlfriend-0..4.png   透明全身切圖（intact）
  assets/ref/girlfriend/group.png       1920×1080 主視覺（粉紅點點與貼紙風）
  assets/ref/cast/cast.json             登錄 girlfriend 群
  assets/ref/cast/portraits.webp        追加 96×96 頭像（本機沒有 sharp，直接接在圖集末尾）

用法：python3 tools/cutout-girlfriend.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/girlfriend')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
PORTRAITS = os.path.join(OUT, 'portraits.webp')
PORTRAIT_SIZE = 96
PORTRAIT_COLS = 16

# (原圖, 名字, 聲優, 主題色)　順序照官方角色頁：椎名心実 → 櫻井明音 → 村上文緒 → クロエ → 望月エレナ
CHARS = [
    ('p_002.png', '椎名心実', '佐藤聡美', '#b5623c'),
    ('p_003.png', '櫻井明音', '佐藤利奈', '#e2732f'),
    ('p_004.png', '村上文緒', '名塚佳織', '#8f86c9'),
    ('p_005.png', 'クロエ・ルメール', '丹下桜', '#e8b23a'),
    ('p_006.png', '望月エレナ', '原田ひとみ', '#e86a9a'),
]

# 合圖站位：x 是人物中心，h 是身高，base 是鞋底基準線；由左到右照官方角色頁
SLOTS = [
    {'x': 250, 'h': 845, 'base': 1036},
    {'x': 600, 'h': 830, 'base': 1040},
    {'x': 960, 'h': 875, 'base': 1042},
    {'x': 1330, 'h': 855, 'base': 1040},
    {'x': 1680, 'h': 840, 'base': 1036},
]
DRAW_ORDER = [0, 4, 1, 3, 2]  # 中央的村上文緒最後疊上去

W, H = 1920, 1080


def cut(path):
    """裁掉透明邊界並補留白，回傳 (影像, 原圖裁切位置, 臉部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    mask = arr[:, :, 3] >= 10
    ys, xs = np.nonzero(mask)
    if not len(ys):
        raise RuntimeError(f'找不到人物：{path}')
    min_x, max_x = int(xs.min()), int(xs.max())
    min_y, max_y = int(ys.min()), int(ys.max())
    h = max_y - min_y + 1
    pad = max(5, int(math.ceil(h * 0.009)))
    left, top = min_x - pad, min_y - pad
    w = max_x - min_x + 1 + 2 * pad
    out_h = h + 2 * pad

    out = np.zeros((out_h, w, 4), dtype=np.uint8)
    src = arr[min_y:max_y + 1, min_x:max_x + 1]
    out[pad:pad + src.shape[0], pad:pad + src.shape[1]] = src

    # 臉部錨點：上方 16% 不透明像素的平均 x，頭頂下 10.5%
    band = out[:max(1, int(h * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float((np.nonzero(sel)[1] + pad).mean()))) if sel.any() else w // 2
    head_y = int(round(h * 0.105)) + pad
    return Image.fromarray(out), (left, top), (head_x, head_y), img.size


def gradient(w, h, stops):
    canvas = np.zeros((h, w, 3), dtype=np.float32)
    ys = np.linspace(0, 1, h)
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]
        p1, c1 = stops[i + 1]
        seg = (ys >= p0) & (ys <= p1)
        u = np.zeros_like(ys)
        u[seg] = (ys[seg] - p0) / max(1e-6, p1 - p0)
        for k in range(3):
            canvas[seg, :, k] = (c0[k] + (c1[k] - c0[k]) * u[seg])[:, None]
    return canvas


def star(d, x, y, r, fill):
    pts = []
    for i in range(8):
        a = i * math.pi / 4 - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.38
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def build_group(images, heads):
    # 粉紅到奶油黃的貼紙底，呼應官方主視覺的粉紅點點
    stops = [
        (0.0, (255, 196, 224)),
        (0.42, (255, 226, 240)),
        (0.74, (255, 246, 250)),
        (1.0, (255, 232, 196)),
    ]
    grad = gradient(W, H, stops)
    canvas = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA')

    # 白色大圓點（官方主視覺的波點底）
    dots = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    step = 150
    for row, y in enumerate(range(-40, H + step, step)):
        for x in range(-40, W + step, step):
            cx = x + (step // 2 if row % 2 else 0)
            r = 44 if (row + x // step) % 3 else 30
            dd.ellipse((cx - r, y - r, cx + r, y + r), fill=(255, 255, 255, 78))
    canvas.alpha_composite(dots)

    # 放射光：從中央往外散開的粉白光
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    cx, cy = W * 0.5, H * 0.52
    for i in range(24):
        a0 = i * math.tau / 24 + 0.1
        a1 = a0 + 0.05
        far = 1700
        rd.polygon([(cx, cy), (cx + math.cos(a0) * far, cy + math.sin(a0) * far),
                    (cx + math.cos(a1) * far, cy + math.sin(a1) * far)], fill=(255, 255, 255, 30))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(12)))

    # 彩色星星與小愛心貼紙
    rnd = random.Random(23)
    stickers = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stickers)
    palette = [(255, 255, 255, 210), (255, 214, 102, 220), (126, 214, 255, 210),
               (255, 138, 186, 220), (178, 150, 255, 205)]
    for _ in range(46):
        x, y = rnd.uniform(40, W - 40), rnd.uniform(30, H * 0.86)
        r = rnd.choice([10, 12, 14, 18, 22])
        star(sd, x, y, r, rnd.choice(palette))
    for _ in range(16):
        x, y = rnd.uniform(60, W - 60), rnd.uniform(40, H * 0.8)
        s = rnd.choice([9, 11, 14])
        col = rnd.choice([(255, 120, 170, 210), (255, 170, 200, 210), (255, 255, 255, 220)])
        sd.ellipse((x - s, y - s, x + s, y + s), fill=col)
        sd.ellipse((x - s * 2.1, y - s * 0.6, x - s * 0.1, y + s * 1.4), fill=col)
        sd.polygon([(x - s * 1.9, y + s * 0.35), (x + s * 1.9, y + s * 0.35), (x, y + s * 2.4)], fill=col)
    canvas.alpha_composite(stickers)

    # 底部柔光，把鞋底接在地面上
    floor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fl = ImageDraw.Draw(floor)
    for s in SLOTS:
        fl.ellipse((s['x'] - 150, s['base'] - 26, s['x'] + 150, s['base'] + 30),
                   fill=(255, 255, 255, 110))
    canvas.alpha_composite(floor.filter(ImageFilter.GaussianBlur(22)))

    faces = [None] * len(images)
    for i in DRAW_ORDER:
        img = images[i]
        head = heads[i]
        slot = SLOTS[i]
        scale = slot['h'] / img.height
        dw, dh = int(round(img.width * scale)), slot['h']
        dx = int(round(slot['x'] - dw / 2))
        dy = int(round(slot['base'] - dh))
        sprite = img.resize((dw, dh), Image.LANCZOS)
        canvas.alpha_composite(sprite, (dx, dy))
        faces[i] = [int(round(dx + head[0] * scale)), int(round(dy + head[1] * scale))]

    return canvas.convert('RGB'), faces


def append_portraits(images, heads, start_index):
    """把 96×96 頭像接在 portraits.webp 末尾，回傳各角色使用的索引。"""
    atlas = Image.open(PORTRAITS).convert('RGBA')
    cell = PORTRAIT_SIZE
    old_cols = atlas.width // cell
    old_rows = atlas.height // cell
    total = start_index + len(images)
    rows = max(old_rows, (total + old_cols - 1) // old_cols)
    out = Image.new('RGBA', (old_cols * cell, rows * cell), (0, 0, 0, 0))
    out.paste(atlas, (0, 0))
    for k, (img, head) in enumerate(zip(images, heads)):
        idx = start_index + k
        cx, cy = head
        size = min(img.width, int(round(img.height * 0.3)))
        left = max(0, min(img.width - size, int(round(cx - size * 0.5))))
        top = max(0, min(img.height - size, int(round(cy - size * 0.4))))
        crop = img.crop((left, top, left + size, top + size)).resize((cell, cell), Image.LANCZOS)
        col, row = idx % old_cols, idx // old_cols
        out.paste(crop, (col * cell, row * cell))
    out.save(PORTRAITS, 'WEBP', quality=92, method=6)
    return list(range(start_index, start_index + len(images)))


def main():
    os.makedirs(OUT, exist_ok=True)
    images, heads, entries = [], [], []
    for idx, (src, name, cv, color) in enumerate(CHARS):
        path = os.path.join(REF, src)
        img, (left, top), head, _ = cut(path)
        out_name = f'girlfriend-{idx}.png'
        img.save(os.path.join(OUT, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        entries.append({
            'name': name, 'cv': cv, 'sheet': f'girlfriend/{src}', 'file': out_name,
            'intact': True, 'w': img.width, 'h': img.height,
            'headX': head[0], 'headY': head[1], 'source': [left, top],
        })
        print(f'{out_name}: {img.width}x{img.height} head=({head[0]},{head[1]}) {name}')

    group, faces = build_group(images, heads)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    print('group.png faces:', faces)

    cast = json.load(open(MANIFEST, encoding='utf-8'))
    # 已經登錄過就沿用原本的 portrait 索引，不重複往圖集後面加
    existing = cast.get('girlfriend') or []
    if existing and all('portrait' in e for e in existing):
        for e, old in zip(entries, existing):
            e['portrait'] = old['portrait']
    else:
        used = [e.get('portrait', -1) for group_entries in cast.values() for e in group_entries]
        start = max(used) + 1 if used else 0
        idxs = append_portraits(images, heads, start)
        for e, idx in zip(entries, idxs):
            e['portrait'] = idx
        print('portraits appended at', idxs[0], '..', idxs[-1])

    cast['girlfriend'] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('cast.json updated: girlfriend x', len(entries))


if __name__ == '__main__':
    main()

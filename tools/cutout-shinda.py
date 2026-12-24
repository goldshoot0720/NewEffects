#!/usr/bin/env python3
"""死んだ！ / 泥棒建設（cover）五位成員的官方全身立繪：切圖、註冊 cast.json、合成主視覺。

素材：assets/ref/shinda/src/ 的五張 hololive 官方角色頁透明全身立繪（bg_*_01）：
  raw-0-laplus.png   ラプラス・ダークネス（https://hololive.hololivepro.com/talents/la-darknesss/）
  raw-1-fubuki.webp  白上フブキ（https://hololive.hololivepro.com/talents/shirakami-fubuki/）
  raw-2-okayu.webp   猫又おかゆ（https://hololive.hololivepro.com/talents/nekomata-okayu/）
  raw-3-lui.webp     鷹嶺ルイ（https://hololive.hololivepro.com/talents/takane-lui/）
  raw-4-mio.webp     大神ミオ（https://hololive.hololivepro.com/talents/ookami-mio/）
順序照封面縮圖由左至右；五張都是已擺好姿勢的完整立繪（intact）。

輸出：
  assets/ref/cast/shinda-0..4.png   透明全身切圖（intact）
  assets/ref/shinda/group.png       1920×1080 主視覺（深夜紫→洋紅的萬聖夜舞台）
  assets/ref/cast/cast.json         登錄 shinda 群
  assets/ref/cast/portraits.webp    追加 96×96 頭像（接在圖集末尾，不重跑 recut-cast）

用法：python3 tools/cutout-shinda.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/shinda')
SRC = os.path.join(REF, 'src')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
PORTRAITS = os.path.join(OUT, 'portraits.webp')
PORTRAIT_SIZE = 96

# (原圖, 名字, 主題色, 頭部錨點在裁切輸出中的位置)
# 頭部錨點取雙眼之間／鼻樑，已逐一對過臉部裁切；有角或獸耳的角色不能套「頭頂下 10.5%」公式。
CHARS = [
    ('raw-0-laplus.png', 'ラプラス・ダークネス', '#a56bff', (310, 340)),
    ('raw-1-fubuki.webp', '白上フブキ', '#54d6e8', (280, 215)),
    ('raw-2-okayu.webp', '猫又おかゆ', '#b878e6', (282, 230)),
    ('raw-3-lui.webp', '鷹嶺ルイ', '#ff6b9e', (380, 205)),
    ('raw-4-mio.webp', '大神ミオ', '#e8485c', (335, 245)),
]

# 合圖站位（1920×1080）：x 是人物中心，h 是身高，base 是鞋底基準線；由左到右照封面縮圖。
SLOTS = [
    {'x': 280, 'h': 840, 'base': 1036},
    {'x': 600, 'h': 850, 'base': 1038},
    {'x': 960, 'h': 890, 'base': 1042},
    {'x': 1330, 'h': 860, 'base': 1038},
    {'x': 1660, 'h': 850, 'base': 1036},
]
DRAW_ORDER = [1, 3, 0, 4, 2]  # 中央的猫又おかゆ最後疊上去

W, H = 1920, 1080


def cut(path, face):
    """裁掉透明邊界並補留白，回傳 (影像, 原圖裁切位置, 頭部錨點)。"""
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
    head = (face[0] + pad, face[1] + pad)
    return Image.fromarray(out), (left, top), head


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


def star(d, x, y, r, fill, points=4):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.36
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def build_group(images, heads):
    # 深夜紫 → 洋紅的萬聖夜舞台，呼應封面縮圖的暗色調與粉紅／黃色標題
    stops = [
        (0.0, (10, 7, 34)),
        (0.34, (37, 16, 78)),
        (0.68, (110, 26, 108)),
        (0.88, (196, 44, 102)),
        (1.0, (244, 110, 122)),
    ]
    grad = gradient(W, H, stops)
    canvas = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA')

    # 背後的巨大滿月與月暈
    moon = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(moon)
    cx, cy, r = 960, 420, 330
    md.ellipse((cx - r - 60, cy - r - 60, cx + r + 60, cy + r + 60), fill=(255, 170, 210, 40))
    canvas.alpha_composite(moon.filter(ImageFilter.GaussianBlur(46)))
    moon = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(moon)
    md.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 232, 178, 235))
    md.ellipse((cx - 140, cy - 110, cx - 60, cy - 30), fill=(246, 214, 156, 150))
    md.ellipse((cx + 80, cy + 40, cx + 170, cy + 130), fill=(246, 214, 156, 140))
    md.ellipse((cx + 20, cy - 170, cx + 70, cy - 120), fill=(246, 214, 156, 120))
    canvas.alpha_composite(moon)

    # 斜向放射光
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(18):
        a0 = i * math.tau / 18 + 0.12
        a1 = a0 + 0.055
        far = 1800
        rd.polygon([(cx, cy), (cx + math.cos(a0) * far, cy + math.sin(a0) * far),
                    (cx + math.cos(a1) * far, cy + math.sin(a1) * far)], fill=(255, 220, 240, 26))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(10)))

    # 斜向網點與四角星
    rnd = random.Random(1031)
    decor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(decor)
    for _ in range(60):
        x, y = rnd.uniform(30, W - 30), rnd.uniform(20, H * 0.8)
        rr = rnd.choice([5, 7, 9])
        dd.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(255, 255, 255, rnd.randint(40, 110)))
    palette = [(255, 212, 71, 230), (255, 98, 160, 225), (126, 240, 255, 220), (255, 255, 255, 230)]
    for _ in range(42):
        x, y = rnd.uniform(40, W - 40), rnd.uniform(24, H * 0.72)
        star(dd, x, y, rnd.choice([8, 11, 14, 18, 24]), rnd.choice(palette), rnd.choice([4, 4, 5]))
    canvas.alpha_composite(decor)

    # 底部施工警示斜紋（泥棒建設）與舞台地板
    hazard = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hazard)
    band_y, band_h = 1018, 62
    hd.rectangle((0, band_y, W, H), fill=(14, 8, 28, 235))
    for x in range(-120, W + 120, 96):
        hd.polygon([(x, band_y), (x + 48, band_y), (x + 12, band_y + band_h), (x - 36, band_y + band_h)],
                   fill=(255, 208, 64, 215))
    canvas.alpha_composite(hazard)
    top_glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    tg = ImageDraw.Draw(top_glow)
    tg.rectangle((0, 960, W, 1040), fill=(255, 120, 170, 40))
    canvas.alpha_composite(top_glow.filter(ImageFilter.GaussianBlur(26)))

    # 鞋底柔光與人物陰影
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    for s in SLOTS:
        sd.ellipse((s['x'] - 170, s['base'] - 24, s['x'] + 170, s['base'] + 34), fill=(8, 4, 22, 170))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)))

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
    cols = atlas.width // cell
    old_rows = atlas.height // cell
    total = start_index + len(images)
    rows = max(old_rows, (total + cols - 1) // cols)
    out = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0))
    out.paste(atlas, (0, 0))
    for k, (img, head) in enumerate(zip(images, heads)):
        idx = start_index + k
        cx, cy = head
        size = min(img.width, int(round(img.height * 0.3)))
        left = max(0, min(img.width - size, int(round(cx - size * 0.5))))
        top = max(0, min(img.height - size, int(round(cy - size * 0.4))))
        crop = img.crop((left, top, left + size, top + size)).resize((cell, cell), Image.LANCZOS)
        out.paste(crop, ((idx % cols) * cell, (idx // cols) * cell))
    out.save(PORTRAITS, 'WEBP', quality=92, method=6)
    return list(range(start_index, start_index + len(images)))


def main():
    os.makedirs(OUT, exist_ok=True)
    images, heads, entries = [], [], []
    for idx, (src, name, color, face) in enumerate(CHARS):
        img, (left, top), head = cut(os.path.join(SRC, src), face)
        out_name = f'shinda-{idx}.png'
        img.save(os.path.join(OUT, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        entries.append({
            'name': name, 'sheet': f'shinda/src/{src}', 'file': out_name,
            'intact': True, 'w': img.width, 'h': img.height,
            'headX': head[0], 'headY': head[1], 'source': [left, top],
        })
        print(f'{out_name}: {img.width}x{img.height} head=({head[0]},{head[1]}) {name}')

    group, faces = build_group(images, heads)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    print('group.png faces:', faces)

    cast = json.load(open(MANIFEST, encoding='utf-8'))
    existing = cast.get('shinda') or []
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

    cast['shinda'] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('cast.json updated: shinda x', len(entries))


if __name__ == '__main__':
    main()

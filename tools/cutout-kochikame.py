#!/usr/bin/env python3
"""渚の女王様 / こちら葛飾区亀有公園前派出所 官方角色全身立繪：切圖、註冊 cast.json、合成夏日海灘主視覺。

素材：assets/ref/nagisa/src/ 的四張官方透明全身立繪（https://kochikame-anime.com/）：
  raw-01.png  両津勘吉
  raw-02.png  中川圭一
  raw-03.png  秋本・カトリーヌ・麗子
  raw-04.png  大原大次郎
四張都是已擺好姿勢的完整立繪（intact），順序照官方角色頁由左至右。

輸出：
  assets/ref/cast/kochikame-0..3.png   透明全身切圖（intact）
  assets/ref/nagisa/group.png          1920×1080 主視覺（盛夏海灘）
  assets/ref/nagisa/cover.jpg          播放器封面
  assets/ref/cast/cast.json            登錄 kochikame 群
  assets/ref/cast/portraits.webp       追加 96×96 頭像（接在圖集末尾，不重跑 recut-cast）

用法：python3 tools/cutout-kochikame.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/nagisa')
SRC = os.path.join(REF, 'src')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
PORTRAITS = os.path.join(OUT, 'portraits.webp')
PORTRAIT_SIZE = 96

# (原圖, 官方日文姓名, 主題色, 頭部錨點相對 original bbox 左上角的位置)
CHARS = [
    ('raw-01.png', '両津勘吉', '#2b62b8', (192, 115)),
    ('raw-02.png', '中川圭一', '#e5a11f', (178, 115)),
    ('raw-03.png', '秋本・カトリーヌ・麗子', '#e84f8c', (103, 123)),
    ('raw-04.png', '大原大次郎', '#2c4f9e', (258, 165)),
]

# 合圖站位（1920×1080）：x 是人物中心，h 是身高，base 是鞋底基準線
SLOTS = [
    {'x': 270, 'h': 860, 'base': 1042},
    {'x': 710, 'h': 880, 'base': 1044},
    {'x': 1180, 'h': 900, 'base': 1046},
    {'x': 1620, 'h': 860, 'base': 1042},
]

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
    out[pad:pad + h, pad:pad + w - 2 * pad] = arr[min_y:max_y + 1, min_x:max_x + 1]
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
    # 盛夏晴空 → 海平線的暖白，呼應「渚の女王様」的夏日海岸
    sky = gradient(W, 660, [
        (0.0, (24, 118, 210)),
        (0.42, (72, 178, 240)),
        (0.78, (156, 224, 250)),
        (1.0, (255, 244, 214)),
    ])
    canvas = Image.new('RGBA', (W, H), (255, 244, 214, 255))
    canvas.paste(Image.fromarray(sky.astype(np.uint8), 'RGB').convert('RGBA'), (0, 0))

    # 右上角艷陽與光暈
    sun = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sun)
    cx, cy, r = 1560, 195, 122
    sd.ellipse((cx - r - 85, cy - r - 85, cx + r + 85, cy + r + 85), fill=(255, 226, 130, 90))
    canvas.alpha_composite(sun.filter(ImageFilter.GaussianBlur(52)))
    sun = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sun)
    sd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 248, 198, 250))
    canvas.alpha_composite(sun)

    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(16):
        a0 = i * math.tau / 16 + 0.08
        a1 = a0 + 0.045
        far = 1500
        rd.polygon([(cx, cy), (cx + math.cos(a0) * far, cy + math.sin(a0) * far),
                    (cx + math.cos(a1) * far, cy + math.sin(a1) * far)], fill=(255, 250, 210, 24))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(12)))

    # 蓬鬆夏雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    rnd = random.Random(1996)
    for bx, by, s in [(220, 170, 1.0), (900, 125, 0.78), (1290, 300, 0.62), (420, 330, 0.55)]:
        for k, (ox, oy, rr) in enumerate([(-90, 12, 44), (-40, -12, 62), (25, -22, 72),
                                          (88, -4, 54), (140, 16, 38), (10, 20, 52)]):
            cd.ellipse((bx + ox * s - rr * s, by + oy * s - rr * s,
                        bx + ox * s + rr * s, by + oy * s + rr * s),
                       fill=(255, 255, 255, 210 if k < 4 else 170))
    canvas.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(2)))

    # 遠處海鷗
    birds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(birds)
    for bx, by, s in [(480, 215, 1.0), (540, 245, 0.7), (1080, 240, 0.85), (1140, 265, 0.6)]:
        bd.arc((bx - 18 * s, by - 10 * s, bx, by + 8 * s), 200, 340, fill=(46, 92, 145, 175), width=max(1, int(3 * s)))
        bd.arc((bx, by - 10 * s, bx + 18 * s, by + 8 * s), 200, 340, fill=(46, 92, 145, 175), width=max(1, int(3 * s)))
    canvas.alpha_composite(birds)

    # 海面：由遠而近的藍綠漸層與白色浪花
    sea = gradient(W, H - 610, [
        (0.0, (28, 150, 205)),
        (0.35, (18, 176, 206)),
        (0.75, (28, 198, 206)),
        (1.0, (96, 224, 216)),
    ])
    sea_img = Image.fromarray(sea.astype(np.uint8), 'RGB').convert('RGBA')
    canvas.paste(sea_img, (0, 610))
    waves = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(waves)
    wd.line((0, 610, W, 610), fill=(255, 255, 255, 170), width=3)
    for i in range(9):
        y = 640 + i * 28
        amp = 4 + i * 1.4
        pts = [(x, y + amp * math.sin(x / (58 + i * 6) + i * 1.3)) for x in range(0, W + 20, 20)]
        wd.line(pts, fill=(255, 255, 255, 70 + i * 9), width=2 + i // 4)
    canvas.alpha_composite(waves)

    # 沙灘：海浪泡沫分隔的暖色細沙
    sand = gradient(W, H - 838, [
        (0.0, (247, 224, 172)),
        (0.5, (245, 212, 151)),
        (1.0, (231, 189, 128)),
    ])
    sand_img = Image.fromarray(sand.astype(np.uint8), 'RGB').convert('RGBA')
    foam = Image.new('L', (W, H), 0)
    fd = ImageDraw.Draw(foam)
    curve = [(x, 838 + 18 * math.sin(x / 165.0) + 8 * math.sin(x / 57.0)) for x in range(0, W + 16, 16)]
    fd.polygon(curve + [(W, H), (0, H)], fill=255)
    canvas.paste(sand_img, (0, 838), foam.crop((0, 838, W, H)))
    surf = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    surfd = ImageDraw.Draw(surf)
    surfd.line(curve, fill=(255, 255, 255, 235), width=12)
    surfd.line([(x, y + 13) for x, y in curve], fill=(162, 234, 232, 170), width=8)
    canvas.alpha_composite(surf.filter(ImageFilter.GaussianBlur(1.5)))

    # 沙灘遮陽傘與棕櫚葉剪影
    props = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(props)
    ux, uy = 1855, 695
    pd.line((ux, uy - 16, ux + 12, 1020), fill=(120, 88, 62, 230), width=8)
    for i in range(8):
        a0 = math.pi + i * math.pi / 8
        a1 = a0 + math.pi / 8
        col = (255, 92, 120, 225) if i % 2 == 0 else (255, 250, 238, 235)
        pd.pieslice((ux - 125, uy - 115, ux + 125, uy + 45),
                    int(math.degrees(a0)), int(math.degrees(a1) + 1), fill=col)
    pd.ellipse((ux - 9, uy - 126, ux + 9, uy - 108), fill=(255, 214, 92, 255))

    # 左上角棕櫚葉：沿彎曲葉軸畫出細長小葉
    ox, oy = -55, -35
    for angle, length in [(-0.30, 430), (0.02, 470), (0.34, 410), (0.66, 340)]:
        pts = []
        for k in range(13):
            u = k / 12
            px = ox + math.cos(angle) * length * u
            py = oy + math.sin(angle) * length * u + 95 * u * u
            pts.append((px, py))
        pd.line(pts, fill=(28, 118, 78, 185), width=6)
        for k in range(2, 12):
            px, py = pts[k]
            nx, ny = pts[k + 1]
            tx, ty = nx - px, ny - py
            norm = math.hypot(tx, ty) or 1
            tx, ty = tx / norm, ty / norm
            leaf = (1 - k / 14) * 78
            for side in (-1, 1):
                lx = px + side * (-ty) * leaf + tx * leaf * 0.35
                ly = py + side * (tx) * leaf + ty * leaf * 0.35
                pd.polygon([(px, py), (lx, ly), (px + tx * 24, py + ty * 24)],
                           fill=(34, 138, 88, 165))
    canvas.alpha_composite(props)

    # 陽光下的閃光
    spark = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    spd = ImageDraw.Draw(spark)
    for _ in range(34):
        x, y = rnd.uniform(40, W - 40), rnd.uniform(620, 900)
        star(spd, x, y, rnd.choice([6, 9, 12]), (255, 255, 255, rnd.randint(110, 210)), 4)
    for _ in range(18):
        x, y = rnd.uniform(60, W - 60), rnd.uniform(40, 460)
        star(spd, x, y, rnd.choice([6, 8, 11]), (255, 250, 205, rnd.randint(110, 200)), 4)
    canvas.alpha_composite(spark)

    # 鞋底陰影與人物
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    for s in SLOTS:
        shd.ellipse((s['x'] - 135, s['base'] - 18, s['x'] + 135, s['base'] + 28), fill=(126, 92, 52, 120))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))

    faces = [None] * len(images)
    for i, (img, head, slot) in enumerate(zip(images, heads, SLOTS)):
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
        size = min(img.width, int(round(img.height * 0.25)))
        left = max(0, min(img.width - size, int(round(cx - size * 0.5))))
        top = max(0, min(img.height - size, int(round(cy - size * 0.42))))
        crop = img.crop((left, top, left + size, top + size)).resize((cell, cell), Image.LANCZOS)
        out.paste(crop, ((idx % cols) * cell, (idx // cols) * cell))
    out.save(PORTRAITS, 'WEBP', quality=92, method=6)
    return list(range(start_index, start_index + len(images)))


def main():
    os.makedirs(OUT, exist_ok=True)
    images, heads, entries = [], [], []
    for idx, (src, name, color, face) in enumerate(CHARS):
        img, (left, top), head = cut(os.path.join(SRC, src), face)
        out_name = f'kochikame-{idx}.png'
        img.save(os.path.join(OUT, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        entries.append({
            'name': name, 'sheet': f'kochikame/src/{src}', 'file': out_name,
            'intact': True, 'w': img.width, 'h': img.height,
            'headX': head[0], 'headY': head[1], 'source': [left, top],
            'color': color,
        })
        print(f'{out_name}: {img.width}x{img.height} head=({head[0]},{head[1]}) {name}')

    group, faces = build_group(images, heads)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    group.save(os.path.join(REF, 'cover.jpg'), 'JPEG', quality=90, optimize=True)
    print('group.png faces:', faces)

    cast = json.load(open(MANIFEST, encoding='utf-8'))
    existing = cast.get('kochikame') or []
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

    cast['kochikame'] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('cast.json updated: kochikame x', len(entries))


if __name__ == '__main__':
    main()

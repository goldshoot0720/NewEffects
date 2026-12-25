#!/usr/bin/env python3
"""ナナヲアカリ feat. 湊あくあ「I LOVE MEでいられるように」的角色切圖、cast.json 註冊與主視覺。

素材：官方 MV（YouTube znaH7_uvA64）138.0 秒畫面的去背角色：
  assets/ref/ilove-me/src/nanora.png  ナナヲアカリ（粉紅雙丸子頭、粉紅毛衣、白色羽翼；左翼以右翼鏡像補齊）
  assets/ref/ilove-me/src/aqua.png    湊あくあ（粉紫雙馬尾、水手女僕裝、頭頂船錨）
  assets/ref/ilove-me/cover-src.jpg   官方 MV 縮圖（1280×720）

輸出：
  assets/ref/cast/nanoraAqua-0.png    透明全身切圖（intact）
  assets/ref/cast/nanoraAqua-1.png
  assets/ref/cast/portraits.webp      追加 96×96 頭像（接在圖集末尾）
  assets/ref/cast/cast.json           登錄 nanoraAqua 群
  assets/ref/ilove-me/group.png       1920×1080 主視覺（粉紅格紋、「I LOVE ME!」大字、愛心與星芒）
  assets/ref/ilove-me/cover.jpg       720×720 封面（官方 MV 縮圖置中裁切）

用法：python3 tools/build-ilove-me-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/ilove-me')
SRC = os.path.join(REF, 'src')
MANIFEST = os.path.join(CAST, 'cast.json')
PORTRAITS = os.path.join(CAST, 'portraits.webp')
PORTRAIT_SIZE = 96
W, H = 1920, 1080

JP_FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
EN_FONT = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'

GROUP = 'nanoraAqua'

# (原圖, 官方名義, 主題色, 頭部錨點在 src 圖上的位置)
CHARS = [
    ('nanora.png', 'ナナヲアカリ', '#ff5f9e', (488, 296)),
    ('aqua.png', '湊あくあ', '#6f8cf5', (262, 318)),
]

# 主視覺 1920×1080：左ナナヲアカリ、右湊あくあ；鞋底貼齊畫布下緣（角色原圖在此截斷）
# (角色索引, 中心 x, 身高, 底部 y)
SLOTS = [
    (0, 545, 700, 1104),
    (1, 1375, 770, 1104),
]


def trim(path, face):
    """依 alpha 裁掉透明邊界並補留白，回傳 (影像, 來源裁切位置, 頭部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    ys, xs = np.nonzero(arr[:, :, 3] >= 10)
    if not len(ys):
        raise RuntimeError(f'找不到人物：{path}')
    min_x, max_x, min_y, max_y = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    h = max_y - min_y + 1
    pad = max(5, int(math.ceil(h * 0.009)))
    w = max_x - min_x + 1 + 2 * pad
    out_h = h + 2 * pad
    out = np.zeros((out_h, w, 4), dtype=np.uint8)
    out[pad:pad + h, pad:pad + (max_x - min_x + 1)] = arr[min_y:max_y + 1, min_x:max_x + 1]
    head = (face[0] - (min_x - pad), face[1] - (min_y - pad))
    return Image.fromarray(out), (min_x - pad, min_y - pad), head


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


def heart(d, cx, cy, r, fill, outline=None, width=0):
    pts = []
    for i in range(72):
        t = i * math.tau / 72
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((cx + x * r / 16, cy + y * r / 16))
    d.polygon(pts, fill=fill, outline=outline, width=width)


def star4(d, x, y, r, fill, points=4, inner=0.32):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * inner
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def build_group(images, heads):
    base = gradient(W, H, [
        (0.0, (255, 238, 246)),
        (0.42, (255, 214, 234)),
        (0.72, (255, 226, 241)),
        (1.0, (255, 243, 249)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 中央放射狀光芒（白粉相間）
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    cx, cy = 960, 470
    for i in range(28):
        a0 = i * math.tau / 28 + 0.04
        a1 = a0 + 0.06
        col = (255, 255, 255, 96) if i % 2 else (255, 168, 208, 62)
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 2000, cy + math.sin(a0) * 2000),
                    (cx + math.cos(a1) * 2000, cy + math.sin(a1) * 2000)], fill=col)
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(5)))

    # 粉紅格紋（呼應官方 MV 的白底粉線方格）
    grid = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grid)
    cell = 120
    for gx in range(cell, W, cell):
        wd = 5 if gx % (cell * 4) == 0 else 3
        gd.line((gx, 0, gx, H), fill=(255, 132, 182, 120 if wd == 5 else 82), width=wd)
    for gy in range(cell, H, cell):
        wd = 5 if gy % (cell * 4) == 0 else 3
        gd.line((0, gy, W, gy), fill=(255, 132, 182, 120 if wd == 5 else 82), width=wd)
    canvas.alpha_composite(grid)

    # 中央柔白光暈，襯出兩位角色
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd2 = ImageDraw.Draw(glow)
    gd2.ellipse((300, 180, 1620, 1120), fill=(255, 255, 255, 150))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(140)))

    # 標題「I LOVE ME!」：白色粗描邊＋桃紅字，略為傾斜
    title_layer = Image.new('RGBA', (1500, 340), (0, 0, 0, 0))
    td = ImageDraw.Draw(title_layer)
    title_font = ImageFont.truetype(EN_FONT, 142)
    text = 'I LOVE ME!'
    for ox, oy in [(-8, 10), (0, 0)]:
        bbox = td.textbbox((0, 0), text, font=title_font, stroke_width=22)
        tw = bbox[2] - bbox[0]
        x = (1500 - tw) / 2 - bbox[0] + ox
        y = 60 - bbox[1] + oy
        if (ox, oy) == (-8, 10):
            td.text((x, y), text, font=title_font, fill=(255, 120, 176, 140), stroke_width=22, stroke_fill=(255, 120, 176, 140))
        else:
            td.text((x, y), text, font=title_font, fill=(255, 45, 138, 255), stroke_width=22, stroke_fill=(255, 255, 255, 255))
    title_layer = title_layer.rotate(-3.5, resample=Image.BICUBIC, expand=True)
    canvas.alpha_composite(title_layer, (960 - title_layer.width // 2, -12))

    # 副標：藝人名
    sub_font = ImageFont.truetype(JP_FONT, 44)
    sub = Image.new('RGBA', (1200, 90), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sub)
    sub_text = 'ナナヲアカリ feat. 湊あくあ'
    bbox = sd.textbbox((0, 0), sub_text, font=sub_font, stroke_width=6)
    sd.text(((1200 - (bbox[2] - bbox[0])) / 2 - bbox[0], 20 - bbox[1]), sub_text, font=sub_font,
            fill=(176, 24, 92, 255), stroke_width=6, stroke_fill=(255, 255, 255, 255))
    canvas.alpha_composite(sub, (960 - 600, 250))

    # 角色：先畫右側再畫左側，底部貼齊畫布下緣
    faces = [None] * len(images)
    for idx, x, height, foot in sorted(SLOTS, reverse=True):
        img = images[idx]
        scale = height / img.height
        dw, dh = int(round(img.width * scale)), height
        left = int(round(x - dw / 2))
        top = int(round(foot - dh))
        halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(halo).ellipse((left + dw * 0.12, top + dh * 0.06, left + dw * 0.88, top + dh * 0.94),
                                     fill=(255, 255, 255, 120))
        canvas.alpha_composite(halo.filter(ImageFilter.GaussianBlur(46)))
        canvas.alpha_composite(img.resize((dw, dh), Image.LANCZOS), (left, top))
        faces[idx] = [int(round(left + heads[idx][0] * scale)), int(round(top + heads[idx][1] * scale))]

    # 裝飾：愛心、四角星、圓點與小三角彩紙
    rng = random.Random(20261225)
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    for x, y, r, ang, col in [(196, 470, 58, -14, (255, 96, 158)), (1738, 512, 64, 12, (255, 96, 158)),
                              (118, 806, 34, -8, (255, 150, 194)), (1806, 820, 38, 10, (255, 150, 194)),
                              (960, 372, 40, 0, (255, 196, 220))]:
        layer = Image.new('RGBA', (r * 3, r * 3), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        heart(ld, r * 1.5, r * 1.45, r, fill=col + (235,), outline=(255, 255, 255, 255), width=6)
        layer = layer.rotate(ang, resample=Image.BICUBIC, expand=True)
        deco.alpha_composite(layer, (int(x - layer.width / 2), int(y - layer.height / 2)))
    for _ in range(46):
        x, y = rng.uniform(50, W - 50), rng.uniform(60, H - 60)
        if 380 < x < 1540 and 300 < y < 1060:
            continue
        kind = rng.random()
        if kind < 0.45:
            star4(dd, x, y, rng.uniform(10, 24), (255, 255, 255, rng.randrange(180, 245)))
        elif kind < 0.75:
            r = rng.uniform(5, 11)
            col = rng.choice([(255, 150, 196), (255, 214, 102), (128, 214, 245), (255, 96, 158)])
            dd.ellipse((x - r, y - r, x + r, y + r), fill=col + (rng.randrange(150, 225),))
        else:
            s = rng.uniform(10, 20)
            col = rng.choice([(255, 170, 206), (255, 226, 140), (160, 226, 246)])
            pts = [(x + math.cos(a) * s, y + math.sin(a) * s) for a in (rng.uniform(0, 2), rng.uniform(2, 4), rng.uniform(4, 6))]
            dd.polygon(pts, outline=col + (210,), width=4)
    canvas.alpha_composite(deco)

    # 桃紅圓角外框（呼應 MV 外圈粉紅框）
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fr = ImageDraw.Draw(frame)
    fr.rounded_rectangle((14, 14, W - 14, H - 14), radius=52, outline=(255, 110, 172, 255), width=26)
    fr.rounded_rectangle((46, 46, W - 46, H - 46), radius=30, outline=(255, 255, 255, 235), width=8)
    canvas.alpha_composite(frame)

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


def build_cover():
    """官方 MV 縮圖置中裁成 720×720。"""
    raw = Image.open(os.path.join(REF, 'cover-src.jpg')).convert('RGB')
    s = min(raw.size)
    left = (raw.width - s) // 2
    top = (raw.height - s) // 2
    raw.crop((left, top, left + s, top + s)).resize((720, 720), Image.LANCZOS).save(
        os.path.join(REF, 'cover.jpg'), 'JPEG', quality=90, optimize=True)


def main():
    os.makedirs(CAST, exist_ok=True)
    images, heads, entries = [], [], []
    for idx, (src, name, color, face) in enumerate(CHARS):
        img, (left, top), head = trim(os.path.join(SRC, src), face)
        out_name = f'{GROUP}-{idx}.png'
        img.save(os.path.join(CAST, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        entries.append({
            'name': name, 'sheet': f'ilove-me/src/{src}', 'file': out_name,
            'intact': True, 'w': img.width, 'h': img.height,
            'headX': head[0], 'headY': head[1], 'source': [left, top],
            'color': color,
        })
        print(f'{out_name}: {img.width}x{img.height} head=({head[0]},{head[1]}) {name}')

    group, faces = build_group(images, heads)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    build_cover()
    print('group.png faces:', faces)

    cast = json.load(open(MANIFEST, encoding='utf-8'))
    existing = cast.get(GROUP) or []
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

    cast[GROUP] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'cast.json updated: {GROUP} x {len(entries)}')


if __name__ == '__main__':
    main()

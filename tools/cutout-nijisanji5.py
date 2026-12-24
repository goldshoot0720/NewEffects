#!/usr/bin/env python3
"""大大大大大好きな君へ♡（月ノ美兎×星川サラ×文野環×周央サンゴ×ソフィア・ヴァレンタイン カバー）的角色切圖、cast.json 註冊與主視覺。

素材：assets/ref/nijifive/src/ 的五張にじさんじ官方全身立繪（https://www.nijisanji.jp/talents/l/）：
  01_mito.png    月ノ美兎
  02_sara.png    星川サラ
  03_tamaki.png  文野環
  04_sango.png   周央サンゴ
  05_sophia.png  ソフィア・ヴァレンタイン
五張都是已擺好姿勢的完整立繪（intact），順序照翻唱名義「月ノ美兎×星川サラ×文野環×周央サンゴ×ソフィア・ヴァレンタイン」。

輸出：
  assets/ref/cast/nijisanji5-0..4.png  透明全身切圖（intact）
  assets/ref/cast/portraits.webp       追加 96×96 頭像（接在圖集末尾）
  assets/ref/cast/cast.json            登錄 nijisanji5 群
  assets/ref/daisuki-na-kimi-he/group.png  1920×1080 主視覺（紅粉格紋、愛心與水玉，呼應官方翻唱縮圖）
  assets/ref/daisuki-na-kimi-he/cover.jpg  播放器封面（官方影片縮圖）

用法：python3 tools/cutout-nijisanji5.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/daisuki-na-kimi-he')
SRC = os.path.join(ROOT, 'assets/ref/nijifive/src')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
PORTRAITS = os.path.join(OUT, 'portraits.webp')
PORTRAIT_SIZE = 96

# (原圖, 官方日文姓名, 主題色, 頭部錨點在原始圖上的位置)
CHARS = [
    ('01_mito.png', '月ノ美兎', '#7b4fd6', (420, 335)),
    ('02_sara.png', '星川サラ', '#f0a93c', (410, 275)),
    ('03_tamaki.png', '文野環', '#3f8f6b', (390, 320)),
    ('04_sango.png', '周央サンゴ', '#f0709e', (250, 140)),
    ('05_sophia.png', 'ソフィア・ヴァレンタイン', '#9a8fd0', (225, 120)),
]

# 主視覺 1920×1080：五個人並排，月ノ美兎（主唱）置中放大，左右依縮圖順序
# 周央サンゴ、ソフィア・ヴァレンタイン｜月ノ美兎｜星川サラ、文野環
# 每格：(角色索引, 中心 x, 身高, 鞋底 y)
SLOTS = [
    (3, 236, 930, 1052),   # 左一：周央サンゴ
    (4, 556, 950, 1060),   # 左二：ソフィア・ヴァレンタイン
    (0, 960, 1010, 1074),  # 中央：月ノ美兎（主唱）
    (1, 1372, 950, 1060),  # 右二：星川サラ
    (2, 1694, 930, 1052),  # 右一：文野環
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
    head = (face[0] - left, face[1] - top)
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


def heart(d, cx, cy, s, fill, tilt=0.0):
    """以兩個圓與一個倒三角畫愛心，s 為半徑。"""
    pts = []
    for i in range(64):
        t = math.tau * i / 64
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        x *= s / 16.0
        y *= s / 16.0
        if tilt:
            x, y = x * math.cos(tilt) - y * math.sin(tilt), x * math.sin(tilt) + y * math.cos(tilt)
        pts.append((cx + x, cy + y))
    d.polygon(pts, fill=fill)


def star(d, x, y, r, fill, points=4):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.32
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def build_group(images, heads):
    # 紅粉漸層：頂部深紅，往下轉為草莓粉與淡粉白
    base = gradient(W, H, [
        (0.0, (196, 30, 66)),
        (0.34, (226, 54, 96)),
        (0.68, (247, 108, 146)),
        (1.0, (255, 178, 200)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 格紋（呼應縮圖的紅白格子底）
    check = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(check)
    cell = 120
    for gy in range(0, H // cell + 1):
        for gx in range(0, W // cell + 1):
            if (gx + gy) % 2:
                continue
            cd.rectangle((gx * cell, gy * cell, gx * cell + cell, gy * cell + cell), fill=(255, 255, 255, 26))
    for gy in range(0, H // cell + 1):
        cd.line((0, gy * cell, W, gy * cell), fill=(150, 12, 46, 34), width=6)
    for gx in range(0, W // cell + 1):
        cd.line((gx * cell, 0, gx * cell, H), fill=(150, 12, 46, 34), width=6)
    canvas.alpha_composite(check)

    # 頂部水玉點點（白與淡粉）
    dots = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    rnd = random.Random(20240612)
    for gy in range(0, 5):
        for gx in range(0, 17):
            x = 60 + gx * 118 + (59 if gy % 2 else 0)
            y = 46 + gy * 88
            r = rnd.choice([10, 13, 16])
            dd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, rnd.randint(90, 170)))
    canvas.alpha_composite(dots.filter(ImageFilter.GaussianBlur(0.6)))

    # 背後的大愛心與斜排小愛心（半透明白與粉）
    big = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(big)
    for cx, cy, s, col, tilt in [
        (170, 180, 150, (255, 255, 255, 46), -0.18),
        (1760, 150, 170, (255, 236, 244, 52), 0.2),
        (960, 110, 120, (255, 255, 255, 44), 0.0),
        (420, 520, 62, (255, 255, 255, 54), 0.25),
        (1510, 470, 70, (255, 244, 250, 58), -0.22),
        (120, 640, 54, (255, 210, 226, 80), 0.12),
        (1820, 620, 58, (255, 210, 226, 76), -0.15),
    ]:
        heart(bd, cx, cy, s, col, tilt)
    canvas.alpha_composite(big)

    # 柔光暈，讓中央人物更亮
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((430, -60, 1490, 1040), fill=(255, 236, 242, 120))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(150)))

    # 人物：先畫左右，再畫中央主唱
    faces = [None] * len(images)
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    for idx, x, h, base_y in SLOTS:
        shd.ellipse((x - h * 0.17, base_y - 18, x + h * 0.17, base_y + 20), fill=(120, 12, 44, 90))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))

    for idx, x, h, base_y in sorted(SLOTS, key=lambda s: s[0] == 0):
        img, head = images[idx], heads[idx]
        scale = h / img.height
        dw, dh = int(round(img.width * scale)), h
        dx = int(round(x - dw / 2))
        dy = int(round(base_y - dh))
        sprite = img.resize((dw, dh), Image.LANCZOS)
        canvas.alpha_composite(sprite, (dx, dy))
        faces[idx] = [int(round(dx + head[0] * scale)), int(round(dy + head[1] * scale))]

    # 前景：飄浮的小愛心、星芒與點點
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    decd = ImageDraw.Draw(deco)
    for _ in range(46):
        x, y = rnd.uniform(40, W - 40), rnd.uniform(30, 720)
        if 640 < x < 1280 and y > 150:
            continue
        if rnd.random() < 0.55:
            s = rnd.uniform(12, 26)
            heart(decd, x, y, s, rnd.choice([(255, 255, 255, 200), (255, 196, 216, 210), (255, 96, 134, 190)]),
                  rnd.uniform(-0.4, 0.4))
        else:
            r = rnd.uniform(4, 10)
            decd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, rnd.randint(140, 220)))
    for _ in range(26):
        x, y = rnd.uniform(50, W - 50), rnd.uniform(40, 520)
        if 640 < x < 1280 and y > 150:
            continue
        star(decd, x, y, rnd.choice([7, 10, 14]), (255, 252, 236, rnd.randint(160, 230)), 4)
    canvas.alpha_composite(deco)

    # 底部柔和淡粉薄霧與細白框
    mist = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(mist)
    md.rectangle((0, 1020, W, H), fill=(255, 236, 242, 80))
    canvas.alpha_composite(mist.filter(ImageFilter.GaussianBlur(30)))

    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle((14, 14, W - 14, H - 14), radius=44, outline=(255, 255, 255, 225), width=10)
    fd.rounded_rectangle((34, 34, W - 34, H - 34), radius=30, outline=(255, 128, 160, 200), width=4)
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
        size = min(img.width, int(round(img.height * 0.22)))
        left = max(0, min(img.width - size, int(round(cx - size * 0.5))))
        top = max(0, min(img.height - size, int(round(cy - size * 0.42))))
        crop = img.crop((left, top, left + size, top + size)).resize((cell, cell), Image.LANCZOS)
        out.paste(crop, ((idx % cols) * cell, (idx // cols) * cell))
    out.save(PORTRAITS, 'WEBP', quality=92, method=6)
    return list(range(start_index, start_index + len(images)))


def build_cover():
    """官方翻唱影片縮圖（1280×720）存成播放器封面。"""
    raw = Image.open(os.path.join(ROOT, '.zwork/daisuki/thumb-maxresdefault.jpg')).convert('RGB')
    raw.resize((1280, 720), Image.LANCZOS).save(os.path.join(REF, 'cover.jpg'), 'JPEG', quality=90, optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    images, heads, entries = [], [], []
    for idx, (src, name, color, face) in enumerate(CHARS):
        img, (left, top), head = cut(os.path.join(SRC, src), face)
        out_name = f'nijisanji5-{idx}.png'
        img.save(os.path.join(OUT, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        entries.append({
            'name': name, 'sheet': f'nijifive/src/{src}', 'file': out_name,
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
    existing = cast.get('nijisanji5') or []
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

    cast['nijisanji5'] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('cast.json updated: nijisanji5 x', len(entries))


if __name__ == '__main__':
    main()

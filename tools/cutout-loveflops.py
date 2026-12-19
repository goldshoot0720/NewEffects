#!/usr/bin/env python3
"""TVアニメ『恋愛フロップス』五位女主角的官方全身立繪：切圖、註冊 cast.json、合成主視覺。

素材：assets/ref/loveflops/p_002.png .. p_006.png
  （官方角色頁 https://loveflops.com/chara/ 的透明全身立繪，p_002 和泉沢愛生、
   p_003 アメリア・アーヴィング、p_004 イリーナ・イリューヒナ、
   p_005 バイ・モンファ、p_006 カリン・イステル；皆為頭到鞋的全身圖。）

輸出：
  assets/ref/cast/loveflops-0..4.png   透明全身切圖（intact）
  assets/ref/loveflops/group.png       1920×1080 主視覺（OP／ED）
  assets/ref/loveflops/group-white.png 1920×1080 純白主視覺（lost in the white）
  assets/ref/cast/cast.json            登錄 loveflops 群（portraits.webp 由 recut-cast 重建）

用法：/usr/bin/python3 tools/cutout-loveflops.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/loveflops')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# (原圖, 名字, 聲優, 主題色)　順序：主唱和泉沢愛生放第一位，之後照官方角色頁。
CHARS = [
    ('p_002.png', '和泉沢愛生', '伊藤美来', '#7a5bb5'),
    ('p_003.png', 'アメリア・アーヴィング', '竹達彩奈', '#e8457a'),
    ('p_004.png', 'イリーナ・イリューヒナ', '高橋李依', '#b9b6dc'),
    ('p_005.png', 'バイ・モンファ', '金元寿子', '#2f9e63'),
    ('p_006.png', 'カリン・イステル', '高野麻里佳', '#e9a23b'),
]

# 合圖站位：x 是人物中心，h 是身高，base 是鞋底基準線；由左到右
# 和泉沢愛生 → カリン → アメリア（主唱中央）→ バイ・モンファ → イリーナ
SLOTS = [
    {'x': 255, 'h': 830, 'base': 1038},
    {'x': 960, 'h': 900, 'base': 1048},
    {'x': 1665, 'h': 810, 'base': 1030},
    {'x': 1335, 'h': 850, 'base': 1040},
    {'x': 585, 'h': 820, 'base': 1030},
]
DRAW_ORDER = [4, 3, 2, 0, 1]  # 主唱最後疊上去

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
    """stops: [(pos, (r,g,b)), ...]"""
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


def add_glow(img, draw_fn, blur=26, alpha=1.0):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(layer))
    if blur:
        layer = layer.filter(ImageFilter.GaussianBlur(blur))
    if alpha != 1.0:
        a = layer.getchannel('A').point(lambda v: int(v * alpha))
        layer.putalpha(a)
    img.alpha_composite(layer)


def lightning(draw, pts, color, width):
    draw.line(pts, fill=color, width=width, joint='curve')


def build_group(images, heads, white=False):
    stops = [
        (0.0, (219, 233, 250)),
        (0.45, (248, 251, 255)),
        (0.72, (255, 255, 255)),
        (1.0, (200, 217, 240)),
    ] if white else [
        (0.0, (43, 26, 114)),
        (0.34, (118, 62, 190)),
        (0.62, (255, 95, 158)),
        (0.82, (255, 170, 170)),
        (1.0, (255, 230, 168)),
    ]
    grad = gradient(W, H, stops)
    canvas = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA')

    # 放射光：從中央偏下往外散開
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    cx, cy = W * 0.5, H * 0.56
    for i in range(28):
        a0 = i * math.tau / 28 + 0.08
        a1 = a0 + 0.045
        far = 1600
        col = (255, 255, 255, 20 if white else 26)
        rd.polygon([(cx, cy), (cx + math.cos(a0) * far, cy + math.sin(a0) * far),
                    (cx + math.cos(a1) * far, cy + math.sin(a1) * far)], fill=col)
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(10)))

    # 閃電（OP／ED 的「稲妻」動機）或雪白光暈（lost in the white）
    if white:
        def glow(d):
            for (x, y, r, a) in [(330, 240, 190, 70), (1560, 300, 230, 60), (960, 520, 320, 48),
                                 (650, 760, 150, 50), (1280, 700, 170, 46)]:
                d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, a))
        add_glow(canvas, glow, blur=60)
        rnd = random.Random(7)
        flakes = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        fd = ImageDraw.Draw(flakes)
        for _ in range(170):
            x = rnd.uniform(0, W)
            y = rnd.uniform(0, H)
            r = rnd.choice([2, 2, 3, 3, 4, 6])
            fd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, rnd.randint(90, 210)))
        canvas.alpha_composite(flakes.filter(ImageFilter.GaussianBlur(0.6)))
    else:
        bolts = [
            [(160, 40), (300, 230), (220, 250), (390, 470), (300, 480), (470, 720)],
            [(1760, 30), (1620, 210), (1705, 232), (1530, 450), (1620, 465), (1450, 690)],
            [(860, -20), (920, 130), (860, 150), (960, 310)],
        ]
        def glow(d):
            for pts in bolts:
                lightning(d, pts, (255, 246, 170, 200), 22)
        add_glow(canvas, glow, blur=22)
        def crisp(d):
            for pts in bolts:
                lightning(d, pts, (255, 253, 224, 235), 9)
                lightning(d, pts, (255, 255, 255, 255), 3)
        crisp_layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        crisp(ImageDraw.Draw(crisp_layer))
        canvas.alpha_composite(crisp_layer)
        # 星屑與愛心光點
        rnd = random.Random(11)
        spark = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        sd = ImageDraw.Draw(spark)
        for _ in range(90):
            x, y = rnd.uniform(0, W), rnd.uniform(0, H * 0.9)
            r = rnd.choice([2, 3, 4, 6, 8])
            sd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, rnd.randint(70, 190)))
        canvas.alpha_composite(spark.filter(ImageFilter.GaussianBlur(1.2)))

    # 底部柔光，把鞋底接在地面上
    floor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fl = ImageDraw.Draw(floor)
    for s in SLOTS:
        fl.ellipse((s['x'] - 150, s['base'] - 26, s['x'] + 150, s['base'] + 30),
                   fill=(255, 255, 255, 70 if white else 95))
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
        if white:
            rgb = sprite.convert('RGB')
            rgb = ImageEnhance.Color(rgb).enhance(0.72)
            rgb = ImageEnhance.Brightness(rgb).enhance(1.03)
            r, g, b = rgb.split()
            b = b.point(lambda v: min(255, int(v * 1.04 + 4)))
            rgb = Image.merge('RGB', (r, g, b))
            sprite = Image.merge('RGBA', (*rgb.split(), sprite.getchannel('A')))
        canvas.alpha_composite(sprite, (dx, dy))
        faces[i] = [int(round(dx + head[0] * scale)), int(round(dy + head[1] * scale))]

    return canvas.convert('RGB'), faces


def main():
    os.makedirs(OUT, exist_ok=True)
    images, heads, entries = [], [], []
    for idx, (src, name, cv, color) in enumerate(CHARS):
        path = os.path.join(REF, src)
        img, (left, top), head, _ = cut(path)
        out_name = f'loveflops-{idx}.png'
        img.save(os.path.join(OUT, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        entries.append({
            'name': name, 'cv': cv, 'sheet': f'loveflops/{src}', 'file': out_name,
            'intact': True, 'w': img.width, 'h': img.height,
            'headX': head[0], 'headY': head[1], 'source': [left, top],
        })
        print(f'{out_name}: {img.width}x{img.height} head=({head[0]},{head[1]}) {name}')

    group, faces = build_group(images, heads, white=False)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    print('group.png faces:', faces)

    white, faces_w = build_group(images, heads, white=True)
    white.save(os.path.join(REF, 'group-white.png'), optimize=True)
    print('group-white.png faces:', faces_w)

    cast = json.load(open(MANIFEST, encoding='utf-8'))
    cast['loveflops'] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('cast.json updated: loveflops x', len(entries))


if __name__ == '__main__':
    main()

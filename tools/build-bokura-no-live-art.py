#!/usr/bin/env python3
"""僕らのLIVE 君とのLIFE／蓮ノ空女学院スクールアイドルクラブ（μ's カバー）的角色合圖。

把 cast.json 的 hasunosora 六位（日野下花帆、乙宗梢、村野さやか、夕霧綴理、大沢瑠璃乃、藤島慈）
全身立繪合成 1920×1080 的春日校園舞台主視覺（assets/ref/bokura-no-live/group.png），
背景的六色格紋旗呼應官方影片封面。供歌詞 PV 的 ARTS 使用。
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
OUT = os.path.join(ROOT, 'assets/ref/bokura-no-live/group.png')
W, H = 1920, 1080
rng = random.Random(20261225)

# 封面六格的顏色：粉、黃、藍、綠、紫、紅
PANEL = [
    (255, 143, 192),
    (255, 210, 63),
    (111, 184, 255),
    (111, 220, 156),
    (181, 140, 255),
    (255, 122, 122),
]


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def vertical_gradient(stops):
    arr = np.zeros((H, W, 3), dtype=np.float32)
    for y in range(H):
        t = y / (H - 1)
        for i in range(len(stops) - 1):
            t0, c0 = stops[i]
            t1, c1 = stops[i + 1]
            if t0 <= t <= t1:
                f = (t - t0) / max(1e-6, t1 - t0)
                arr[y, :, :] = lerp(c0, c1, f)
                break
    return Image.fromarray(arr.astype(np.uint8), 'RGB').convert('RGBA')


def checker_panel(base, cx, cy, size, angle, color, cell=28, alpha=150):
    """傾斜的雙色格紋方旗（像封面每一格的棋盤底）。"""
    half = size // 2
    tile = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    light = lerp(color, (255, 255, 255), 0.55)
    for gy in range(0, size, cell):
        for gx in range(0, size, cell):
            col = color if ((gx // cell + gy // cell) % 2 == 0) else light
            d.rectangle((gx, gy, gx + cell - 1, gy + cell - 1), fill=col + (alpha,))
    # 圓角外框
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=22, fill=255)
    tile.putalpha(Image.composite(tile.split()[3], Image.new('L', (size, size), 0), mask))
    tile = tile.rotate(angle, expand=True, resample=Image.BICUBIC)
    base.alpha_composite(tile, (int(cx - tile.width / 2), int(cy - tile.height / 2)))
    return base


def main():
    img = vertical_gradient([
        (0.00, (255, 214, 235)),
        (0.26, (255, 236, 246)),
        (0.50, (255, 250, 228)),
        (0.66, (214, 240, 255)),
        (0.80, (255, 226, 240)),
        (1.00, (255, 206, 228)),
    ])

    # 中央大光暈與放射光
    sun = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sun)
    sx, sy = 960, 430
    sd.ellipse((sx - 420, sy - 420, sx + 420, sy + 420), fill=(255, 250, 224, 90))
    sd.ellipse((sx - 170, sy - 170, sx + 170, sy + 170), fill=(255, 253, 236, 190))
    sun = sun.filter(ImageFilter.GaussianBlur(40))
    img = Image.alpha_composite(img, sun)

    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for k in range(18):
        a0 = (k / 18) * math.tau + 0.08
        a1 = a0 + 0.09
        rd.polygon([(sx, sy), (sx + math.cos(a0) * 1500, sy + math.sin(a0) * 1500),
                    (sx + math.cos(a1) * 1500, sy + math.sin(a1) * 1500)], fill=(255, 255, 255, 22))
    rays = rays.filter(ImageFilter.GaussianBlur(5))
    img = Image.alpha_composite(img, rays)

    # 六色格紋旗（封面六格配色），散布在角色後方
    flags = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for i, (cx, cy, size, ang) in enumerate([
        (170, 210, 300, -14), (505, 140, 240, 10), (960, 96, 280, -6),
        (1420, 150, 240, -12), (1750, 220, 300, 12), (960, 330, 200, 8),
    ]):
        checker_panel(flags, cx, cy, size, ang, PANEL[i], cell=30, alpha=135)
    flags = flags.filter(ImageFilter.GaussianBlur(0.6))
    img = Image.alpha_composite(img, flags)

    # 飄落的彩紙與花瓣
    conf = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(conf)
    for _ in range(90):
        x = rng.randint(0, W)
        y = rng.randint(0, H - 120)
        s = rng.randint(6, 16)
        col = rng.choice(PANEL + [(255, 255, 255), (255, 240, 180)])
        ang = rng.random() * math.tau
        pts = []
        for k in range(4):
            a = ang + k * math.pi / 2 + rng.uniform(-0.2, 0.2)
            pts.append((x + math.cos(a) * s, y + math.sin(a) * s * 0.6))
        cd.polygon(pts, fill=col + (rng.randint(120, 200),))
    conf = conf.filter(ImageFilter.GaussianBlur(0.5))
    img = Image.alpha_composite(img, conf)

    # 舞台地面：柔和的粉白光帶
    floor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(floor)
    fd.ellipse((120, 760, 1800, 1320), fill=(255, 255, 255, 150))
    fd.ellipse((360, 820, 1560, 1180), fill=(255, 236, 246, 170))
    floor = floor.filter(ImageFilter.GaussianBlur(46))
    img = Image.alpha_composite(img, floor)

    # 角色立繪：後排三位（梢、綴理、さやか）、前排三位（瑠璃乃、花帆、慈）
    meta = json.load(open(os.path.join(CAST, 'cast.json'), encoding='utf-8'))['hasunosora']
    # (cast 索引, 目標身高, 中心 x, 底部 y, 圖層)
    layout = [
        (1, 660, 400, 800, 'back'),
        (4, 680, 960, 790, 'back'),
        (3, 660, 1530, 800, 'back'),
        (6, 800, 330, 1118, 'front'),
        (0, 850, 960, 1122, 'front'),
        (7, 820, 1580, 1112, 'front'),
    ]
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    placed = {}
    faces = {}
    for idx, target_h, cx, bottom, layer in layout:
        info = meta[idx]
        im = Image.open(os.path.join(CAST, info['file'])).convert('RGBA')
        sc = target_h / im.height
        nw, nh = int(round(im.width * sc)), int(round(im.height * sc))
        im = im.resize((nw, nh), Image.LANCZOS)
        x = cx - nw // 2
        y = bottom - nh
        placed[idx] = (im, x, y, layer)
        shd.ellipse((cx - nw * 0.30, bottom - 34, cx + nw * 0.30, bottom + 20), fill=(190, 120, 160, 90))
        fx = int(round(x + info['headX'] * sc))
        fy = int(round(y + info['headY'] * sc))
        faces[idx] = [fx, fy]
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    img = Image.alpha_composite(img, shadow)

    # 白色輪廓光
    rim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for idx, (im, x, y, layer) in placed.items():
        alpha = im.split()[3]
        glow = Image.new('RGBA', im.size, (255, 255, 255, 255))
        glow.putalpha(alpha.point(lambda v: int(v * 0.65)))
        rim.paste(glow, (x - 5, y - 4), glow)
    rim = rim.filter(ImageFilter.GaussianBlur(11))
    img = Image.alpha_composite(img, rim)

    for layer in ('back', 'front'):
        for idx, (im, x, y, lay) in placed.items():
            if lay == layer:
                img.alpha_composite(im, (x, y))

    # 前景星芒
    fx = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fxd = ImageDraw.Draw(fx)
    for _ in range(46):
        x = rng.randint(0, W)
        y = rng.randint(40, H - 100)
        r = rng.choice([2, 3, 4, 6])
        col = rng.choice([(255, 255, 255), (255, 244, 180), (255, 190, 226), (160, 224, 255)])
        a = rng.randint(110, 220)
        fxd.ellipse((x - r, y - r, x + r, y + r), fill=col + (a,))
        if r >= 4:
            fxd.line([(x - r * 2.4, y), (x + r * 2.4, y)], fill=col + (a // 2,), width=2)
            fxd.line([(x, y - r * 2.4), (x, y + r * 2.4)], fill=col + (a // 2,), width=2)
    for _ in range(14):
        x = rng.randint(60, W - 60)
        y = rng.randint(70, 520)
        s = rng.randint(14, 30)
        fxd.polygon([(x, y - s), (x + s * 0.28, y - s * 0.28), (x + s, y), (x + s * 0.28, y + s * 0.28),
                     (x, y + s), (x - s * 0.28, y + s * 0.28), (x - s, y), (x - s * 0.28, y - s * 0.28)],
                    fill=(255, 255, 255, rng.randint(160, 235)))
    fx = fx.filter(ImageFilter.GaussianBlur(0.7))
    img = Image.alpha_composite(img, fx)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.convert('RGB').save(OUT, optimize=True)
    # faces 依 cast 陣列順序 [0 花帆, 1 梢, 3 さやか, 4 綴理, 6 瑠璃乃, 7 慈]
    order = [0, 1, 3, 4, 6, 7]
    print('wrote', os.path.relpath(OUT, ROOT), img.size)
    print('faces:', json.dumps([faces[i] for i in order]))


if __name__ == '__main__':
    main()

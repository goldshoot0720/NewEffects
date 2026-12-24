#!/usr/bin/env python3
"""ジュゲム（こち亀バージョン）的角色合圖：大江戶夜祭與兩津颱風。

把 cast.json 的 kochikame 四位全身立繪合成 1920×1080 主視覺
（assets/ref/jugeum/group.png），供歌詞 PV 的 ARTS 使用。
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
OUT = os.path.join(ROOT, 'assets/ref/jugeum/group.png')
W, H = 1920, 1080
rng = random.Random(20261224)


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


def add_glow(base, layer, blur, alpha=1.0):
    glow = layer.filter(ImageFilter.GaussianBlur(blur))
    if alpha != 1.0:
        r, g, b, a = glow.split()
        a = a.point(lambda v: int(v * alpha))
        glow = Image.merge('RGBA', (r, g, b, a))
    return Image.alpha_composite(base, glow)


def main():
    img = vertical_gradient([
        (0.00, (8, 10, 38)),
        (0.28, (30, 20, 78)),
        (0.52, (96, 32, 96)),
        (0.72, (214, 84, 62)),
        (0.80, (255, 150, 78)),
        (0.83, (120, 48, 58)),
        (1.00, (18, 8, 22)),
    ])

    # 星點
    stars = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    for _ in range(180):
        x = rng.randint(0, W)
        y = rng.randint(0, 520)
        r = rng.choice([1, 1, 1, 2])
        a = rng.randint(90, 230)
        sd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 244, 214, a))
    img = Image.alpha_composite(img, stars)

    # 滿月與光暈
    moon = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(moon)
    mx, my, mr = 1540, 235, 132
    md.ellipse((mx - mr - 46, my - mr - 46, mx + mr + 46, my + mr + 46), fill=(255, 196, 120, 70))
    md.ellipse((mx - mr, my - mr, mx + mr, my + mr), fill=(255, 236, 184, 255))
    md.ellipse((mx - mr + 26, my - mr + 20, mx + mr - 34, my + mr - 44), fill=(255, 246, 214, 255))
    img = add_glow(img, moon, 26, 0.9)
    img = Image.alpha_composite(img, moon)

    # 兩津颱風：螺旋雲臂
    swirl = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(swirl)
    cx, cy = 560, 300
    for arm in range(5):
        phase = arm * (2 * math.pi / 5) + 0.4
        pts = []
        for k in range(140):
            t = k / 139
            ang = phase + t * 4.4
            rad = 40 + 520 * (t ** 0.82)
            pts.append((cx + math.cos(ang) * rad * 1.25, cy + math.sin(ang) * rad * 0.58))
        for i in range(len(pts) - 1):
            t = i / len(pts)
            width = int(26 * (1 - t) + 5)
            alpha = int(150 * (1 - t) + 30)
            col = lerp((190, 220, 255), (255, 226, 196), t)
            wd.line([pts[i], pts[i + 1]], fill=col + (alpha,), width=width)
    swirl = swirl.filter(ImageFilter.GaussianBlur(7))
    img = Image.alpha_composite(img, swirl)

    # 烏雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    for _ in range(26):
        x = rng.randint(-100, W + 100)
        y = rng.randint(-40, 180)
        rw = rng.randint(180, 420)
        rh = rng.randint(50, 110)
        col = rng.choice([(22, 18, 56), (34, 24, 74), (48, 30, 86)])
        cd.ellipse((x - rw, y - rh, x + rw, y + rh), fill=col + (215,))
    for _ in range(12):
        x = rng.randint(0, W)
        y = rng.randint(520, 640)
        rw = rng.randint(150, 320)
        rh = rng.randint(26, 54)
        cd.ellipse((x - rw, y - rh, x + rw, y + rh), fill=(255, 170, 130, 60))
    clouds = clouds.filter(ImageFilter.GaussianBlur(18))
    img = Image.alpha_composite(img, clouds)

    # 落雷
    bolt = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bolt)
    main = [(96, 0), (132, 118), (74, 150), (150, 246), (96, 276), (168, 410), (132, 442), (188, 548)]
    bd.line(main, fill=(255, 246, 176, 255), width=12, joint='curve')
    bd.line([(150, 246), (226, 296), (186, 326), (256, 388)], fill=(255, 246, 176, 230), width=6, joint='curve')
    bd.line([(168, 410), (118, 460), (160, 490), (124, 544)], fill=(255, 246, 176, 210), width=5, joint='curve')
    img = add_glow(img, bolt, 16, 1.0)
    img = Image.alpha_composite(img, bolt)

    # 江戶天際線：屋頂與火見櫓
    town = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(town)
    base_y = 812
    for x in range(-60, W + 60, 118):
        h = rng.randint(52, 104)
        w = rng.randint(96, 150)
        col = (16, 10, 34, 255)
        td.rectangle((x, base_y - h, x + w, base_y + 40), fill=col)
        td.polygon([(x - 16, base_y - h), (x + w / 2, base_y - h - 44), (x + w + 16, base_y - h)], fill=col)
        # 屋簷暖光
        td.rectangle((x + 14, base_y - h + 16, x + 40, base_y - h + 44), fill=(255, 186, 96, 110))
    # 火見櫓
    tx = 1420
    td.rectangle((tx, 556, tx + 20, 820), fill=(14, 9, 30, 255))
    td.rectangle((tx + 78, 556, tx + 98, 820), fill=(14, 9, 30, 255))
    td.rectangle((tx - 12, 600, tx + 110, 614), fill=(14, 9, 30, 255))
    td.rectangle((tx - 12, 700, tx + 110, 712), fill=(14, 9, 30, 255))
    td.rectangle((tx - 4, 528, tx + 102, 560), fill=(14, 9, 30, 255))
    td.polygon([(tx - 26, 528), (tx + 49, 486), (tx + 124, 528)], fill=(14, 9, 30, 255))
    td.rectangle((tx + 34, 574, tx + 62, 598), fill=(255, 206, 110, 170))
    town = town.filter(ImageFilter.GaussianBlur(1.2))
    img = Image.alpha_composite(img, town)

    # 地面
    ground = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(ground)
    for y in range(820, H):
        t = (y - 820) / (H - 820)
        col = lerp((104, 42, 58), (20, 10, 26), min(1.0, t * 1.25))
        gd.line([(0, y), (W, y)], fill=col[:3] + (255,))
    for _ in range(240):
        x = rng.randint(0, W)
        y = rng.randint(826, H - 6)
        w = rng.randint(40, 180)
        a = int(70 * (1 - (y - 820) / (H - 820)) + 12)
        gd.line([(x, y), (x + w, y)], fill=(255, 176, 116, a), width=2)
    img = Image.alpha_composite(img, ground)

    # 暖光光暈（角色背光）
    warm = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wmd = ImageDraw.Draw(warm)
    wmd.ellipse((260, 560, 1660, 1100), fill=(255, 150, 84, 70))
    warm = warm.filter(ImageFilter.GaussianBlur(90))
    img = Image.alpha_composite(img, warm)

    # 祭典燈籠串
    def lantern_string(y0, y1, sag, xs, colors, size=1.0):
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        pts = []
        for k in range(101):
            t = k / 100
            x = xs[0] + (xs[1] - xs[0]) * t
            y = y0 + (y1 - y0) * t + math.sin(math.pi * t) * sag
            pts.append((x, y))
        ld.line(pts, fill=(34, 18, 30, 255), width=4)
        for i, col in enumerate(colors):
            t = (i + 0.5) / len(colors)
            x = xs[0] + (xs[1] - xs[0]) * t
            y = y0 + (y1 - y0) * t + math.sin(math.pi * t) * sag + 44 * size
            rx, ry = 26 * size, 34 * size
            # 光暈
            ld.ellipse((x - rx * 2.4, y - ry * 2.2, x + rx * 2.4, y + ry * 2.2), fill=col[:3] + (60,))
            ld.rounded_rectangle((x - rx, y - ry, x + rx, y + ry), radius=rx * 0.85, fill=col[:3] + (255,))
            ld.rectangle((x - rx * 0.62, y - ry - 6 * size, x + rx * 0.62, y - ry + 4 * size), fill=(28, 16, 24, 255))
            ld.rectangle((x - rx * 0.62, y + ry - 4 * size, x + rx * 0.62, y + ry + 6 * size), fill=(28, 16, 24, 255))
            ld.ellipse((x - rx * 0.46, y - ry * 0.72, x + rx * 0.46, y + ry * 0.72), fill=(255, 236, 190, 120))
        return layer

    red = (236, 74, 58, 255)
    amber = (250, 158, 64, 255)
    l1 = lantern_string(96, 84, 64, (-40, W + 40), [red, amber] * 8, 1.0)
    img = add_glow(img, l1, 22, 0.8)
    img = Image.alpha_composite(img, l1)

    # 角色立繪
    chars = [
        ('kochikame-0.png', 0.60, 250, 1038),
        ('kochikame-1.png', 0.60, 690, 1042),
        ('kochikame-2.png', 0.60, 1130, 1036),
        ('kochikame-3.png', 0.60, 1585, 1044),
    ]
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    placed = []
    for name, scale, cx, bottom in chars:
        im = Image.open(os.path.join(CAST, name)).convert('RGBA')
        nw, nh = int(im.width * scale), int(im.height * scale)
        im = im.resize((nw, nh), Image.LANCZOS)
        x = cx - nw // 2
        y = bottom - nh
        placed.append((im, x, y))
        shd.ellipse((cx - nw * 0.42, bottom - 42, cx + nw * 0.42, bottom + 26), fill=(8, 4, 14, 150))
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    img = Image.alpha_composite(img, shadow)

    # 角色背後的暖色輪廓光
    rim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for im, x, y in placed:
        alpha = im.split()[3]
        glow = Image.new('RGBA', im.size, (255, 196, 120, 255))
        glow.putalpha(alpha.point(lambda v: int(v * 0.55)))
        rim.paste(glow, (x - 6, y - 4), glow)
    rim = rim.filter(ImageFilter.GaussianBlur(10))
    img = Image.alpha_composite(img, rim)

    for im, x, y in placed:
        img.alpha_composite(im, (x, y))

    # 前景：風紋與火花
    fx = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fx)
    for _ in range(22):
        x = rng.randint(-80, W)
        y = rng.randint(120, H - 80)
        ln = rng.randint(90, 300)
        bend = rng.randint(-30, 30)
        col = rng.choice([(255, 232, 186), (186, 232, 255), (255, 196, 150)])
        fd.arc((x, y, x + ln, y + 60 + bend), 195, 345, fill=col + (rng.randint(50, 110),), width=rng.choice([2, 3, 4]))
    for _ in range(90):
        x = rng.randint(0, W)
        y = rng.randint(60, H - 40)
        r = rng.choice([1, 2, 2, 3])
        col = rng.choice([(255, 224, 150), (255, 150, 96), (170, 220, 255)])
        fd.ellipse((x - r, y - r, x + r, y + r), fill=col + (rng.randint(80, 190),))
    fx = fx.filter(ImageFilter.GaussianBlur(0.6))
    img = Image.alpha_composite(img, fx)

    # 暗角
    vig = Image.new('L', (W, H), 0)
    vd = ImageDraw.Draw(vig)
    vd.ellipse((-260, -200, W + 260, H + 260), fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(160))
    black = Image.new('RGBA', (W, H), (6, 2, 12, 255))
    img = Image.composite(img, black, vig)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.convert('RGB').save(OUT, optimize=True)
    print('wrote', os.path.relpath(OUT, ROOT), img.size)


if __name__ == '__main__':
    main()

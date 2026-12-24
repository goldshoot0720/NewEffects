#!/usr/bin/env python3
"""夏色えがおで1,2,Jump!／蓮ノ空女学院スクールアイドルクラブ的角色合圖。

把 cast.json 的 hasunosora 九位全身立繪合成 1920×1080 的盛夏海灘主視覺
（assets/ref/natsuiro-egao/group.png），供歌詞 PV 的 ARTS 使用。
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
OUT = os.path.join(ROOT, 'assets/ref/natsuiro-egao/group.png')
W, H = 1920, 1080
rng = random.Random(20261224)
HORIZON = 520
SHORE = 748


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


def palm(base, x, base_y, height, lean, scale=1.0, flip=1):
    """海灘邊的椰子樹剪影。"""
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    trunk = (26, 78, 68, 255)
    leaf = (22, 110, 88, 255)
    leaf_hi = (46, 146, 106, 255)
    pts = []
    for k in range(31):
        t = k / 30
        px = x + lean * t * t * 260
        py = base_y - height * t
        pts.append((px, py))
    for i in range(len(pts) - 1):
        t = i / len(pts)
        wdt = int((26 - 10 * t) * scale)
        d.line([pts[i], pts[i + 1]], fill=trunk, width=max(4, wdt))
    tx, ty = pts[-1]
    for k in range(11):
        ang = math.pi * (0.05 + 0.9 * k / 10) * flip
        length = (300 + rng.randint(-40, 40)) * scale
        drop = 120 * scale + 60 * scale * math.sin(ang)
        ex = tx + math.cos(ang) * length * flip
        ey = ty + drop
        mx = (tx + ex) / 2
        my = min(ty, ey) - 60 * scale
        # 葉片：兩側鋸齒
        poly_top, poly_bot = [], []
        for s in range(13):
            u = s / 12
            bx = (1 - u) ** 2 * tx + 2 * (1 - u) * u * mx + u * u * ex
            by = (1 - u) ** 2 * ty + 2 * (1 - u) * u * my + u * u * ey
            nx, ny = -(ey - ty), (ex - tx)
            nl = math.hypot(nx, ny) or 1
            nx, ny = nx / nl, ny / nl
            span = (26 * math.sin(math.pi * u) + 4) * scale
            poly_top.append((bx + nx * span, by + ny * span))
            poly_bot.append((bx - nx * span, by - ny * span))
        d.polygon(poly_top + poly_bot[::-1], fill=leaf if k % 2 else leaf_hi)
    # 椰子
    for k in range(3):
        cx = tx + (k - 1) * 26 * scale
        cy = ty + 30 * scale
        r = 22 * scale
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(96, 66, 44, 255))
    return Image.alpha_composite(base, layer)


def main():
    img = vertical_gradient([
        (0.00, (12, 104, 206)),
        (0.28, (58, 164, 240)),
        (0.44, (150, 220, 252)),
        (0.48, (226, 246, 255)),
        (0.49, (60, 176, 232)),
        (0.62, (36, 150, 222)),
        (0.69, (120, 214, 238)),
        (0.695, (255, 238, 196)),
        (0.80, (255, 228, 170)),
        (1.00, (242, 198, 132)),
    ])

    # 太陽與放射光
    sun = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sun)
    sx, sy, sr = 1560, 168, 96
    sd.ellipse((sx - sr * 3.4, sy - sr * 3.4, sx + sr * 3.4, sy + sr * 3.4), fill=(255, 244, 190, 80))
    sd.ellipse((sx - sr, sy - sr, sx + sr, sy + sr), fill=(255, 252, 224, 255))
    img = add_glow(img, sun, 30, 0.9)
    img = Image.alpha_composite(img, sun)

    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for k in range(14):
        a0 = math.pi * 0.5 + (k - 7) * 0.16
        a1 = a0 + 0.055
        p1 = (sx + math.cos(a0) * 1500, sy + math.sin(a0) * 1500)
        p2 = (sx + math.cos(a1) * 1500, sy + math.sin(a1) * 1500)
        rd.polygon([(sx, sy), p1, p2], fill=(255, 252, 224, 26))
    rays = rays.filter(ImageFilter.GaussianBlur(6))
    img = Image.alpha_composite(img, rays)

    # 白雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    for cx, cy, sc in [(260, 150, 1.25), (860, 96, 1.0), (1300, 210, 0.9), (520, 300, 0.7), (1760, 320, 0.75)]:
        for _ in range(9):
            ox = rng.randint(-150, 150) * sc
            oy = rng.randint(-34, 34) * sc
            rw = rng.randint(70, 130) * sc
            rh = rng.randint(34, 58) * sc
            cd.ellipse((cx + ox - rw, cy + oy - rh, cx + ox + rw, cy + oy + rh), fill=(255, 255, 255, 190))
    clouds = clouds.filter(ImageFilter.GaussianBlur(16))
    img = Image.alpha_composite(img, clouds)

    # 海面波光
    sea = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sed = ImageDraw.Draw(sea)
    for _ in range(260):
        y = rng.randint(HORIZON + 8, SHORE - 6)
        x = rng.randint(-20, W)
        t = (y - HORIZON) / (SHORE - HORIZON)
        w = int(30 + 160 * t * rng.random())
        a = int(70 + 110 * (1 - abs(x - sx) / 1500))
        sed.line([(x, y), (x + w, y)], fill=(255, 255, 255, max(40, min(200, a))), width=2 if t < 0.6 else 3)
    for _ in range(26):
        y = rng.randint(HORIZON + 4, SHORE - 20)
        x = rng.randint(0, W)
        w = rng.randint(80, 320)
        sed.arc((x, y, x + w, y + 26), 200, 340, fill=(255, 255, 255, 150), width=3)
    # 岸邊白浪
    for k in range(3):
        y = SHORE - 6 + k * 8
        sed.line([(0, y), (W, y + 2)], fill=(255, 255, 255, 200 - k * 50), width=5 - k)
    sea = sea.filter(ImageFilter.GaussianBlur(0.8))
    img = Image.alpha_composite(img, sea)

    # 沙灘亮點
    sand = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sad = ImageDraw.Draw(sand)
    for _ in range(420):
        x = rng.randint(0, W)
        y = rng.randint(SHORE + 6, H)
        r = rng.choice([1, 1, 2])
        col = rng.choice([(255, 255, 255), (255, 236, 190), (226, 168, 104)])
        sad.ellipse((x - r, y - r, x + r, y + r), fill=col + (rng.randint(60, 150),))
    img = Image.alpha_composite(img, sand)

    # 左右椰子樹
    img = palm(img, 24, 860, 560, 0.75, 1.2, 1)
    img = palm(img, 1904, 850, 540, -0.75, 1.15, -1)

    # 沙灘上的光暈（角色背後）
    warm = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wmd = ImageDraw.Draw(warm)
    wmd.ellipse((220, 430, 1700, 1180), fill=(255, 250, 214, 96))
    warm = warm.filter(ImageFilter.GaussianBlur(80))
    img = Image.alpha_composite(img, warm)

    # 角色立繪：前排五人、後排四人
    meta = json.load(open(os.path.join(CAST, 'cast.json'), encoding='utf-8'))['hasunosora']
    # (cast 索引, 目標身高, 中心 x, 底部 y, 圖層)
    layout = [
        (1, 640, 420, 792, 'back'),
        (3, 640, 760, 800, 'back'),
        (4, 650, 1160, 796, 'back'),
        (5, 620, 1510, 790, 'back'),
        (2, 820, 250, 1104, 'front'),
        (6, 780, 610, 1112, 'front'),
        (0, 840, 960, 1118, 'front'),
        (7, 820, 1310, 1108, 'front'),
        (8, 790, 1670, 1108, 'front'),
    ]
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    placed = {}
    faces = [None] * len(meta)
    for idx, target_h, cx, bottom, layer in layout:
        info = meta[idx]
        im = Image.open(os.path.join(CAST, info['file'])).convert('RGBA')
        sc = target_h / im.height
        nw, nh = int(round(im.width * sc)), int(round(im.height * sc))
        im = im.resize((nw, nh), Image.LANCZOS)
        x = cx - nw // 2
        y = bottom - nh
        placed[idx] = (im, x, y, layer)
        shd.ellipse((cx - nw * 0.34, bottom - 34, cx + nw * 0.34, bottom + 22), fill=(120, 78, 40, 120))
        fx = int(round(x + info['headX'] * sc))
        fy = int(round(y + info['headY'] * sc))
        faces[idx] = [fx, fy]
    shadow = shadow.filter(ImageFilter.GaussianBlur(16))
    img = Image.alpha_composite(img, shadow)

    # 白色輪廓光
    rim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for idx, (im, x, y, layer) in placed.items():
        alpha = im.split()[3]
        glow = Image.new('RGBA', im.size, (255, 255, 255, 255))
        glow.putalpha(alpha.point(lambda v: int(v * 0.6)))
        rim.paste(glow, (x - 5, y - 4), glow)
    rim = rim.filter(ImageFilter.GaussianBlur(10))
    img = Image.alpha_composite(img, rim)

    for layer in ('back', 'front'):
        for idx, (im, x, y, lay) in placed.items():
            if lay == layer:
                img.alpha_composite(im, (x, y))

    # 前景：水花與星芒
    fx = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fx)
    for _ in range(70):
        x = rng.randint(0, W)
        y = rng.randint(60, H - 60)
        r = rng.choice([2, 3, 4, 6])
        col = rng.choice([(255, 255, 255), (255, 244, 180), (160, 232, 255), (255, 196, 226)])
        a = rng.randint(90, 210)
        fd.ellipse((x - r, y - r, x + r, y + r), fill=col + (a,))
        if r >= 4:
            fd.line([(x - r * 2.2, y), (x + r * 2.2, y)], fill=col + (a // 2,), width=2)
            fd.line([(x, y - r * 2.2), (x, y + r * 2.2)], fill=col + (a // 2,), width=2)
    for _ in range(16):
        x = rng.randint(60, W - 60)
        y = rng.randint(80, 520)
        s = rng.randint(14, 30)
        fd.polygon([(x, y - s), (x + s * 0.28, y - s * 0.28), (x + s, y), (x + s * 0.28, y + s * 0.28),
                    (x, y + s), (x - s * 0.28, y + s * 0.28), (x - s, y), (x - s * 0.28, y - s * 0.28)],
                   fill=(255, 255, 255, rng.randint(150, 230)))
    fx = fx.filter(ImageFilter.GaussianBlur(0.7))
    img = Image.alpha_composite(img, fx)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.convert('RGB').save(OUT, optimize=True)
    print('wrote', os.path.relpath(OUT, ROOT), img.size)
    print('faces:', json.dumps(faces))


if __name__ == '__main__':
    main()

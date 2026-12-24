#!/usr/bin/env python3
"""ブウェーのビヤビヤ / 所ジョージ（こちら葛飾区亀有公園前派出所 OP）的主視覺與封面。

以 assets/ref/cast/kochikame-0..3.png 四位巡查的透明全身立繪，合成 1920×1080 的
漫畫爆走風主視覺：放射狀黃橙速度線、網點、動作星芒與暖色地面，對應歌曲滿滿的元氣。

輸出：
  assets/ref/buwee-no-biyabiya/group.png   1920×1080 主視覺（pv.js ARTS）
  assets/ref/buwee-no-biyabiya/cover.jpg   720×720 播放器封面（v2.html）

用法：python3 tools/build-buwee-no-biyabiya-art.py
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
OUT = os.path.join(ROOT, 'assets/ref/buwee-no-biyabiya')

W, H = 1920, 1080

# (檔案, 主題色, 高度, 中心 x, 鞋底 y)
SLOTS = [
    ('kochikame-0.png', '#2b62b8', 905, 470, 1046),
    ('kochikame-1.png', '#e5a11f', 845, 905, 1040),
    ('kochikame-2.png', '#e84f8c', 855, 1290, 1042),
    ('kochikame-3.png', '#2c4f9e', 820, 1655, 1038),
]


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


def build():
    # 天空：蔚藍往上翻成奶油黃的元氣底色
    sky = gradient(W, 900, [
        (0.0, (22, 104, 196)),
        (0.45, (64, 170, 238)),
        (0.82, (168, 226, 250)),
        (1.0, (255, 243, 196)),
    ])
    canvas = Image.new('RGBA', (W, H), (255, 243, 196, 255))
    canvas.paste(Image.fromarray(sky.astype(np.uint8), 'RGB').convert('RGBA'), (0, 0))

    cx, cy = 960, 430

    # 放射狀速度線：黃白相間，從畫面中心爆發
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(28):
        a0 = i * math.tau / 28 + 0.06
        a1 = a0 + 0.055
        far = 1700
        col = (255, 246, 170, 86) if i % 2 == 0 else (255, 255, 255, 56)
        rd.polygon([(cx, cy), (cx + math.cos(a0) * far, cy + math.sin(a0) * far),
                    (cx + math.cos(a1) * far, cy + math.sin(a1) * far)], fill=col)
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(1.2)))

    # 中央大太陽光暈
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((cx - 420, cy - 420, cx + 420, cy + 420), fill=(255, 236, 140, 105))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))

    # 網點：四角與邊緣的普普風半色調
    dots = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    for gx in range(0, W, 34):
        for gy in range(0, H, 34):
            for (ox, oy, strength) in [(0, 0, 1.0), (W, 0, 1.0), (0, H, 0.8), (W, H, 0.8)]:
                dist = math.hypot(gx - ox, gy - oy)
                r = max(0.0, 13.0 * (1 - dist / 520.0)) * strength
                if r > 1.2:
                    dd.ellipse((gx - r, gy - r, gx + r, gy + r), fill=(20, 82, 160, 88))
    canvas.alpha_composite(dots)

    # 動作星芒與小星星
    fx = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fx)
    rnd = random.Random(2006)
    for x, y, r, col, pts in [
        (250, 190, 58, (255, 214, 74, 240), 4),
        (1710, 250, 46, (255, 255, 255, 235), 4),
        (1490, 130, 30, (255, 126, 108, 230), 4),
        (760, 150, 34, (255, 214, 74, 225), 4),
        (1120, 205, 22, (255, 255, 255, 220), 4),
    ]:
        star(fd, x, y, r, col, pts)
    for _ in range(26):
        x, y = rnd.randint(40, W - 40), rnd.randint(30, 620)
        r = rnd.randint(4, 11)
        star(fd, x, y, r, (255, 255, 255, rnd.randint(140, 220)), 4)
    canvas.alpha_composite(fx)

    # 地面：暖橘奶油色斜紋舞台
    ground_y = 1010
    ground = gradient(W, H - ground_y, [
        (0.0, (255, 220, 140)),
        (1.0, (238, 170, 88)),
    ])
    canvas.paste(Image.fromarray(ground.astype(np.uint8), 'RGB').convert('RGBA'), (0, ground_y))
    stripes = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stripes)
    for x in range(-200, W + 200, 120):
        sd.polygon([(x, ground_y), (x + 46, ground_y), (x - 30, H), (x - 76, H)], fill=(255, 246, 214, 105))
    canvas.alpha_composite(stripes)
    line = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(line)
    ld.line((0, ground_y, W, ground_y), fill=(255, 250, 230, 235), width=7)
    canvas.alpha_composite(line)

    # 四位巡查：先畫地面陰影，再依序貼上全身立繪
    faces = []
    for name, _color, h, x, base in SLOTS:
        img = Image.open(os.path.join(CAST, name)).convert('RGBA')
        scale = h / img.height
        nw, nh = int(round(img.width * scale)), h
        img = img.resize((nw, nh), Image.LANCZOS)
        shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        sh = ImageDraw.Draw(shadow)
        sw = int(nw * 0.46)
        sh.ellipse((x - sw, base - 26, x + sw, base + 30), fill=(60, 34, 12, 95))
        canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(12)))
        canvas.alpha_composite(img, (x - nw // 2, base - nh))
        # 頭部大致在身高上方 11% 處，供 ARTS.faces 標記
        faces.append((x, base - nh + int(nh * 0.13)))

    canvas.convert('RGB').save(os.path.join(OUT, 'group.png'), optimize=True)

    # 封面：置中裁切並縮成 720×720
    side = 1080
    cover = canvas.crop(((W - side) // 2, 0, (W + side) // 2, side)).convert('RGB')
    cover = cover.resize((720, 720), Image.LANCZOS)
    cover.save(os.path.join(OUT, 'cover.jpg'), quality=90, optimize=True)

    print('faces:', [[fx, fy] for fx, fy in faces])


if __name__ == '__main__':
    build()

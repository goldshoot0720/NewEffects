#!/usr/bin/env python3
"""いいことあるさ / THE COLLECTORS（こちら葛飾区亀有公園前派出所 ED）的主視覺。

使用 assets/ref/cast/kochikame-0..3.png（cast.json 的 kochikame 群，官方完整全身立繪），
合成 1920×1080 的晴朗藍天與亀有公園前草地，呼應「明日は晴れるさ／おひさまが呼んでるよ」。
同時印出 ARTS 的人臉錨點。

用法：python3 tools/build-ii-koto-aru-sa-group.py
"""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/ii-koto-aru-sa')
CAST = os.path.join(ROOT, 'assets/ref/cast/cast.json')
W, H = 1920, 1080

# 依 cast.json 的 kochikame 順序（両津・中川・麗子・大原）對應站位；
# 畫面由左至右為両津・大原・麗子・中川。x 為人物中心，h 為身高，base 為鞋底基準線。
SLOTS = [
    {'x': 300, 'h': 890, 'base': 1040},
    {'x': 1620, 'h': 850, 'base': 1038},
    {'x': 1200, 'h': 840, 'base': 1034},
    {'x': 700, 'h': 830, 'base': 1032},
]
ORDER = [3, 1, 2, 0]  # 両津最後疊在最前


def gradient(h, stops):
    canvas = np.zeros((h, W, 3), dtype=np.float32)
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


def main():
    cast = json.load(open(CAST, encoding='utf-8'))['kochikame']
    people = []
    for i, entry in enumerate(cast):
        img = Image.open(os.path.join(ROOT, 'assets/ref/cast', entry['file'])).convert('RGBA')
        people.append((img, entry['headX'], entry['headY']))

    # 晴空：深藍 → 天青 → 暖白地平線
    grad = gradient(H, [
        (0.0, (38, 108, 196)),
        (0.36, (94, 172, 236)),
        (0.72, (178, 224, 250)),
        (0.86, (255, 244, 210)),
        (1.0, (255, 250, 232)),
    ])
    canvas = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA')

    # 右上方的大太陽與光暈
    cx, cy, r = 1480, 215, 135
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((cx - r - 90, cy - r - 90, cx + r + 90, cy + r + 90), fill=(255, 232, 140, 95))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(55)))
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(20):
        a0 = i * math.tau / 20 + 0.05
        a1 = a0 + 0.06
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 1700, cy + math.sin(a0) * 1700),
                    (cx + math.cos(a1) * 1700, cy + math.sin(a1) * 1700)], fill=(255, 248, 200, 36))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(12)))
    sun = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sun)
    sd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 226, 108, 250))
    sd.ellipse((cx - r + 22, cy - r + 18, cx + r - 22, cy + r - 18), fill=(255, 242, 168, 210))
    canvas.alpha_composite(sun)

    # 蓬鬆白雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    for bx, by, s in [(240, 195, 1.0), (760, 135, 0.78), (1180, 340, 0.62), (1700, 430, 0.7)]:
        for dx, dy, rr in [(-90, 18, 52), (-30, -10, 72), (42, -4, 66), (108, 20, 48), (10, 30, 58)]:
            cd.ellipse((bx + dx * s - rr * s, by + dy * s - rr * s,
                        bx + dx * s + rr * s, by + dy * s + rr * s), fill=(255, 255, 255, 215))
    canvas.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(4)))

    # 亀有公園前的草坡、步道與柵欄
    ground = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(ground)
    g.ellipse((-260, 875, W + 260, 1420), fill=(126, 196, 106, 255))
    g.ellipse((-140, 950, W + 140, 1480), fill=(96, 170, 84, 255))
    g.rectangle((0, 1010, W, H), fill=(238, 224, 186, 255))
    g.rectangle((0, 1004, W, 1018), fill=(255, 248, 228, 255))
    for x in range(30, W, 150):
        g.rectangle((x, 960, x + 9, 1008), fill=(248, 245, 236, 235))
    g.rectangle((0, 968, W, 978), fill=(248, 245, 236, 235))
    canvas.alpha_composite(ground)

    # 鞋底陰影
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh = ImageDraw.Draw(shade)
    for s in SLOTS:
        sh.ellipse((s['x'] - 140, s['base'] - 20, s['x'] + 140, s['base'] + 26), fill=(40, 70, 36, 130))
    canvas.alpha_composite(shade.filter(ImageFilter.GaussianBlur(14)))

    faces = [None] * len(people)
    for i in ORDER:
        img, hx, hy = people[i]
        slot = SLOTS[i]
        scale = slot['h'] / img.height
        dw, dh = int(round(img.width * scale)), slot['h']
        dx = int(round(slot['x'] - dw / 2))
        dy = int(round(slot['base'] - dh))
        sprite = img.resize((dw, dh), Image.LANCZOS)
        canvas.alpha_composite(sprite, (dx, dy))
        faces[i] = [int(round(dx + hx * scale)), int(round(dy + hy * scale))]

    os.makedirs(REF, exist_ok=True)
    out = os.path.join(REF, 'group.png')
    canvas.convert('RGB').save(out, optimize=True)
    print(out, 'faces:', faces)


if __name__ == '__main__':
    main()

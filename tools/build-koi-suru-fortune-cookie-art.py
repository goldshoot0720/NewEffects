#!/usr/bin/env python3
"""いきづらい部！「恋するフォーチュンクッキー」（AKB48 カバー）的主視覺。

使用官方角色頁的透明全身立繪 assets/ref/cast/ikizurai-0..3.png
（高橋ポルカ、麻布麻衣、五桐 玲、駒形花火，與封面上的四位成員一致），
合成 1920×1080 的繽紛幸運餅乾舞台：粉紅→檸檬黃→薄荷綠的晴空、放射光芒、
紅黃綠藍紙吹雪（呼應封面上的彩帶與服裝配色）、兩側的幸運餅乾與愛心、
白色舞台地板，四位成員一字排開，高橋ポルカ站中間偏左。
同時印出 ARTS 的人臉錨點（依 cast 順序 0–3）。

輸出：
  assets/ref/koi-suru-fortune-cookie/group.png   1920×1080 主視覺

用法：python3 tools/build-koi-suru-fortune-cookie-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/koi-suru-fortune-cookie')
W, H = 1920, 1080

# (cast 索引, x 中心, 腳底 y, 身高)
SLOTS = [
    (0, 800, 1045, 880),   # 高橋ポルカ（主唱，中間偏左）
    (1, 1210, 1040, 850),  # 麻布麻衣
    (2, 290, 1010, 800),   # 五桐 玲
    (3, 1640, 1010, 800),  # 駒形花火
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


def heart(d, cx, cy, s, fill):
    pts = []
    for i in range(60):
        a = i * math.tau / 60
        x = 16 * math.sin(a) ** 3
        y = -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
        pts.append((cx + x * s / 16, cy + y * s / 16))
    d.polygon(pts, fill=fill)


def cookie(d, cx, cy, r, rot, fill=(246, 190, 96, 255), edge=(214, 146, 54, 255)):
    """幸運餅乾：兩個半圓摺片疊成的摺紙造型。"""
    layer = Image.new('RGBA', (int(r * 3), int(r * 3)), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    c = r * 1.5
    # 後片
    ld.pieslice((c - r, c - r * 0.72, c + r, c + r * 1.28), 180, 360, fill=edge)
    # 前片（略小、偏下）
    ld.pieslice((c - r * 0.92, c - r * 0.42, c + r * 0.92, c + r * 1.42), 185, 355, fill=fill)
    # 中央摺痕
    ld.arc((c - r * 0.78, c - r * 0.28, c + r * 0.78, c + r * 0.74), 200, 340, fill=edge, width=max(3, int(r * 0.07)))
    # 紙籤
    ld.rounded_rectangle((c - r * 0.2, c - r * 0.92, c + r * 0.2, c - r * 0.1), radius=int(r * 0.06), fill=(255, 255, 255, 245))
    layer = layer.rotate(rot, resample=Image.BICUBIC, expand=False)
    return layer, (int(cx - c), int(cy - c))


def build():
    # 粉紅 → 檸檬黃 → 薄荷綠的晴空
    base = gradient(W, H, [
        (0.0, (255, 178, 208)),
        (0.34, (255, 232, 170)),
        (0.68, (206, 244, 214)),
        (1.0, (168, 226, 244)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 中央放射光芒
    cx, cy = 960, 520
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(32):
        a0 = i * math.tau / 32 + 0.03
        a1 = a0 + 0.055
        col = (255, 255, 255, 82) if i % 2 == 0 else (255, 255, 255, 46)
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 1700, cy + math.sin(a0) * 1700),
                    (cx + math.cos(a1) * 1700, cy + math.sin(a1) * 1700)], fill=col)
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(2)))

    # 彩色圓點（封面彩帶配色）
    dots = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    rng = random.Random(20261225)
    palette = [(255, 92, 128), (255, 204, 64), (96, 200, 120), (86, 160, 244), (255, 140, 70), (176, 124, 236)]
    for _ in range(90):
        x, y = rng.uniform(30, W - 30), rng.uniform(30, 700)
        r = rng.uniform(8, 26)
        dd.ellipse((x - r, y - r, x + r, y + r), fill=palette[rng.randrange(len(palette))] + (rng.randrange(70, 130),))
    canvas.alpha_composite(dots.filter(ImageFilter.GaussianBlur(1)))

    # 幸運餅乾與愛心
    for cx0, cy0, r, rot in [(180, 250, 150, -18), (1745, 240, 160, 16), (960, 150, 100, 8)]:
        layer, pos = cookie(None, cx0, cy0, r, rot)
        canvas.alpha_composite(layer, pos)
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(deco)
    for hx, hy, s, col in [(430, 170, 30, (255, 96, 140)), (1500, 150, 26, (255, 96, 140)),
                           (1180, 220, 20, (255, 150, 90)), (700, 240, 18, (255, 150, 90)),
                           (150, 520, 22, (255, 110, 160)), (1790, 520, 24, (255, 110, 160))]:
        heart(hd, hx, hy, s, col + (210,))
    canvas.alpha_composite(deco)

    # 白色舞台地板
    floor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(floor)
    fd.ellipse((-160, 880, W + 160, H + 320), fill=(255, 252, 246, 210))
    canvas.alpha_composite(floor)

    # 彩色紙吹雪
    conf = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(conf)
    for _ in range(150):
        x, y = rng.uniform(40, W - 40), rng.uniform(40, H - 40)
        if 500 < x < 1450 and 200 < y < 1000:
            continue
        s = rng.uniform(8, 20)
        col = palette[rng.randrange(len(palette))] + (rng.randrange(160, 240),)
        if rng.random() < 0.5:
            cd.ellipse((x, y, x + s, y + s), fill=col)
        else:
            cd.rectangle((x, y, x + s * 1.6, y + s * 0.7), fill=col)
    canvas.alpha_composite(conf)

    cast = json.load(open(os.path.join(CAST, 'cast.json'), encoding='utf-8'))['ikizurai']
    faces = [None] * 4
    for idx, x, foot, height in SLOTS:
        meta = cast[idx]
        img = Image.open(os.path.join(CAST, meta['file'])).convert('RGBA')
        scale = height / img.height
        w = max(1, int(round(img.width * scale)))
        h = max(1, int(round(img.height * scale)))
        sp = img.resize((w, h), Image.LANCZOS)
        left = int(round(x - w / 2))
        top = int(round(foot - h))
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse((x - w * 0.34, foot - 26, x + w * 0.34, foot + 18), fill=(120, 80, 110, 70))
        canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
        canvas.alpha_composite(sp, (left, top))
        fx = left + meta['headX'] * scale
        fy = top + meta['headY'] * scale
        faces[idx] = [int(round(fx)), int(round(fy))]

    canvas.convert('RGB').save(os.path.join(REF, 'group.png'))
    print('faces:', json.dumps(faces))


if __name__ == '__main__':
    build()

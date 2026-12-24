#!/usr/bin/env python3
"""いきづらい部！「大胆! Party time!」（イキヅライブ！ LOVELIVE! BLUEBIRD）的主視覺。

使用官方角色頁的透明全身立繪 assets/ref/cast/ikizurai-6.png、ikizurai-7.png、ikizurai-8.png，
合成 1920×1080 的派對舞台：官方歌詞影片縮圖的亮藍外框、粉紅／檸檬黃／薄荷綠斜紋、
水玉圓點、三角旗與氣球，Plumina 三人（春宮ゆくり、此花輝夜、山田真緑）站上舞台。
同時印出 ARTS 的人臉錨點（依 cast 順序：春宮ゆくり、此花輝夜、山田真緑）。

輸出：
  assets/ref/daitan-party-time/group.png   1920×1080 主視覺

用法：python3 tools/build-daitan-party-time-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/daitan-party-time')
W, H = 1920, 1080

# 三人：(cast 索引, x 中心, 腳底 y, 身高)，由左至右為山田真緑、此花輝夜、春宮ゆくり
SLOTS = [
    (8, 360, 1080, 920),
    (7, 960, 1095, 960),
    (6, 1560, 1080, 900),
]
ORDER = [6, 7, 8]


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


def cloud(d, cx, cy, s, fill):
    for dx, dy, r in [(-0.9, 0.1, 0.55), (-0.3, -0.15, 0.7), (0.45, -0.05, 0.62), (1.0, 0.15, 0.45), (0, 0.2, 0.75)]:
        d.ellipse((cx + (dx - r) * s, cy + (dy - r * 0.8) * s, cx + (dx + r) * s, cy + (dy + r * 0.8) * s), fill=fill)


def balloon(d, cx, cy, rx, ry, fill, hi):
    d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=fill)
    d.polygon([(cx - rx * 0.16, cy + ry * 0.92), (cx + rx * 0.16, cy + ry * 0.92), (cx, cy + ry * 1.16)], fill=fill)
    d.ellipse((cx - rx * 0.52, cy - ry * 0.62, cx - rx * 0.14, cy - ry * 0.28), fill=hi)
    d.line([(cx, cy + ry * 1.16), (cx + rx * 0.28, cy + ry * 1.9), (cx - rx * 0.12, cy + ry * 2.5)], fill=(255, 255, 255, 210), width=4)


def build():
    # 派對天空：亮藍 → 淺藍 → 粉黃
    base = gradient(W, H, [
        (0.0, (34, 150, 236)),
        (0.36, (118, 208, 252)),
        (0.66, (255, 232, 190)),
        (1.0, (255, 190, 214)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 斜向糖果條紋（粉紅、檸檬黃、薄荷綠、天空藍）
    stripes = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stripes)
    stripe_colors = [(255, 122, 178, 64), (255, 222, 92, 62), (124, 228, 172, 56), (116, 200, 255, 54)]
    band = 120
    for i, k in enumerate(range(-H, W + H, band)):
        col = stripe_colors[i % len(stripe_colors)]
        sd.polygon([(k, 0), (k + band * 0.5, 0), (k + band * 0.5 + H, H), (k + H, H)], fill=col)
    canvas.alpha_composite(stripes.filter(ImageFilter.GaussianBlur(1)))

    # 中央放射光芒
    cx, cy = 960, 600
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(28):
        a0 = i * math.tau / 28 + 0.03
        a1 = a0 + 0.07
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 1700, cy + math.sin(a0) * 1700),
                    (cx + math.cos(a1) * 1700, cy + math.sin(a1) * 1700)], fill=(255, 255, 255, 78))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(3)))

    # 水玉圓點
    dots = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    rng0 = random.Random(20260707)
    for gy in range(40, H, 120):
        for gx in range(40, W, 120):
            ox = gx + (60 if (gy // 120) % 2 else 0)
            col = [(255, 255, 255, 120), (255, 214, 102, 130), (255, 138, 188, 120), (128, 222, 255, 120)][rng0.randrange(4)]
            r = rng0.choice([12, 16, 20])
            dd.ellipse((ox - r, gy - r, ox + r, gy + r), fill=col)
    canvas.alpha_composite(dots)

    # 白雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    cloud(cd, 250, 250, 150, (255, 255, 255, 200))
    cloud(cd, 1620, 200, 170, (255, 255, 255, 190))
    cloud(cd, 960, 130, 130, (255, 255, 255, 160))
    canvas.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(3)))

    # 舞台地板：粉白透視格子
    floor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(floor)
    fd.polygon([(0, 890), (W, 890), (W, H), (0, H)], fill=(255, 246, 252, 150))
    for i in range(-8, 17):
        x0 = 960 + (i - 0.5) * 150
        x1 = 960 + (i + 0.5) * 150
        if i % 2 == 0:
            fd.polygon([(960 + (x0 - 960) * 0.42, 890), (960 + (x1 - 960) * 0.42, 890), (x1, H), (x0, H)], fill=(255, 190, 222, 96))
    canvas.alpha_composite(floor)
    edge = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(edge).rectangle((0, 884, W, 896), fill=(255, 255, 255, 220))
    canvas.alpha_composite(edge)

    # 三角旗（上方兩串）
    flags = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fgd = ImageDraw.Draw(flags)
    flag_cols = [(255, 105, 165), (255, 214, 64), (92, 200, 255), (120, 226, 160), (176, 132, 246)]
    for x0, x1, y0, y1, sag, n in [(40, 900, 60, 150, 70, 15), (1020, 1880, 60, 150, 70, 15)]:
        for k in range(n):
            u0, u1 = k / n, (k + 1) / n
            px0 = x0 + (x1 - x0) * u0
            px1 = x0 + (x1 - x0) * u1
            py0 = y0 + (y1 - y0) * u0 + math.sin(math.pi * u0) * sag
            py1 = y0 + (y1 - y0) * u1 + math.sin(math.pi * u1) * sag
            mx = (px0 + px1) / 2
            my = (py0 + py1) / 2 + 66
            fgd.polygon([(px0, py0), (px1, py1), (mx, my)], fill=flag_cols[k % len(flag_cols)] + (235,))
        pts = [(x0 + (x1 - x0) * k / 30, y0 + (y1 - y0) * k / 30 + math.sin(math.pi * k / 30) * sag) for k in range(31)]
        fgd.line(pts, fill=(255, 255, 255, 235), width=5)
    canvas.alpha_composite(flags)

    # 氣球（左右下角）
    bal = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bal)
    for bx, by, rx, ry, col, hi in [
        (120, 690, 70, 86, (255, 112, 168, 240), (255, 220, 235, 220)),
        (225, 790, 62, 76, (255, 214, 64, 240), (255, 246, 205, 230)),
        (70, 830, 58, 72, (108, 200, 255, 240), (220, 244, 255, 230)),
        (1800, 690, 70, 86, (120, 226, 160, 240), (220, 255, 232, 230)),
        (1695, 790, 62, 76, (176, 132, 246, 240), (234, 222, 255, 230)),
        (1850, 830, 58, 72, (255, 138, 92, 240), (255, 226, 208, 230)),
    ]:
        balloon(bd, bx, by, rx, ry, col, hi)
    canvas.alpha_composite(bal)

    # 亮藍外框（呼應官方歌詞影片縮圖）
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fr = ImageDraw.Draw(frame)
    fr.rounded_rectangle((18, 18, W - 18, H - 18), radius=44, outline=(24, 132, 226, 255), width=26)
    fr.rounded_rectangle((46, 46, W - 46, H - 46), radius=30, outline=(255, 255, 255, 235), width=8)
    canvas.alpha_composite(frame)

    # 紙吹雪
    rng = random.Random(20260707)
    conf = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd2 = ImageDraw.Draw(conf)
    palette = [(255, 110, 160), (255, 210, 70), (90, 200, 255), (140, 230, 150), (255, 150, 80), (170, 130, 240)]
    for _ in range(190):
        x, y = rng.uniform(60, W - 60), rng.uniform(60, H - 60)
        if 520 < x < 1400 and 300 < y < 920:
            continue
        s = rng.uniform(7, 20)
        col = palette[rng.randrange(len(palette))] + (rng.randrange(160, 240),)
        if rng.random() < 0.5:
            cd2.ellipse((x, y, x + s, y + s), fill=col)
        else:
            cd2.rectangle((x, y, x + s * 1.6, y + s * 0.7), fill=col)
    canvas.alpha_composite(conf)

    cast = json.load(open(os.path.join(CAST, 'cast.json'), encoding='utf-8'))['ikizurai']
    faces = [None] * len(cast)
    # 由左至右畫三人：山田真緑、此花輝夜、春宮ゆくり
    for idx, x, foot, height in SLOTS:
        meta = cast[idx]
        img = Image.open(os.path.join(CAST, meta['file'])).convert('RGBA')
        scale = height / img.height
        w = max(1, int(round(img.width * scale)))
        h = max(1, int(round(img.height * scale)))
        sp = img.resize((w, h), Image.LANCZOS)
        left = int(round(x - w / 2))
        top = int(round(foot - h))
        # 腳下的柔和陰影
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse((x - w * 0.34, foot - 26, x + w * 0.34, foot + 18), fill=(70, 50, 120, 86))
        canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
        canvas.alpha_composite(sp, (left, top))
        fx = left + meta['headX'] * scale
        fy = top + meta['headY'] * scale
        faces[idx] = [int(round(fx)), int(round(fy))]

    canvas.convert('RGB').save(os.path.join(REF, 'group.png'))
    # 依 cast 順序（春宮ゆくり、此花輝夜、山田真緑）輸出
    print('faces:', json.dumps([faces[i] for i in ORDER]))


if __name__ == '__main__':
    build()

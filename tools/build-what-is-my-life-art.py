#!/usr/bin/env python3
"""いきづらい部！「What is my LIFE?」（イキヅライブ！ LOVELIVE! BLUEBIRD）的主視覺。

使用官方角色頁的透明全身立繪 assets/ref/cast/ikizurai-0..9.png，
合成 1920×1080 的「始まりたい？」晴空舞台：官方歌詞影片縮圖的亮藍外框、黃色放射光芒、
白色雲朵與紙吹雪，十位成員分前後兩排站在舞台上。
同時印出 ARTS 的人臉錨點（依 cast 順序 0–9）。

輸出：
  assets/ref/what-is-my-life/group.png   1920×1080 主視覺

用法：python3 tools/build-what-is-my-life-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/what-is-my-life')
W, H = 1920, 1080

# 後排（0–4）與前排（5–9）：(x 中心, 腳底 y, 身高)
SLOTS = [
    (300, 880, 730), (640, 860, 700), (960, 880, 760), (1280, 860, 700), (1620, 880, 730),
    (190, 1060, 830), (580, 1050, 800), (960, 1070, 860), (1340, 1050, 800), (1730, 1060, 830),
]
ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]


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


def build():
    # 晴空：亮藍 → 淺藍 → 檸檬黃
    base = gradient(W, H, [
        (0.0, (38, 140, 224)),
        (0.42, (120, 205, 250)),
        (0.78, (255, 246, 200)),
        (1.0, (255, 226, 130)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 中央放射光芒
    cx, cy = 960, 560
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(30):
        a0 = i * math.tau / 30 + 0.04
        a1 = a0 + 0.06
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 1600, cy + math.sin(a0) * 1600),
                    (cx + math.cos(a1) * 1600, cy + math.sin(a1) * 1600)], fill=(255, 255, 255, 74))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(3)))

    # 白雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    cloud(cd, 240, 250, 150, (255, 255, 255, 190))
    cloud(cd, 1620, 210, 170, (255, 255, 255, 180))
    cloud(cd, 940, 140, 120, (255, 255, 255, 150))
    canvas.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(3)))

    # 舞台地板：白色透視梯形
    floor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(floor)
    fd.polygon([(0, 900), (W, 900), (W, H), (0, H)], fill=(255, 252, 240, 120))
    canvas.alpha_composite(floor)

    # 亮藍外框（呼應官方歌詞影片縮圖）
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fr = ImageDraw.Draw(frame)
    fr.rounded_rectangle((18, 18, W - 18, H - 18), radius=44, outline=(28, 120, 220, 255), width=26)
    fr.rounded_rectangle((46, 46, W - 46, H - 46), radius=30, outline=(255, 255, 255, 235), width=8)
    canvas.alpha_composite(frame)

    # 紙吹雪
    rng = random.Random(20260512)
    conf = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd2 = ImageDraw.Draw(conf)
    palette = [(255, 110, 160), (255, 210, 70), (90, 200, 255), (140, 230, 150), (255, 150, 80), (170, 130, 240)]
    for _ in range(140):
        x, y = rng.uniform(60, W - 60), rng.uniform(60, H - 60)
        if 500 < x < 1420 and 260 < y < 900:
            continue
        s = rng.uniform(7, 18)
        col = palette[rng.randrange(len(palette))] + (rng.randrange(150, 235),)
        if rng.random() < 0.5:
            cd2.ellipse((x, y, x + s, y + s), fill=col)
        else:
            cd2.rectangle((x, y, x + s * 1.5, y + s * 0.7), fill=col)
    canvas.alpha_composite(conf)

    cast = json.load(open(os.path.join(CAST, 'cast.json'), encoding='utf-8'))['ikizurai']
    faces = [None] * len(cast)
    # 先畫後排（0–4），再畫前排（5–9）
    for row in (0, 1):
        for k in range(5):
            idx = ORDER[row * 5 + k]
            meta = cast[idx]
            img = Image.open(os.path.join(CAST, meta['file'])).convert('RGBA')
            x, foot, height = SLOTS[row * 5 + k]
            scale = height / img.height
            w = max(1, int(round(img.width * scale)))
            h = max(1, int(round(img.height * scale)))
            sp = img.resize((w, h), Image.LANCZOS)
            left = int(round(x - w / 2))
            top = int(round(foot - h))
            # 腳下的柔和陰影
            sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(sh).ellipse((x - w * 0.34, foot - 26, x + w * 0.34, foot + 18), fill=(40, 70, 120, 90))
            canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
            canvas.alpha_composite(sp, (left, top))
            fx = left + meta['headX'] * scale
            fy = top + meta['headY'] * scale
            faces[idx] = [int(round(fx)), int(round(fy))]

    canvas.convert('RGB').save(os.path.join(REF, 'group.png'))
    print('faces:', json.dumps(faces))


if __name__ == '__main__':
    build()

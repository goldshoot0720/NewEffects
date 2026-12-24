#!/usr/bin/env python3
"""いきづらい部！「REGAIN AGAIN LLLLOVE」（イキヅライブ！ LOVELIVE! BLUEBIRD）的主視覺。

使用官方角色頁的透明全身立繪 assets/ref/cast/ikizurai-0..9.png，
合成 1920×1080 的「取り戻せよ」霓虹夜空舞台：深靛紫到洋紅的漸層、中央發光愛心與放射光芒、
青藍星芒與彩紙，十位成員分前後兩排站在舞台上，底部疊上桃紅「REGAIN AGAIN LLLLOVE」標題。
同時印出 ARTS 的人臉錨點（依 cast 順序 0–9）。

輸出：
  assets/ref/regain-again/group.png   1920×1080 主視覺

用法：python3 tools/build-regain-again-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/regain-again')
W, H = 1920, 1080

# 後排（0–4）與前排（5–9）：(x 中心, 腳底 y, 身高)
SLOTS = [
    (310, 880, 700), (650, 860, 680), (960, 880, 750), (1270, 860, 680), (1610, 880, 700),
    (190, 1060, 800), (580, 1050, 780), (960, 1070, 840), (1340, 1050, 780), (1730, 1060, 800),
]
ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

FONT_ROUND = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'
FONT_JP = '/System/Library/Fonts/ヒラギノ角ゴシック W8.ttc'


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


def radial_glow(w, h, cx, cy, rx, ry, color, strength):
    ys, xs = np.mgrid[0:h, 0:w]
    d = ((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2
    a = np.clip(1 - d, 0, 1) ** 2 * strength
    layer = np.zeros((h, w, 4), dtype=np.float32)
    layer[..., 0] = color[0]
    layer[..., 1] = color[1]
    layer[..., 2] = color[2]
    layer[..., 3] = a
    return Image.fromarray(layer.astype(np.uint8), 'RGBA')


def heart_points(cx, cy, s, n=160):
    pts = []
    for i in range(n):
        t = math.tau * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * s / 16, cy - y * s / 16))
    return pts


def star4(d, cx, cy, r, fill, inner=0.34):
    pts = []
    for i in range(8):
        ang = math.pi / 4 * i - math.pi / 2
        rad = r if i % 2 == 0 else r * inner
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts, fill=fill)


def build():
    # 霓虹夜空：深靛紫 → 紫 → 洋紅 → 桃紅
    base = gradient(W, H, [
        (0.0, (22, 9, 64)),
        (0.34, (62, 18, 118)),
        (0.66, (146, 26, 150)),
        (0.86, (222, 40, 138)),
        (1.0, (255, 108, 176)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 中央洋紅與青藍光暈
    canvas.alpha_composite(radial_glow(W, H, 960, 470, 760, 620, (255, 120, 200), 0.55))
    canvas.alpha_composite(radial_glow(W, H, 300, 260, 520, 420, (70, 200, 255), 0.28))
    canvas.alpha_composite(radial_glow(W, H, 1640, 300, 560, 440, (255, 210, 80), 0.22))

    # 中央放射光芒
    cx, cy = 960, 480
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(34):
        a0 = i * math.tau / 34 + 0.03
        a1 = a0 + 0.055
        col = (255, 255, 255, 60) if i % 2 == 0 else (130, 230, 255, 46)
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 1700, cy + math.sin(a0) * 1700),
                    (cx + math.cos(a1) * 1700, cy + math.sin(a1) * 1700)], fill=col)
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(4)))

    # 中央發光愛心（呼應官方歌詞影片的粉紅愛心）
    heart_glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(heart_glow)
    hd.polygon(heart_points(960, 360, 330), fill=(255, 105, 190, 150))
    canvas.alpha_composite(heart_glow.filter(ImageFilter.GaussianBlur(42)))
    heart = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hd2 = ImageDraw.Draw(heart)
    hd2.polygon(heart_points(960, 350, 230), fill=(255, 150, 214, 200))
    hd2.polygon(heart_points(960, 342, 190), fill=(255, 214, 240, 190))
    canvas.alpha_composite(heart.filter(ImageFilter.GaussianBlur(3)))

    # 舞台地板：亮面粉紅透視梯形與聚光
    floor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(floor)
    fd.polygon([(0, 905), (W, 905), (W, H), (0, H)], fill=(255, 232, 246, 96))
    fd.ellipse((360, 880, 1560, 1010), fill=(255, 255, 255, 80))
    canvas.alpha_composite(floor.filter(ImageFilter.GaussianBlur(2)))

    # 霓虹外框：青藍外線與桃紅內線
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fr = ImageDraw.Draw(frame)
    fr.rounded_rectangle((18, 18, W - 18, H - 18), radius=46, outline=(64, 210, 255, 235), width=14)
    fr.rounded_rectangle((40, 40, W - 40, H - 40), radius=32, outline=(255, 92, 178, 235), width=8)
    canvas.alpha_composite(frame)

    # 星芒與彩紙
    rng = random.Random(20260206)
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    palette = [(255, 240, 130), (120, 225, 255), (255, 130, 200), (190, 150, 255), (140, 255, 210), (255, 255, 255)]
    for _ in range(110):
        x, y = rng.uniform(50, W - 50), rng.uniform(50, H - 50)
        if 520 < x < 1400 and 120 < y < 880:
            continue
        col = palette[rng.randrange(len(palette))]
        if rng.random() < 0.55:
            star4(dd, x, y, rng.uniform(8, 26), col + (rng.randrange(170, 245),))
        else:
            s = rng.uniform(6, 15)
            dd.ellipse((x, y, x + s, y + s), fill=col + (rng.randrange(150, 230),))
    # 舞台前緣的彩紙
    for _ in range(46):
        x, y = rng.uniform(60, W - 60), rng.uniform(900, 1050)
        col = palette[rng.randrange(len(palette))]
        s = rng.uniform(8, 16)
        if rng.random() < 0.5:
            dd.rectangle((x, y, x + s * 1.6, y + s * 0.7), fill=col + (210,))
        else:
            dd.ellipse((x, y, x + s, y + s), fill=col + (210,))
    canvas.alpha_composite(deco)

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
            ImageDraw.Draw(sh).ellipse((x - w * 0.34, foot - 26, x + w * 0.34, foot + 18), fill=(50, 20, 90, 110))
            canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
            canvas.alpha_composite(sp, (left, top))
            fx = left + meta['headX'] * scale
            fy = top + meta['headY'] * scale
            faces[idx] = [int(round(fx)), int(round(fy))]

    # 標題：REGAIN AGAIN / LLLLOVE（桃紅字、白邊、深紫陰影）
    title = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(title)
    f_small = ImageFont.truetype(FONT_ROUND, 96)
    f_big = ImageFont.truetype(FONT_ROUND, 188)

    def draw_centered(d, text, font, y, fill, stroke, stroke_w, shadow=(34, 8, 70)):
        bbox = d.textbbox((0, 0), text, font=font, stroke_width=stroke_w)
        tw = bbox[2] - bbox[0]
        x = (W - tw) / 2 - bbox[0]
        d.text((x + 7, y + 9), text, font=font, fill=shadow + (190,), stroke_width=stroke_w, stroke_fill=shadow + (190,))
        d.text((x, y), text, font=font, fill=fill, stroke_width=stroke_w, stroke_fill=stroke)

    draw_centered(td, 'REGAIN AGAIN', f_small, 742, (255, 70, 165, 255), (255, 255, 255, 255), 10)
    draw_centered(td, 'LLL LOVE', f_big, 820, (255, 70, 165, 255), (255, 255, 255, 255), 14)
    # 左上角團名
    f_jp = ImageFont.truetype(FONT_JP, 50)
    td.text((70, 54), 'いきづらい部！', font=f_jp, fill=(255, 255, 255, 240), stroke_width=5, stroke_fill=(58, 16, 120, 235))
    f_en = ImageFont.truetype(FONT_ROUND, 26)
    td.text((72, 118), 'IKIZURAI-BU!  LOVELIVE! BLUEBIRD', font=f_en, fill=(140, 235, 255, 245), stroke_width=3, stroke_fill=(30, 10, 70, 220))
    canvas.alpha_composite(title)

    canvas.convert('RGB').save(os.path.join(REF, 'group.png'))
    print('faces:', json.dumps(faces))


if __name__ == '__main__':
    build()

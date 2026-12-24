#!/usr/bin/env python3
"""Plumina（いきづらい部！）「君じゃなきゃダメみたい」的主視覺。

使用官方角色頁的透明全身立繪 assets/ref/cast/ikizurai-6/7/8.png
（春宮ゆくり・此花輝夜・山田真緑），合成 1920×1080 的官方 Lyric Video 風格舞台：
水藍與白色格紋、斜向白色緞帶、粉彩「会いたい」對話泡泡、亮藍圓角外框。
同時印出 ARTS 的人臉錨點（依 cast 順序：ゆくり、輝夜、真緑）。

輸出：
  assets/ref/kimi-ja-nakya/group.png   1920×1080 主視覺
  assets/ref/kimi-ja-nakya/cover.jpg   720×720 封面（官方影片縮圖裁切）

用法：python3 tools/build-kimi-ja-nakya-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/kimi-ja-nakya')
W, H = 1920, 1080

JP_FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
EN_FONT = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'

# 左：春宮ゆくり(6)、中：此花輝夜(7)、右：山田真緑(8)
SLOTS = [
    (6, 452, 1048, 840),
    (7, 960, 1072, 950),
    (8, 1468, 1042, 820),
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


def bubble(canvas, cx, cy, r, color, text, font, tilt=0.0):
    """粉彩對話泡泡：圓形＋右下小尾巴，中央白字。"""
    size = int(r * 3)
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size // 2
    d.ellipse((c - r, c - r, c + r, c + r), fill=color + (238,))
    # 小尾巴
    d.ellipse((c + r * 0.45, c + r * 0.55, c + r * 0.95, c + r * 1.05), fill=color + (238,))
    d.ellipse((c - r * 0.82, c - r * 0.86, c - r * 0.42, c - r * 0.58), fill=(255, 255, 255, 110))
    bbox = d.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text((c - tw / 2 - bbox[0], c - th / 2 - bbox[1]), text, font=font, fill=(255, 255, 255, 255))
    if tilt:
        layer = layer.rotate(tilt, resample=Image.BICUBIC, expand=True)
    canvas.alpha_composite(layer, (int(cx - layer.width / 2), int(cy - layer.height / 2)))


def build():
    base = gradient(W, H, [
        (0.0, (228, 252, 255)),
        (0.45, (255, 255, 255)),
        (0.75, (214, 248, 252)),
        (1.0, (178, 238, 246)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 淡青格紋（上下邊緣）
    check = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(check)
    cell = 96
    for gy in range(0, H // cell + 1):
        for gx in range(0, W // cell + 1):
            if (gx + gy) % 2:
                continue
            y = gy * cell
            alpha = 40 if y < 300 or y > 800 else 16
            cd.rectangle((gx * cell, y, gx * cell + cell, y + cell), fill=(120, 224, 240, alpha))
    canvas.alpha_composite(check)

    # 斜向白色緞帶（像官方縮圖的成員名帶）
    ribbons = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ribbons)
    rd.polygon([(-120, 760), (2040, 480), (2040, 610), (-120, 890)], fill=(255, 255, 255, 205))
    rd.polygon([(-120, 180), (2040, 470), (2040, 540), (-120, 250)], fill=(255, 255, 255, 150))
    canvas.alpha_composite(ribbons)

    # 緞帶上的粉彩名字
    en_big = ImageFont.truetype(EN_FONT, 96)
    en_small = ImageFont.truetype(EN_FONT, 58)
    names = [
        ('YUKURI', 300, 772, 96, (250, 150, 190, 215), -10.5),
        ('AURORA', 1290, 690, 96, (250, 120, 190, 215), -10.5),
        ('MIDORI', 540, 150, 96, (120, 205, 235, 200), -10.5),
    ]
    for text, x, y, sz, col, ang in names:
        f = ImageFont.truetype(EN_FONT, sz)
        layer = Image.new('RGBA', (1400, 260), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.text((30, 30), text, font=f, fill=col)
        layer = layer.rotate(ang, resample=Image.BICUBIC, expand=True)
        canvas.alpha_composite(layer, (x, y))

    # 柔光暈
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((520, 20, 1400, 1000), fill=(255, 255, 255, 140))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))

    cast = json.load(open(os.path.join(CAST, 'cast.json'), encoding='utf-8'))['ikizurai']
    faces = []
    # 先畫左右，再畫中央主唱
    for idx, x, foot, height in sorted(SLOTS, key=lambda s: s[0] == 7):
        meta = cast[idx]
        img = Image.open(os.path.join(CAST, meta['file'])).convert('RGBA')
        scale = height / img.height
        w = max(1, int(round(img.width * scale)))
        h = max(1, int(round(img.height * scale)))
        sp = img.resize((w, h), Image.LANCZOS)
        left = int(round(x - w / 2))
        top = int(round(foot - h))
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse((x - w * 0.30, foot - 28, x + w * 0.30, foot + 20), fill=(40, 120, 150, 80))
        canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
        canvas.alpha_composite(sp, (left, top))
        faces.append([idx, int(round(left + meta['headX'] * scale)), int(round(top + meta['headY'] * scale))])
    faces.sort(key=lambda f: f[0])

    # 粉彩「会いたい」泡泡（前方）
    jp_big = ImageFont.truetype(JP_FONT, 78)
    jp_mid = ImageFont.truetype(JP_FONT, 66)
    palette = [(116, 208, 236), (247, 160, 200), (138, 220, 160), (255, 255, 255)]
    bubbles = [
        (230, 520, 108, palette[0], '会', -8),
        (372, 610, 96, palette[1], 'い', 6),
        (520, 545, 104, palette[2], 'た', -5),
        (660, 620, 92, palette[3], 'い', 8),
        (1260, 548, 104, palette[0], '会', 5),
        (1400, 630, 96, palette[1], 'い', -7),
        (1552, 556, 106, palette[2], 'た', 4),
        (1700, 632, 94, palette[3], 'い', -6),
    ]
    for cx, cy, r, col, ch, tilt in bubbles:
        if col == (255, 255, 255):
            # 白泡泡改用深一點的粉彩字，避免白字消失
            layer = Image.new('RGBA', (r * 3, r * 3), (0, 0, 0, 0))
            d = ImageDraw.Draw(layer)
            c = r * 3 // 2
            d.ellipse((c - r, c - r, c + r, c + r), fill=(255, 255, 255, 242), outline=(120, 214, 238, 255), width=7)
            bbox = d.textbbox((0, 0), ch, font=jp_big)
            d.text((c - (bbox[2] - bbox[0]) / 2 - bbox[0], c - (bbox[3] - bbox[1]) / 2 - bbox[1]), ch,
                   font=jp_big, fill=(90, 190, 226, 255))
            layer = layer.rotate(tilt, resample=Image.BICUBIC, expand=True)
            canvas.alpha_composite(layer, (int(cx - layer.width / 2), int(cy - layer.height / 2)))
        else:
            bubble(canvas, cx, cy, r, col, ch, jp_big, tilt)

    # 星芒與小圓點
    rng = random.Random(20260610)
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    for _ in range(70):
        x, y = rng.uniform(70, W - 70), rng.uniform(70, H - 70)
        if 560 < x < 1360 and 120 < y < 960:
            continue
        if rng.random() < 0.5:
            r = rng.uniform(5, 13)
            col = rng.choice([(255, 150, 200), (120, 215, 240), (255, 225, 110), (150, 230, 170)])
            dd.ellipse((x - r, y - r, x + r, y + r), fill=col + (rng.randrange(150, 230),))
        else:
            s = rng.uniform(12, 26)
            col = (255, 255, 255, rng.randrange(170, 240))
            dd.polygon([(x, y - s), (x + s * 0.28, y - s * 0.28), (x + s, y), (x + s * 0.28, y + s * 0.28),
                        (x, y + s), (x - s * 0.28, y + s * 0.28), (x - s, y), (x - s * 0.28, y - s * 0.28)], fill=col)
    canvas.alpha_composite(deco)

    # 亮藍圓角外框（呼應官方 Lyric Video）
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fr = ImageDraw.Draw(frame)
    fr.rounded_rectangle((16, 16, W - 16, H - 16), radius=46, outline=(24, 168, 224, 255), width=28)
    fr.rounded_rectangle((48, 48, W - 48, H - 48), radius=28, outline=(255, 255, 255, 235), width=8)
    canvas.alpha_composite(frame)

    canvas.convert('RGB').save(os.path.join(REF, 'group.png'))
    print('faces:', json.dumps(faces))

    # 封面：官方影片縮圖置中裁成 720×720
    src = os.path.join(ROOT, '.zwork/kimi-ja-nakya/cover-max.jpg')
    if os.path.exists(src):
        im = Image.open(src).convert('RGB')
        s = im.height
        left = (im.width - s) // 2
        im.crop((left, 0, left + s, s)).resize((720, 720), Image.LANCZOS).save(
            os.path.join(REF, 'cover.jpg'), quality=90)


if __name__ == '__main__':
    build()

#!/usr/bin/env python3
"""Everybody Can Do! / TOKIO（こちら葛飾区亀有公園前派出所 OP2）的主視覺與封面。

沿用 tools/cutout-kochikame.py 切好的官方全身立繪（assets/ref/cast/kochikame-0..3.png，intact），
以「青空・高架公路・龜有街景」合成 1920×1080 主視覺，呼應歌詞的
「街へダイビング」「青空」「渋滞続きの Highway」「dive into paradise」。

輸出：
  assets/ref/everybody-can-do/group.png   1920×1080 主視覺
  assets/ref/everybody-can-do/cover.jpg   播放器封面（同主視覺）

用法：python3 tools/build-everybody-can-do-art.py
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/everybody-can-do')
CAST = os.path.join(ROOT, 'assets/ref/cast')
W, H = 1920, 1080

# 官方角色頁由左至右：両津勘吉、中川圭一、秋本・カトリーヌ・麗子、大原大次郎
FILES = ['kochikame-0.png', 'kochikame-1.png', 'kochikame-2.png', 'kochikame-3.png']
# 頭部錨點（相對切圖左上角），與 cast.json 的 headX/headY 一致
HEADS = [(204, 127), (190, 127), (115, 135), (270, 177)]
SLOTS = [
    {'x': 265, 'h': 800, 'base': 1048},
    {'x': 705, 'h': 820, 'base': 1050},
    {'x': 1195, 'h': 840, 'base': 1052},
    {'x': 1630, 'h': 800, 'base': 1048},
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
    # 盛夏青空 → 地平線的暖白，呼應 OP2 的爽朗疾走感
    sky = gradient(W, 760, [
        (0.0, (16, 104, 214)),
        (0.40, (48, 162, 240)),
        (0.76, (132, 216, 250)),
        (1.0, (255, 246, 214)),
    ])
    canvas = Image.new('RGBA', (W, H), (255, 246, 214, 255))
    canvas.paste(Image.fromarray(sky.astype(np.uint8), 'RGB').convert('RGBA'), (0, 0))

    # 右上角大太陽與放射光
    cx, cy, r = 1520, 230, 150
    halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(halo).ellipse((cx - r - 110, cy - r - 110, cx + r + 110, cy + r + 110),
                                 fill=(255, 228, 132, 96))
    canvas.alpha_composite(halo.filter(ImageFilter.GaussianBlur(60)))
    sun = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sun).ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 250, 204, 250))
    canvas.alpha_composite(sun)

    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(18):
        a0 = i * math.tau / 18 + 0.06
        a1 = a0 + 0.05
        far = 1600
        rd.polygon([(cx, cy), (cx + math.cos(a0) * far, cy + math.sin(a0) * far),
                    (cx + math.cos(a1) * far, cy + math.sin(a1) * far)], fill=(255, 252, 214, 28))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(12)))

    # 蓬鬆夏雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    for bx, by, s in [(250, 190, 1.05), (830, 130, 0.80), (1230, 330, 0.62), (520, 360, 0.55), (1740, 420, 0.5)]:
        for k, (ox, oy, rr) in enumerate([(-90, 12, 44), (-40, -12, 62), (25, -22, 72),
                                          (88, -4, 54), (140, 16, 38), (10, 20, 52)]):
            cd.ellipse((bx + ox * s - rr * s, by + oy * s - rr * s,
                        bx + ox * s + rr * s, by + oy * s + rr * s),
                       fill=(255, 255, 255, 215 if k < 4 else 175))
    canvas.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(2)))

    # 遠處的海鷗
    birds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(birds)
    for bx, by, s in [(470, 235, 1.0), (535, 268, 0.7), (1010, 250, 0.85), (1075, 280, 0.6), (1820, 330, 0.8)]:
        bd.arc((bx - 18 * s, by - 10 * s, bx, by + 8 * s), 200, 340, fill=(40, 86, 142, 180), width=max(1, int(3 * s)))
        bd.arc((bx, by - 10 * s, bx + 18 * s, by + 8 * s), 200, 340, fill=(40, 86, 142, 180), width=max(1, int(3 * s)))
    canvas.alpha_composite(birds)

    # 地平線遠景：龜有街景（商店街屋頂、公寓、高架橋墩）
    skyline = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(skyline)
    rnd = random.Random(1996)
    x = -20
    while x < W + 40:
        bw = rnd.randint(46, 110)
        bh = rnd.randint(70, 190)
        top = 760 - bh
        col = (rnd.randint(120, 156), rnd.randint(170, 206), rnd.randint(226, 246), 235)
        sd.rectangle((x, top, x + bw, 760), fill=col)
        for wy in range(top + 16, 744, 26):
            for wx in range(x + 10, x + bw - 12, 22):
                if rnd.random() < 0.75:
                    sd.rectangle((wx, wy, wx + 10, wy + 13), fill=(255, 255, 255, 150))
        x += bw + rnd.randint(4, 16)
    canvas.alpha_composite(skyline.filter(ImageFilter.GaussianBlur(0.6)))

    # 路面：由近而遠的暖灰柏油，中央高架公路的透視收束
    road = gradient(W, H - 760, [
        (0.0, (206, 214, 224)),
        (0.30, (150, 160, 176)),
        (1.0, (74, 84, 104)),
    ])
    road_img = Image.fromarray(road.astype(np.uint8), 'RGB').convert('RGBA')
    canvas.paste(road_img, (0, 760))
    # 地平線的暖色天光
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.rectangle((0, 730, W, 790), fill=(255, 236, 190, 150))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(24)))

    # 高架道路：中央消失點 (960, 758)，往兩側展開的車道
    lanes = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lanes)
    vx, vy = 960, 758
    for side in (-1, 1):
        # 路肩與護欄
        ld.polygon([(vx + side * 26, vy), (vx + side * 54, vy),
                    (vx + side * 1260, H), (vx + side * 1010, H)], fill=(246, 248, 252, 220))
        ld.polygon([(vx + side * 30, vy), (vx + side * 44, vy),
                    (vx + side * 1180, H), (vx + side * 1120, H)], fill=(60, 72, 96, 230))
    # 中央分隔島
    ld.polygon([(vx - 8, vy), (vx + 8, vy), (vx + 46, H), (vx - 46, H)], fill=(240, 244, 250, 235))
    ld.polygon([(vx - 3, vy), (vx + 3, vy), (vx + 14, H), (vx - 14, H)], fill=(255, 214, 92, 240))
    # 車道虛線：沿透視方向由遠而近拉長
    for side in (-1, 1):
        for k in range(11):
            t0 = k / 11.0
            t1 = t0 + 0.045
            y0 = vy + (H - vy) * (t0 ** 1.9)
            y1 = vy + (H - vy) * (t1 ** 1.9)
            half0 = 8 + (H - vy) * (t0 ** 1.9) * 0.52
            half1 = 8 + (H - vy) * (t1 ** 1.9) * 0.52
            ld.polygon([(vx + side * half0 * 0.52 - 4 * (1 + t0 * 4), y0),
                        (vx + side * half0 * 0.52 + 4 * (1 + t0 * 4), y0),
                        (vx + side * half1 * 0.52 + 4 * (1 + t1 * 4), y1),
                        (vx + side * half1 * 0.52 - 4 * (1 + t1 * 4), y1)], fill=(255, 255, 255, 225))
    canvas.alpha_composite(lanes.filter(ImageFilter.GaussianBlur(0.7)))

    # 速度線：從消失點往外放射的白色細線
    speed = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    spd = ImageDraw.Draw(speed)
    rnd2 = random.Random(2002)
    for _ in range(46):
        ang = rnd2.uniform(0.12, math.pi - 0.12)
        r0 = rnd2.uniform(300, 520)
        r1 = r0 + rnd2.uniform(180, 420)
        x0, y0 = vx + math.cos(ang) * r0 * 1.5, vy - math.sin(ang) * r0 * 0.45
        x1, y1 = vx + math.cos(ang) * r1 * 1.5, vy - math.sin(ang) * r1 * 0.45
        if y0 > 760:
            continue
        spd.line((x0, y0, x1, y1), fill=(255, 255, 255, rnd2.randint(70, 150)), width=rnd2.choice([2, 3, 4]))
    canvas.alpha_composite(speed.filter(ImageFilter.GaussianBlur(1.2)))

    # 路旁街燈與電線桿剪影
    props = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(props)
    for px, ph in [(120, 560), (1790, 600)]:
        pd.rectangle((px - 6, H - ph, px + 6, H), fill=(54, 66, 90, 235))
        pd.line((px, H - ph + 30, px + 110, H - ph + 10), fill=(54, 66, 90, 235), width=7)
        pd.ellipse((px + 96, H - ph + 2, px + 126, H - ph + 20), fill=(255, 240, 170, 245))
    canvas.alpha_composite(props)

    # 速度感的閃光
    spark = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sp = ImageDraw.Draw(spark)
    for _ in range(40):
        x, y = rnd.uniform(40, W - 40), rnd.uniform(40, 520)
        star(sp, x, y, rnd.choice([6, 9, 12]), (255, 252, 214, rnd.randint(120, 215)), 4)
    canvas.alpha_composite(spark)

    # 人物腳底陰影與人物
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    for s in SLOTS:
        shd.ellipse((s['x'] - 135, s['base'] - 18, s['x'] + 135, s['base'] + 26), fill=(24, 32, 52, 130))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))

    faces = [None] * len(FILES)
    for i, (fn, head, slot) in enumerate(zip(FILES, HEADS, SLOTS)):
        img = Image.open(os.path.join(CAST, fn)).convert('RGBA')
        scale = slot['h'] / img.height
        dw, dh = int(round(img.width * scale)), slot['h']
        dx = int(round(slot['x'] - dw / 2))
        dy = int(round(slot['base'] - dh))
        sprite = img.resize((dw, dh), Image.LANCZOS)
        canvas.alpha_composite(sprite, (dx, dy))
        faces[i] = [int(round(dx + head[0] * scale)), int(round(dy + head[1] * scale))]

    return canvas.convert('RGB'), faces


def main():
    os.makedirs(REF, exist_ok=True)
    img, faces = build()
    img.save(os.path.join(REF, 'group.png'))
    img.save(os.path.join(REF, 'cover.jpg'), quality=90)
    print('faces:', faces)


if __name__ == '__main__':
    main()

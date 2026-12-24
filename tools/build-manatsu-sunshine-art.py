#!/usr/bin/env python3
"""常夏☆サンシャイン / みらくらぱーく！ カバー 的主視覺。

使用 assets/ref/hasunosora/ 的官方全身立繪（大沢瑠璃乃、藤島慈、安養寺姫芽），
合成 1920×1080 的盛夏海灘：晴空、烈日、海平線、浪花與沙灘，呼應歌詞的
「太陽も嫉妬しちゃう」「裸足でいこう」「常夏☆サンシャイン」「水しぶきあげ」。
同時印出 ARTS 的人臉錨點。

輸出：
  assets/ref/manatsu-sunshine/group.png   1920×1080 主視覺

用法：python3 tools/build-manatsu-sunshine-art.py
"""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/manatsu-sunshine')
SRC = os.path.join(ROOT, 'assets/ref/hasunosora')
W, H = 1920, 1080

# 由左至右：安養寺姫芽、大沢瑠璃乃（主唱置中）、藤島慈
PEOPLE = [
    {'file': 'anyoji-hime-full.png', 'x': 330, 'h': 850, 'base': 1042, 'head': (310, 205)},
    {'file': 'osawa-rurino-full.png', 'x': 960, 'h': 900, 'base': 1050, 'head': (222, 238)},
    {'file': 'fujishima-megumi-full.png', 'x': 1590, 'h': 860, 'base': 1042, 'head': (366, 255)},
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
        rr = r if i % 2 == 0 else r * 0.34
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def build():
    horizon = 640
    sky = gradient(W, horizon + 20, [
        (0.0, (10, 78, 168)),
        (0.34, (46, 152, 232)),
        (0.72, (130, 212, 250)),
        (1.0, (255, 248, 216)),
    ])
    canvas = Image.new('RGBA', (W, H), (255, 244, 208, 255))
    canvas.paste(Image.fromarray(sky.astype(np.uint8), 'RGB').convert('RGBA'), (0, 0))

    # 右上方烈日與放射光
    cx, cy, r = 1560, 200, 132
    halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(halo).ellipse((cx - r - 120, cy - r - 120, cx + r + 120, cy + r + 120),
                                 fill=(255, 230, 130, 100))
    canvas.alpha_composite(halo.filter(ImageFilter.GaussianBlur(64)))
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(22):
        a0 = i * math.tau / 22 + 0.04
        a1 = a0 + 0.045
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 1750, cy + math.sin(a0) * 1750),
                    (cx + math.cos(a1) * 1750, cy + math.sin(a1) * 1750)], fill=(255, 252, 208, 30))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(10)))
    sun = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sun)
    sd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 244, 170, 252))
    sd.ellipse((cx - r + 20, cy - r + 18, cx + r - 20, cy + r - 18), fill=(255, 252, 214, 230))
    canvas.alpha_composite(sun)

    # 蓬鬆夏雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    for bx, by, s in [(240, 185, 1.05), (760, 120, 0.78), (1130, 300, 0.6),
                      (480, 360, 0.55), (1750, 400, 0.62), (1020, 170, 0.45)]:
        for k, (ox, oy, rr) in enumerate([(-90, 12, 44), (-40, -12, 62), (25, -22, 72),
                                          (88, -4, 54), (140, 16, 38), (10, 20, 52)]):
            cd.ellipse((bx + ox * s - rr * s, by + oy * s - rr * s,
                        bx + ox * s + rr * s, by + oy * s + rr * s),
                       fill=(255, 255, 255, 220 if k < 4 else 180))
    canvas.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(2)))

    # 遠處海鳥
    birds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(birds)
    for bx, by, s in [(500, 250, 1.0), (566, 284, 0.7), (1120, 235, 0.85), (1186, 266, 0.6), (1830, 330, 0.75)]:
        bd.arc((bx - 18 * s, by - 10 * s, bx, by + 8 * s), 200, 340, fill=(36, 84, 142, 185), width=max(1, int(3 * s)))
        bd.arc((bx, by - 10 * s, bx + 18 * s, by + 8 * s), 200, 340, fill=(36, 84, 142, 185), width=max(1, int(3 * s)))
    canvas.alpha_composite(birds)

    # 海面：翡翠藍到淺青，白浪線條
    sea = gradient(W, 300, [
        (0.0, (14, 126, 190)),
        (0.30, (22, 160, 206)),
        (0.70, (62, 198, 222)),
        (1.0, (150, 234, 236)),
    ])
    canvas.paste(Image.fromarray(sea.astype(np.uint8), 'RGB').convert('RGBA'), (0, horizon))
    waves = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(waves)
    for i, y in enumerate(range(horizon + 22, 920, 34)):
        amp = 5 + i * 1.3
        pts = [(x, y + math.sin(x / (90 + i * 14) + i * 1.7) * amp) for x in range(-20, W + 40, 24)]
        wd.line(pts, fill=(255, 255, 255, 90 + (i % 3) * 30), width=3 if i < 3 else 5)
    for x, y, s in [(180, 700, 1.0), (640, 742, 0.7), (1320, 716, 0.9), (1720, 760, 0.75), (940, 790, 0.55)]:
        for k in range(4):
            wd.arc((x - 40 * s + k * 18 * s, y - 14 * s, x + k * 18 * s, y + 14 * s), 200, 340,
                   fill=(255, 255, 255, 170), width=3)
    canvas.alpha_composite(waves.filter(ImageFilter.GaussianBlur(0.6)))

    # 沙灘
    sand = gradient(W, 220, [
        (0.0, (255, 238, 190)),
        (0.35, (255, 226, 162)),
        (1.0, (244, 198, 122)),
    ])
    canvas.paste(Image.fromarray(sand.astype(np.uint8), 'RGB').convert('RGBA'), (0, 870))
    foam = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(foam)
    for k, (dy, al, wd_) in enumerate([(0, 210, 26), (14, 130, 12), (30, 70, 8)]):
        pts = [(x, 872 + dy + math.sin(x / 150 + k) * 10 + math.sin(x / 57 + k * 2) * 4)
               for x in range(-20, W + 40, 20)]
        fd.line(pts, fill=(255, 255, 255, al), width=wd_)
    canvas.alpha_composite(foam.filter(ImageFilter.GaussianBlur(3)))

    # 左上角椰子葉
    leaf = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(leaf)
    for i in range(7):
        ang = 0.18 + i * 0.19
        L = 300 + (i % 3) * 46
        tip = (-40 + math.cos(ang) * L, -30 + math.sin(ang) * L)
        mid = ((-40 + tip[0]) / 2, (-30 + tip[1]) / 2 - 26)
        ld.polygon([(-30, -30), mid, tip, (mid[0] + 12, mid[1] + 26)], fill=(34, 138, 76, 235))
        ld.line([(-30, -30), tip], fill=(18, 104, 56, 230), width=4)
    canvas.alpha_composite(leaf)

    # 沙灘上的彩色沙灘球
    ball = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bl = ImageDraw.Draw(ball)
    bx, by, br = 1730, 1000, 62
    bl.ellipse((bx - br, by - br, bx + br, by + br), fill=(255, 255, 255, 255))
    for a0, col in [(0, (255, 92, 108, 255)), (60, (255, 208, 70, 255)), (120, (70, 190, 230, 255)),
                    (180, (255, 92, 108, 255)), (240, (255, 208, 70, 255)), (300, (70, 190, 230, 255))]:
        bl.pieslice((bx - br, by - br, bx + br, by + br), a0, a0 + 60, fill=col)
    bl.ellipse((bx - br, by - br, bx + br, by + br), outline=(255, 255, 255, 230), width=5)
    bl.ellipse((bx - 34, by - 40, bx - 2, by - 22), fill=(255, 255, 255, 150))
    canvas.alpha_composite(ball)

    # 腳底陰影
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh = ImageDraw.Draw(shade)
    for p in PEOPLE:
        sh.ellipse((p['x'] - 150, p['base'] - 20, p['x'] + 150, p['base'] + 24), fill=(120, 82, 34, 120))
    canvas.alpha_composite(shade.filter(ImageFilter.GaussianBlur(14)))

    faces = []
    for p in PEOPLE:
        img = Image.open(os.path.join(SRC, p['file'])).convert('RGBA')
        scale = p['h'] / img.height
        dw, dh = int(round(img.width * scale)), p['h']
        dx = int(round(p['x'] - dw / 2))
        dy = int(round(p['base'] - dh))
        sprite = img.resize((dw, dh), Image.LANCZOS)
        canvas.alpha_composite(sprite, (dx, dy))
        fx = dx + p['head'][0] * scale
        fy = dy + p['head'][1] * scale
        faces.append((int(round(fx)), int(round(fy))))

    # 閃亮星芒
    sparkle = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sp = ImageDraw.Draw(sparkle)
    for x, y, rr, col in [(150, 120, 16, (255, 255, 255, 230)), (420, 520, 12, (255, 246, 190, 220)),
                          (1040, 90, 14, (255, 255, 255, 220)), (1300, 480, 10, (255, 246, 190, 210)),
                          (760, 600, 11, (255, 255, 255, 210)), (1860, 560, 12, (255, 255, 255, 210)),
                          (90, 620, 9, (255, 255, 255, 200))]:
        star(sp, x, y, rr, col)
    canvas.alpha_composite(sparkle)

    out = canvas.convert('RGB')
    out.save(os.path.join(REF, 'group.png'))
    print('faces =', [[x, y] for x, y in faces])


if __name__ == '__main__':
    build()

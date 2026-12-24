#!/usr/bin/env python3
"""高橋ポルカ（CV.綾咲穂音）from いきづらい部！「浅草Guilty Girlの歌」的主視覺。

使用官方角色頁的透明全身立繪 assets/ref/asakusa-guilty-girl/src/01_polka.png，
合成 1920×1080 的淺草流行拼貼：官方歌詞影片縮圖的檸檬黃斜紋底、青綠白格紋邊、
水玉點點（歌詞「スカート中は水玉」）、放射線與金色紙吹雪（「花吹雪」「金のスペシャル」），
左下角是淺草雷門大燈籠、右側是五重塔剪影（「浅草」「川のほとり」「屋台」）。
同時印出 ARTS 的人臉錨點。

輸出：
  assets/ref/asakusa-guilty-girl/group.png   1920×1080 主視覺

用法：python3 tools/build-asakusa-guilty-girl-art.py
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/asakusa-guilty-girl')
SRC = os.path.join(REF, 'src/01_polka.png')
W, H = 1920, 1080

# 官方立繪裁切框與頭部錨點（與 cast.json 的 ikizurai 第 0 位一致）
CROP = (59, 36, 59 + 682, 36 + 1068)
HEAD = (388, 175)
X, HEIGHT, BASE = 960, 1000, 1050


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


def checker_band(canvas, y0, rows, cell=44):
    """青綠與白色的格紋邊條，呼應官方歌詞影片縮圖。"""
    d = ImageDraw.Draw(canvas)
    cols = W // cell + 2
    for r in range(rows):
        for c in range(cols):
            col = (34, 195, 230, 255) if (r + c) % 2 == 0 else (255, 255, 255, 255)
            d.rectangle((c * cell, y0 + r * cell, (c + 1) * cell, y0 + (r + 1) * cell), fill=col)


def build():
    # 檸檬黃底，微微往下轉暖
    base = gradient(W, H, [
        (0.0, (255, 246, 140)),
        (0.45, (255, 234, 86)),
        (1.0, (255, 214, 64)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 斜向亮紋
    stripes = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stripes)
    for i in range(-12, 34):
        x0 = i * 96
        sd.polygon([(x0, 0), (x0 + 44, 0), (x0 + 44 + 620, H), (x0 + 620, H)], fill=(255, 255, 255, 52))
    canvas.alpha_composite(stripes)

    # 中央放射線
    cx, cy = 960, 560
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(28):
        a0 = i * math.tau / 28 + 0.05
        a1 = a0 + 0.055
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 1500, cy + math.sin(a0) * 1500),
                    (cx + math.cos(a1) * 1500, cy + math.sin(a1) * 1500)], fill=(255, 255, 255, 70))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(4)))

    # 上下青綠白格紋邊（先畫，讓立繪站在邊條前面）
    checker_band(canvas, 0, 2)
    checker_band(canvas, H - 88, 2)

    # 主唱背後的白色光暈
    halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(halo).ellipse((cx - 430, cy - 430, cx + 430, cy + 430), fill=(255, 255, 255, 150))
    canvas.alpha_composite(halo.filter(ImageFilter.GaussianBlur(26)))

    # 淺草：左下的雷門大燈籠、右側的五重塔剪影
    asakusa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ad = ImageDraw.Draw(asakusa)
    # 五重塔（右側）
    px, pbase = 1690, 980
    for k, (tw, th) in enumerate([(250, 92), (222, 88), (196, 84), (170, 80), (146, 78)]):
        y = pbase - 120 - k * 128
        ad.polygon([(px - tw, y), (px + tw, y), (px + tw - 34, y - 34), (px - tw + 34, y - 34)], fill=(226, 92, 70, 175))
        ad.rectangle((px - tw + 62, y - 34 - th, px + tw - 62, y - 34), fill=(247, 150, 96, 160))
    ad.rectangle((px - 10, pbase - 160, px + 10, pbase - 60), fill=(214, 84, 66, 185))
    ad.polygon([(px - 46, pbase - 60), (px + 46, pbase - 60), (px + 30, pbase + 20), (px - 30, pbase + 20)], fill=(214, 84, 66, 185))
    # 雷門燈籠（左下）
    lx, ly = 190, 820
    ad.rectangle((lx - 96, ly - 250, lx + 96, ly - 205), fill=(58, 44, 38, 205))      # 上蓋
    ad.rectangle((lx - 110, ly + 110, lx + 110, ly + 150), fill=(58, 44, 38, 205))    # 下座
    ad.ellipse((lx - 132, ly - 212, lx + 132, ly + 124), fill=(232, 68, 58, 215))     # 燈籠本體
    for k in range(-3, 4):
        ad.line((lx + k * 34, ly - 205, lx + k * 34, ly + 118), fill=(190, 44, 40, 140), width=4)
    ad.rectangle((lx - 120, ly - 46, lx + 120, ly + 46), fill=(255, 250, 236, 235))
    for k, ch in enumerate(['雷', '門']):
        pass  # 字樣以兩道墨線示意，不依賴系統字型
    ad.rectangle((lx - 78, ly - 26, lx - 30, ly + 26), fill=(44, 30, 24, 225))
    ad.rectangle((lx + 30, ly - 26, lx + 78, ly + 26), fill=(44, 30, 24, 225))
    canvas.alpha_composite(asakusa.filter(ImageFilter.GaussianBlur(0.8)))

    # 水玉點點：青、白、粉、洋紅
    rnd = random.Random(20250827)
    dots = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    palette = [(34, 195, 230, 200), (255, 255, 255, 220), (255, 120, 170, 190), (255, 96, 150, 150), (110, 222, 244, 170)]
    for _ in range(64):
        x = rnd.uniform(40, W - 40)
        y = rnd.uniform(150, H - 150)
        if abs(x - cx) < 300 and y > 180:
            continue
        r = rnd.choice([10, 14, 18, 24, 32])
        col = rnd.choice(palette)
        dd.ellipse((x - r, y - r, x + r, y + r), fill=col)
    canvas.alpha_composite(dots)

    # 金色紙吹雪（花吹雪／金のスペシャル）
    confetti = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(confetti)
    for _ in range(90):
        x = rnd.uniform(0, W)
        y = rnd.uniform(60, H - 80)
        if abs(x - cx) < 250 and 150 < y < 1000:
            continue
        s = rnd.uniform(5, 12)
        ang = rnd.uniform(0, math.pi)
        col = rnd.choice([(255, 255, 255, 230), (255, 226, 120, 240), (255, 170, 200, 230), (130, 228, 246, 230)])
        cd.polygon([(x + math.cos(ang) * s, y + math.sin(ang) * s),
                    (x - math.sin(ang) * s * 0.5, y + math.cos(ang) * s * 0.5),
                    (x - math.cos(ang) * s, y - math.sin(ang) * s),
                    (x + math.sin(ang) * s * 0.5, y - math.cos(ang) * s * 0.5)], fill=col)
    canvas.alpha_composite(confetti)

    # 腳底陰影
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shade).ellipse((X - 190, BASE - 26, X + 190, BASE + 22), fill=(150, 100, 24, 110))
    canvas.alpha_composite(shade.filter(ImageFilter.GaussianBlur(16)))

    # 高橋ポルカ全身立繪
    img = Image.open(SRC).convert('RGBA').crop(CROP)
    scale = HEIGHT / img.height
    dw, dh = int(round(img.width * scale)), HEIGHT
    dx = int(round(X - dw / 2))
    dy = int(round(BASE - dh))
    canvas.alpha_composite(img.resize((dw, dh), Image.LANCZOS), (dx, dy))
    face = (int(round(dx + HEAD[0] * scale)), int(round(dy + HEAD[1] * scale)))

    # 星芒
    sparkle = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sp = ImageDraw.Draw(sparkle)
    for x, y, rr, col in [(330, 210, 18, (255, 255, 255, 235)), (1500, 160, 20, (255, 255, 255, 235)),
                          (1230, 300, 13, (255, 255, 255, 220)), (620, 360, 12, (255, 246, 190, 225)),
                          (1620, 620, 14, (255, 255, 255, 215)), (420, 620, 11, (255, 255, 255, 210)),
                          (1380, 900, 12, (255, 246, 190, 210)), (760, 120, 10, (255, 255, 255, 205))]:
        star(sp, x, y, rr, col)
    canvas.alpha_composite(sparkle)

    out = canvas.convert('RGB')
    out.save(os.path.join(REF, 'group.png'))
    print('faces =', [[face[0], face[1]]])


if __name__ == '__main__':
    build()

#!/usr/bin/env python3
"""スポーツ！スポーツ！スポーツ！／高坂海美（CV：上田麗奈）：合成 1920×1080 主視覺 group.png。

素材：官方單曲封面「THE IDOLM@STER MILLION LIVE! M@STER SPARKLE 04」截圖裁出的封面
（assets/ref/sports-sports-sports/cover.jpg，422×414），取封面中央的插畫區域放進右側相片卡；
左側以晴空藍→向日葵黃→活力橘→桃紅漸層、放射光束、斜向跑道條紋與啞鈴／星星圖案，
配上三行直排的大標題「スポーツ！スポーツ！スポーツ！」與歌手名。
輸出：assets/ref/sports-sports-sports/group.png（PV 的 ARTS.sportsSports 主視覺）。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "sports-sports-sports")
SRC = os.path.join(REF, "cover.jpg")
OUT = os.path.join(REF, "group.png")
W, H = 1920, 1080


def find_font(pattern, fallback):
    hits = sorted(glob.glob(pattern))
    return hits[0] if hits else fallback


F_JP9 = find_font("/System/Library/Fonts/*W9.ttc", "/System/Library/Fonts/Hiragino Sans GB.ttc")
F_JP7 = find_font("/System/Library/Fonts/*W7.ttc", F_JP9)
F_JP6 = find_font("/System/Library/Fonts/*W6.ttc", F_JP9)
F_DIN = "/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf"


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.truetype(F_JP9, size)


def vgrad(size, stops):
    w, h = size
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        col = stops[-1][1]
        for i in range(len(stops) - 1):
            t0, c0 = stops[i]
            t1, c1 = stops[i + 1]
            if t0 <= t <= t1:
                k = (t - t0) / max(1e-9, t1 - t0)
                col = tuple(int(c0[j] + (c1[j] - c0[j]) * k) for j in range(3))
                break
        for x in range(w):
            px[x, y] = col
    return img.convert("RGBA")


random.seed(29)
# 晴空藍 → 青空 → 向日葵黃 → 活力橘 → 桃紅
bg = vgrad((W, H), [(0.0, (18, 104, 196)), (0.34, (56, 178, 238)), (0.55, (150, 226, 240)),
                    (0.68, (255, 232, 120)), (0.84, (255, 150, 56)), (1.0, (255, 74, 128))])

# 右上太陽光暈
sun = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(sun)
for r, a in [(520, 46), (380, 60), (250, 78)]:
    sd.ellipse([1640 - r, 250 - r, 1640 + r, 250 + r], fill=(255, 248, 196, a))
bg.alpha_composite(sun.filter(ImageFilter.GaussianBlur(70)))

# 放射光束（以右上為中心）
rays = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(rays)
cx, cy = 1640, 250
for i in range(18):
    a0 = math.radians(-10 + i * 20)
    a1 = a0 + math.radians(8)
    R = 2600
    rd.polygon([(cx, cy), (cx + R * math.cos(a0), cy + R * math.sin(a0)),
                (cx + R * math.cos(a1), cy + R * math.sin(a1))], fill=(255, 255, 255, 26))
bg.alpha_composite(rays.filter(ImageFilter.GaussianBlur(2)))

# 左下斜向跑道條紋
track = Image.new("RGBA", (W, H), (0, 0, 0, 0))
td = ImageDraw.Draw(track)
for k, (col, alpha) in enumerate([((255, 255, 255), 40), ((255, 120, 60), 70), ((255, 255, 255), 40)]):
    off = k * 46
    td.polygon([(-80, 1080 - 150 + off), (W + 80, 1080 - 640 + off),
                (W + 80, 1080 - 610 + off), (-80, 1080 - 120 + off)], fill=col + (alpha,))
bg.alpha_composite(track)

# 網點（左上與右下）
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
for gy in range(0, 560, 30):
    for gx in range(0, 760, 30):
        if (gx // 30 + gy // 30) % 2 == 0:
            dd.ellipse([gx - 3, gy - 3, gx + 3, gy + 3], fill=(255, 255, 255, 34))
for gy in range(760, H, 30):
    for gx in range(1380, W, 30):
        if (gx // 30 + gy // 30) % 2 == 0:
            dd.ellipse([gx - 4, gy - 4, gx + 4, gy + 4], fill=(255, 255, 255, 40))
bg.alpha_composite(dots)


def dumbbell(w, angle, color=(255, 255, 255, 220)):
    """啞鈴：中央握桿＋兩端槓片。"""
    h = int(w * 0.24)
    layer = Image.new("RGBA", (w + 80, h + 80), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x0, y0 = 40, 40
    d.rounded_rectangle([x0, y0 + h * 0.36, x0 + w, y0 + h * 0.64], radius=h * 0.14, fill=color)
    pw = int(w * 0.13)
    for side in (0, 1):
        bx = x0 + (w - pw * 2 - int(w * 0.04)) if side else x0
        d.rounded_rectangle([bx, y0, bx + pw, y0 + h], radius=pw * 0.36, fill=color)
        bx2 = bx - pw * 0.55 if not side else bx + pw * 1.55
        d.rounded_rectangle([bx2, y0 + h * 0.16, bx2 + pw * 0.62, y0 + h * 0.84], radius=pw * 0.28, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


def star(size, color=(255, 232, 92, 235), angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = []
    for i in range(10):
        r = size * 0.92 if i % 2 == 0 else size * 0.40
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((c + r * math.cos(a), c + r * math.sin(a)))
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


# 裝飾：啞鈴與星星
for (x, y, w, ang, col) in [(700, 60, 250, -18, (255, 255, 255, 150)), (420, 30, 190, 24, (255, 255, 255, 120)),
                            (1730, 890, 250, -26, (255, 255, 255, 150)), (830, 962, 210, 12, (255, 255, 255, 120))]:
    bg.alpha_composite(dumbbell(w, ang, col), (x, y))
for (x, y, s, ang, col) in [(900, 120, 34, 12, (255, 255, 255, 230)), (80, 600, 24, -8, (255, 232, 92, 235)),
                            (1820, 120, 30, 20, (255, 255, 255, 230)), (760, 830, 22, 10, (255, 232, 92, 235)),
                            (1180, 930, 26, -14, (255, 255, 255, 220))]:
    bg.alpha_composite(star(s, col, ang), (x, y))

# ---------- 右側相片卡：官方封面中央插畫（422×332）
photo = Image.open(SRC).convert("RGB").crop((0, 46, 422, 378))  # 422×332
CW, CH = 760, 598
photo = photo.resize((CW, CH), Image.LANCZOS).convert("RGBA")
BORDER = 14
card = Image.new("RGBA", (CW + BORDER * 2, CH + BORDER * 2), (0, 0, 0, 0))
cd = ImageDraw.Draw(card)
cd.rounded_rectangle([0, 0, card.width - 1, card.height - 1], radius=40, fill=(255, 255, 255, 255))
mask = Image.new("L", (CW, CH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, CW - 1, CH - 1], radius=28, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

# 後方斜放的色塊卡
back = Image.new("RGBA", (card.width + 80, card.height + 80), (0, 0, 0, 0))
bd = ImageDraw.Draw(back)
bd.rounded_rectangle([40, 40, 40 + card.width - 1, 40 + card.height - 1], radius=40, fill=(255, 226, 74, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
CX, CY = 1010, 250
bg.alpha_composite(back, (CX + 10, CY - 14))
back2 = Image.new("RGBA", (card.width + 80, card.height + 80), (0, 0, 0, 0))
bd2 = ImageDraw.Draw(back2)
bd2.rounded_rectangle([40, 40, 40 + card.width - 1, 40 + card.height - 1], radius=40, fill=(255, 88, 140, 220))
back2 = back2.rotate(-4, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 22))

# 卡片陰影與本體（微微傾斜）
shadow = Image.new("RGBA", (card.width + 160, card.height + 160), (12, 30, 80, 0))
ImageDraw.Draw(shadow).rounded_rectangle([80, 80, 80 + card.width - 1, 80 + card.height - 1], radius=40,
                                         fill=(12, 30, 80, 130))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(20)), (CX - 70, CY - 56))
card_rot = card.rotate(-3, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - card.width) // 2, CY - (card_rot.height - card.height) // 2))

# 高坂海美在 group.png 的臉部座標：封面 (322, 120) → 插畫 (322, 74) → 卡片縮放 + 邊框 + 旋轉
fcx = CX + BORDER + 322 * CW / 422
fcy = CY + BORDER + 74 * CH / 332
FACE = (round(fcx + 6), round(fcy + 4))


# ---------- 文字
def text_layer(xy, text, fnt, fill, anchor="la", stroke=0, stroke_fill=None, shadow=None):
    tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    if shadow:
        dx, dy, scol = shadow
        td.text((xy[0] + dx, xy[1] + dy), text, font=fnt, fill=scol, anchor=anchor,
                stroke_width=stroke, stroke_fill=scol)
    td.text(xy, text, font=fnt, fill=fill, anchor=anchor, stroke_width=stroke,
            stroke_fill=stroke_fill or fill)
    bg.alpha_composite(tmp)


# kicker
text_layer((112, 92), "THE IDOLM@STER MILLION LIVE!", font(F_DIN, 44), (255, 255, 255, 240),
           shadow=(3, 4, (10, 50, 110, 190)))
text_layer((112, 140), "M@STER SPARKLE 04", font(F_DIN, 44), (255, 244, 150, 255),
           shadow=(3, 4, (10, 50, 110, 190)))

# 大標題：三行「スポーツ！」
title_f = font(F_JP9, 152)
title_lines = [("スポーツ！", (255, 62, 140)), ("スポーツ！", (255, 138, 30)), ("スポーツ！", (28, 152, 232))]
ty = 196
for i, (txt, col) in enumerate(title_lines):
    y = ty + i * 172
    text_layer((112, y), txt, title_f, (255, 255, 255, 255), stroke=18, stroke_fill=(255, 255, 255, 255),
               shadow=(10, 12, (16, 44, 104, 235)))
    text_layer((112, y), txt, title_f, col + (255,), stroke=0)

# 歌手
text_layer((116, 742), "高坂海美（CV：上田麗奈）", font(F_JP7, 58), (255, 255, 255, 255),
           shadow=(5, 6, (16, 44, 104, 210)))

# tagline
text_layer((116, 846), "レッツトレーニング！", font(F_JP6, 50), (255, 255, 255, 240),
           shadow=(4, 5, (16, 44, 104, 200)))
text_layer((116, 914), "汗をかくって 最高！", font(F_JP6, 50), (255, 255, 255, 240),
           shadow=(4, 5, (16, 44, 104, 200)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 80), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "face", FACE)

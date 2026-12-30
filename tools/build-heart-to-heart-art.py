#!/usr/bin/env python3
"""Heart To Heart（朝倉杏子 cover／原唱 中山愛梨沙）：合成 1920×1080 主視覺 group.png。

素材：使用者提供的封面圖（assets/ref/heart-to-heart/cover.jpg，750×421，含標題字與原唱／翻唱標示）
放進右側相片卡；左側以櫻花粉→晴空藍的柔和漸層、櫻花花瓣、愛心、雲朵與星芒，
配上「Heart To Heart」大標題、歌手名 朝倉杏子 與 PS2『ToHeart2』OP 標示。輸出 assets/ref/heart-to-heart/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "heart-to-heart")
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


random.seed(405)
# 櫻花粉 → 蜜桃 → 晴空藍（封面的粉紅格紋與 ToHeart2 的夏日晴空）
bg = vgrad((W, H), [(0.0, (255, 214, 232)), (0.35, (255, 236, 244)),
                    (0.68, (226, 242, 255)), (1.0, (178, 222, 252))])

# 柔和光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1420, 470, 620, (255, 255, 255, 120)), (240, 860, 520, (255, 170, 205, 110)),
                         (900, 80, 380, (255, 250, 220, 100)), (1750, 950, 360, (150, 215, 255, 100))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(130)))

# 格紋（封面背景的粉紅格紋，淡覆蓋在左上與右下）
plaid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
pd = ImageDraw.Draw(plaid)
for y in range(0, H, 64):
    pd.line([(0, y), (W, y)], fill=(255, 150, 190, 26), width=14)
for x in range(0, W, 64):
    pd.line([(x, 0), (x, H)], fill=(255, 150, 190, 26), width=14)
plaid.putalpha(plaid.split()[3].point(lambda v: int(v * 0.7)))
bg.alpha_composite(plaid)

# 雲朵
def cloud(x, y, s, alpha=150):
    layer = Image.new("RGBA", (int(360 * s), int(170 * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    col = (255, 255, 255, alpha)
    for (dx, dy, r) in [(90, 100, 62), (160, 72, 78), (236, 92, 68), (300, 112, 48), (60, 122, 42)]:
        d.ellipse([(dx - r) * s, (dy - r) * s, (dx + r) * s, (dy + r) * s], fill=col)
    d.rectangle([60 * s, 100 * s, 300 * s, 140 * s], fill=col)
    return layer


for (x, y, s, a) in [(70, 150, 0.85, 150), (690, 40, 0.6, 120), (1560, 860, 1.0, 140), (980, 930, 0.55, 110)]:
    bg.alpha_composite(cloud(x, y, s, a).filter(ImageFilter.GaussianBlur(3)))

# 櫻花花瓣
def petal(size, color, angle=0):
    layer = Image.new("RGBA", (size * 3, size * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size * 1.5
    pts = []
    for i in range(40):
        t = 2 * math.pi * i / 40
        r = size * (0.92 + 0.16 * math.sin(t * 2))
        px = c + r * math.cos(t) * 0.72
        py = c + r * math.sin(t)
        if abs(math.sin(t)) < 0.12 and math.cos(t) > 0.6:
            px -= size * 0.22 * (1 - abs(math.sin(t)) / 0.12)
        pts.append((px, py))
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=False, resample=Image.BICUBIC)


petal_cols = [(255, 176, 205, 215), (255, 205, 224, 205), (255, 150, 190, 190), (255, 228, 238, 220)]
for i in range(46):
    x = random.randint(0, W)
    y = random.randint(0, H)
    if 940 < x < 1810 and 140 < y < 860:
        continue
    s = random.randint(12, 34)
    bg.alpha_composite(petal(s, petal_cols[i % len(petal_cols)], random.randint(0, 360)), (x, y))

# 愛心
def heart(size, color, angle=0):
    layer = Image.new("RGBA", (size * 3, size * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size * 1.5
    pts = []
    for i in range(80):
        t = 2 * math.pi * i / 80
        hx = 16 * math.sin(t) ** 3
        hy = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((c + hx * size / 18, c + hy * size / 18))
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=False, resample=Image.BICUBIC)


for (x, y, s, col, ang) in [(850, 120, 26, (255, 120, 165, 220), -18), (910, 720, 22, (255, 150, 190, 210), 14),
                            (1680, 90, 20, (255, 255, 255, 220), -8), (120, 560, 18, (255, 140, 180, 210), 12),
                            (760, 330, 14, (255, 255, 255, 225), 6), (1830, 600, 24, (255, 170, 200, 210), -12)]:
    bg.alpha_composite(heart(s, col, ang), (x, y))


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, s, ang, col) in [(880, 70, 28, 12, (255, 255, 255, 240)), (1860, 50, 24, -10, (255, 250, 210, 245)),
                            (640, 520, 20, 8, (255, 255, 255, 235)), (720, 1010, 24, -14, (255, 250, 210, 235)),
                            (1880, 1010, 26, 10, (255, 255, 255, 230)), (1010, 640, 16, 6, (255, 255, 255, 225)),
                            (48, 470, 18, -8, (255, 250, 210, 240)), (560, 230, 18, 14, (255, 255, 255, 230))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))

# ---------- 右側相片卡：封面（750×421，16:9）
photo = Image.open(SRC).convert("RGB")
OW, OH = photo.size
PW = 840
PH = round(PW * photo.height / photo.width)
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 16
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
cd2 = ImageDraw.Draw(card)
cd2.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=40, fill=(255, 255, 255, 255))
mask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=28, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

CX, CY = 1010, 276
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 150, 190, 230))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(140, 205, 250, 230))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (120, 70, 110, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(120, 70, 110, 150))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(26)), (CX - 80, CY - 60))
ROT = -3.0
card_rot = card.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - CW) // 2, CY - (card_rot.height - CH) // 2))

edge = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
ImageDraw.Draw(edge).rounded_rectangle([2, 2, CW - 3, CH - 3], radius=40, outline=(255, 255, 255, 190), width=6)
edge_rot = edge.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(edge_rot.filter(ImageFilter.GaussianBlur(6)),
                   (CX - (edge_rot.width - CW) // 2, CY - (edge_rot.height - CH) // 2))
bg.alpha_composite(edge_rot, (CX - (edge_rot.width - CW) // 2, CY - (edge_rot.height - CH) // 2))

SC = PW / OW


def map_face(fx, fy):
    lx = BORDER + fx * SC - CW / 2
    ly = BORDER + fy * (PH / OH) - CH / 2
    a = math.radians(-ROT)
    rx = lx * math.cos(a) - ly * math.sin(a)
    ry = lx * math.sin(a) + ly * math.cos(a)
    return [round(CX + CW / 2 + rx), round(CY + CH / 2 + ry)]


FACES = [map_face(398, 128)]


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


def text_grad(xy, text, fnt, top, bottom, stroke=22, stroke_fill=(255, 255, 255, 255), shadow=None):
    tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    if shadow:
        dx, dy, scol = shadow
        td.text((xy[0] + dx, xy[1] + dy), text, font=fnt, fill=scol, stroke_width=stroke, stroke_fill=scol)
    td.text(xy, text, font=fnt, fill=stroke_fill, stroke_width=stroke, stroke_fill=stroke_fill)
    bg.alpha_composite(tmp)
    box = td.textbbox(xy, text, font=fnt)
    x0, y0, x1, y1 = box
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).text(xy, text, font=fnt, fill=255)
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gp = grad.load()
    for y in range(max(0, y0), min(H, y1 + 1)):
        k = (y - y0) / max(1, y1 - y0)
        col = tuple(int(top[j] + (bottom[j] - top[j]) * k) for j in range(3)) + (255,)
        for x in range(max(0, x0), min(W, x1 + 1)):
            gp[x, y] = col
    bg.paste(grad, (0, 0), mask)


# kicker
text_layer((84, 58), "PS2ゲーム『ToHeart2』", font(F_JP6, 44), (255, 255, 255, 250),
           shadow=(3, 4, (150, 60, 100, 215)))
text_layer((86, 116), "オープニングテーマ", font(F_JP6, 46), (255, 255, 255, 250),
           shadow=(3, 4, (150, 60, 100, 215)))

# 大標題：Heart To Heart（白色粗描邊＋粉紅→晴空藍漸層）
title_font = font(F_DIN, 168)
text_grad((70, 196), "Heart To Heart", title_font, (255, 120, 170), (96, 170, 240),
          stroke=20, shadow=(9, 11, (120, 60, 110, 235)))

# 歌手
text_grad((88, 392), "朝倉杏子", font(F_JP9, 118), (236, 70, 130), (120, 84, 190),
          stroke=16, shadow=(7, 8, (120, 60, 110, 235)))
text_layer((90, 540), "original: 中山愛梨沙", font(F_JP7, 50), (255, 255, 255, 250),
           shadow=(3, 4, (140, 70, 120, 215)))

# tagline（歌詞）
text_layer((90, 650), "ずっとずっと 憧れている", font(F_JP7, 58), (255, 255, 255, 250),
           shadow=(4, 5, (140, 70, 120, 220)))
text_layer((92, 730), "奇跡がはじまる I want to believe", font(F_JP6, 48), (255, 255, 255, 245),
           shadow=(3, 4, (140, 70, 120, 215)))
text_layer((92, 800), "きっと Heart To Heart 叶えてくれる", font(F_JP6, 48), (255, 255, 255, 245),
           shadow=(3, 4, (140, 70, 120, 215)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

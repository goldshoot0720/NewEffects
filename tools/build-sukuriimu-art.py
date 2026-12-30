#!/usr/bin/env python3
"""すくりぃむ！／P丸様。：合成 1920×1080 主視覺 group.png。

素材：官方單曲封面（assets/ref/sukuriimu/cover.jpg，720×720，P丸様。「すくりぃむ！」）
放進右側相片卡；左側以深紅→橘紅→琥珀黃的漸層、放射狀爆裂線、半調網點、冰淇淋甜筒與星芒，
配上「すくりぃむ！」大標題與歌手名 P丸様。輸出 assets/ref/sukuriimu/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "sukuriimu")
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


random.seed(404)
# 深紅 → 橘紅 → 亮橘 → 奶油黃（封面的紅橘底色與黃色字）
bg = vgrad((W, H), [(0.0, (150, 8, 22)), (0.32, (232, 42, 24)), (0.68, (255, 108, 30)),
                    (1.0, (255, 196, 62))])

# 放射狀爆裂線（從右側封面卡後方散出）
burst = Image.new("RGBA", (W, H), (0, 0, 0, 0))
bd = ImageDraw.Draw(burst)
BX, BY = 1480, 540
cols = [(255, 244, 190, 44), (255, 214, 90, 40), (255, 255, 255, 30), (255, 150, 60, 46)]
for i in range(36):
    a0 = 2 * math.pi * i / 36 + 0.04
    a1 = a0 + (2 * math.pi / 36) * 0.5
    r = 1700
    bd.polygon([(BX, BY), (BX + r * math.cos(a0), BY + r * math.sin(a0)),
                (BX + r * math.cos(a1), BY + r * math.sin(a1))], fill=cols[i % len(cols)])
bg.alpha_composite(burst.filter(ImageFilter.GaussianBlur(2)))

# 半調網點（左下與右上）
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
for y in range(0, H, 26):
    for x in range(0, W, 26):
        r = 0
        if x + y < 860:
            r = max(0, (860 - (x + y)) / 860 * 12)
        if (W - x) + (H - y) < 720:
            r = max(r, (720 - ((W - x) + (H - y))) / 720 * 10)
        if r > 1.2:
            dd.ellipse([x - r, y - r, x + r, y + r], fill=(255, 250, 220, 70))
bg.alpha_composite(dots)

# 柔光
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1400, 500, 640, (255, 226, 110, 96)), (260, 880, 480, (255, 120, 40, 90)),
                         (880, 90, 320, (255, 250, 200, 70))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(120)))


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


def star(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2 + 20, size * 2 + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size + 10
    pts = []
    for i in range(10):
        r = size * 0.92 if i % 2 == 0 else size * 0.42
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((c + r * math.cos(a), c + r * math.sin(a)))
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


# ---------- 冰淇淋甜筒（左下與左上裝飾）
def cone(x, y, s, scoop, drizzle):
    layer = Image.new("RGBA", (int(240 * s), int(330 * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx = 120 * s
    top = 128 * s
    # 甜筒餅乾
    d.polygon([(cx - 62 * s, top), (cx + 62 * s, top), (cx, top + 168 * s)], fill=(236, 168, 72, 255),
              outline=(120, 62, 16, 255), width=max(3, int(6 * s)))
    for k in range(1, 5):
        yy = top + 168 * s * k / 5
        half = 62 * s * (1 - k / 5)
        d.line([(cx - half, yy), (cx + half, yy)], fill=(168, 96, 30, 255), width=max(2, int(3 * s)))
    for k in (-2, -1, 0, 1, 2):
        d.line([(cx + k * 22 * s, top), (cx + k * 8 * s, top + 150 * s)], fill=(168, 96, 30, 200),
               width=max(2, int(2 * s)))
    # 三球冰淇淋
    d.ellipse([cx - 74 * s, top - 62 * s, cx + 74 * s, top + 48 * s], fill=scoop, outline=(120, 62, 16, 255),
              width=max(3, int(6 * s)))
    d.ellipse([cx - 48 * s, top - 118 * s, cx + 48 * s, top - 18 * s], fill=(255, 246, 222, 255),
              outline=(120, 62, 16, 255), width=max(3, int(6 * s)))
    # 淋醬
    d.arc([cx - 70 * s, top - 56 * s, cx + 70 * s, top + 44 * s], 20, 160, fill=drizzle, width=max(4, int(8 * s)))
    # 櫻桃
    d.ellipse([cx - 14 * s, top - 146 * s, cx + 14 * s, top - 116 * s], fill=(228, 40, 60, 255),
              outline=(120, 20, 30, 255), width=max(2, int(4 * s)))
    return layer


for (x, y, s, scoop, drizzle, ang) in [(826, 754, 0.95, (255, 160, 196, 255), (255, 96, 150, 255), -8),
                                        (1000, 812, 0.68, (160, 232, 206, 255), (60, 190, 150, 255), 10)]:
    c = cone(0, 0, s, scoop, drizzle).rotate(ang, resample=Image.BICUBIC, expand=True)
    bg.alpha_composite(c, (x, y))

# 星芒
for (x, y, s, ang, col) in [(890, 70, 30, 12, (255, 255, 255, 240)), (1850, 48, 26, -10, (255, 246, 170, 245)),
                            (560, 470, 22, 8, (255, 246, 170, 235)), (700, 1010, 26, -14, (255, 255, 255, 235)),
                            (1880, 1012, 28, 10, (255, 255, 255, 230)), (1010, 640, 18, 6, (255, 255, 255, 225)),
                            (40, 600, 18, -8, (255, 246, 170, 240)), (1040, 150, 16, 14, (255, 255, 255, 225))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(960, 250, 20, 8, (255, 255, 255, 235)), (120, 150, 18, -10, (255, 246, 170, 240)),
                            (1900, 210, 20, 14, (255, 255, 255, 230)), (880, 880, 16, 0, (255, 246, 170, 220))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(1000, 520, 26, 10, (255, 255, 255, 225)), (700, 300, 22, -12, (255, 246, 170, 235)),
                            (1850, 380, 20, 14, (255, 255, 255, 215))]:
    bg.alpha_composite(star(s, col, ang), (x, y))

# ---------- 右側相片卡：官方封面（720×720）
photo = Image.open(SRC).convert("RGB")
OW, OH = photo.size
PH = 716
PW = round(PH * photo.width / photo.height)
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 14
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
cd2 = ImageDraw.Draw(card)
cd2.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=40, fill=(255, 255, 255, 255))
mask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=28, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

CX, CY = 1150, 176
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 214, 70, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 16, CY - 22))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(232, 40, 24, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 28, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (90, 10, 10, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(90, 10, 10, 170))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(24)), (CX - 80, CY - 64))
ROT = -3.0
card_rot = card.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - CW) // 2, CY - (card_rot.height - CH) // 2))

edge = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
ImageDraw.Draw(edge).rounded_rectangle([2, 2, CW - 3, CH - 3], radius=40, outline=(255, 246, 180, 180), width=6)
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


FACES = [map_face(400, 268)]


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
text_layer((104, 70), "TVアニメ『嘆きの亡霊は引退したい』", font(F_JP6, 42), (255, 255, 255, 250),
           shadow=(3, 4, (110, 10, 14, 220)))
text_layer((106, 126), "エンディングテーマ", font(F_JP6, 46), (255, 244, 170, 255),
           shadow=(3, 4, (110, 10, 14, 220)))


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


# 大標題：「すくりぃむ！」（白色粗描邊＋上亮黃下橘的漸層填色）
title_font = font(F_JP9, 132)
text_grad((92, 214), "すくりぃむ！", title_font, (255, 252, 190), (255, 168, 24),
          stroke=24, shadow=(10, 12, (120, 12, 16, 240)))

# 歌手
text_layer((108, 408), "P丸様。", font(F_JP9, 112), (255, 255, 255, 255),
           stroke=7, stroke_fill=(255, 255, 255, 255), shadow=(7, 8, (120, 12, 16, 235)))
text_layer((108, 546), "作詞・作曲・編曲：ピノキオピー", font(F_JP6, 40), (255, 246, 200, 250),
           shadow=(3, 4, (120, 12, 16, 215)))

# tagline
text_layer((108, 648), "アイスクリーム 食べたい", font(F_JP7, 56), (255, 255, 255, 250),
           shadow=(4, 5, (120, 12, 16, 220)))
text_layer((110, 724), "東南西北で叫んでる ヘルプミー", font(F_JP6, 46), (255, 250, 220, 245),
           shadow=(3, 4, (120, 12, 16, 215)))
text_layer((110, 788), "でも 人生まだやめたくはないんだわ！", font(F_JP6, 46), (255, 250, 220, 245),
           shadow=(3, 4, (120, 12, 16, 215)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 246, 200, 120), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

#!/usr/bin/env python3
"""暁のサラリーマン／福山芳樹：合成 1920×1080 主視覺 group.png。

素材：官方封面（assets/ref/akatsuki-sarariiman/cover.jpg，720×720，橘日向與神宮寺司）
放進右側相片卡；左側以拂曉紫→玫瑰粉→朝陽杏的漸層、晨光、雲朵、微光星點與城市剪影，
配上「暁のサラリーマン」大標題與歌手名。輸出 assets/ref/akatsuki-sarariiman/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "akatsuki-sarariiman")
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
F_DIN_ALT = "/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf"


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


random.seed(14)
# 拂曉紫 → 玫瑰粉 → 朝陽杏 → 奶油白
bg = vgrad((W, H), [(0.0, (42, 26, 74)), (0.26, (132, 62, 116)), (0.56, (224, 112, 146)),
                    (0.80, (255, 186, 160)), (1.0, (255, 232, 208))])

# 右側朝陽光暈
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for r, a in [(620, 42), (440, 62), (280, 86)]:
    gd.ellipse([1400 - r, 380 - r, 1400 + r, 380 + r], fill=(255, 238, 214, a))
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(80)))

# 放射晨光（以相片卡後方的朝陽為中心）
rays = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(rays)
cx, cy = 1400, 420
for i in range(28):
    a0 = math.radians(i * (360 / 28))
    a1 = a0 + math.radians(4.2)
    R = 2400
    rd.polygon([(cx, cy), (cx + R * math.cos(a0), cy + R * math.sin(a0)),
                (cx + R * math.cos(a1), cy + R * math.sin(a1))], fill=(255, 244, 224, 18))
bg.alpha_composite(rays.filter(ImageFilter.GaussianBlur(3)))


def cloud(w, h, alpha=140, color=(255, 226, 224)):
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for (fx, fy, fr) in [(0.20, 0.62, 0.30), (0.40, 0.46, 0.36), (0.62, 0.54, 0.32), (0.82, 0.66, 0.24)]:
        r = w * fr * 0.5
        d.ellipse([w * fx - r, h * fy - r * 0.8, w * fx + r, h * fy + r * 0.8], fill=color + (alpha,))
    d.rounded_rectangle([w * 0.12, h * 0.58, w * 0.90, h * 0.82], radius=int(h * 0.12), fill=color + (alpha,))
    return layer.filter(ImageFilter.GaussianBlur(max(2, w * 0.012)))


for (x, y, w, h, a, col) in [
    (-40, 70, 540, 220, 120, (255, 214, 224)), (430, -20, 480, 190, 105, (255, 222, 226)),
    (990, 40, 430, 180, 110, (255, 234, 224)), (20, 870, 580, 230, 140, (255, 236, 226)),
    (1160, 910, 620, 240, 130, (255, 222, 214)), (1610, 60, 380, 170, 110, (255, 224, 226)),
]:
    bg.alpha_composite(cloud(w, h, a, col), (x, y))

# 城市剪影（上班族與拂曉通勤意象）
city = Image.new("RGBA", (W, H), (0, 0, 0, 0))
cd = ImageDraw.Draw(city)
x = -10
while x < W + 20:
    bw = random.randint(52, 118)
    bh = random.randint(55, 175)
    top = H - bh
    shade = random.choice([(58, 34, 76, 130), (72, 40, 88, 118), (86, 48, 98, 108)])
    cd.rectangle([x, top, x + bw, H], fill=shade)
    for wy in range(top + 14, H - 12, 22):
        for wx in range(x + 10, x + bw - 8, 20):
            if random.random() < 0.42:
                cd.rectangle([wx, wy, wx + 7, wy + 10], fill=(255, 218, 148, random.randint(90, 180)))
    x += bw + random.randint(4, 14)
bg.alpha_composite(city)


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


# 晨星與光斑
for (x, y, s, ang, col) in [(880, 90, 34, 12, (255, 250, 240, 235)), (1760, 70, 28, -10, (255, 226, 138, 240)),
                            (60, 470, 26, 8, (255, 172, 196, 230)), (740, 960, 28, -14, (255, 226, 138, 235)),
                            (1860, 880, 30, 10, (255, 255, 255, 225))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(930, 250, 20, 8, (255, 255, 255, 235)), (70, 610, 18, -8, (255, 226, 138, 240)),
                            (1880, 240, 20, 14, (255, 255, 255, 230)), (690, 780, 16, 0, (255, 255, 255, 220)),
                            (1040, 980, 16, -10, (255, 226, 138, 230)), (540, 170, 14, 6, (255, 255, 255, 225)),
                            (1440, 950, 16, -8, (255, 255, 255, 215))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(900, 500, 26, 10, (255, 255, 255, 220)), (60, 850, 22, -12, (255, 226, 138, 225)),
                            (1830, 400, 18, 14, (255, 255, 255, 210))]:
    bg.alpha_composite(star(s, col, ang), (x, y))

# ---------- 右側相片卡：官方封面（720×720）
photo = Image.open(SRC).convert("RGB")
PW = 560
PH = round(PW * photo.height / photo.width)
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 14
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
cd2 = ImageDraw.Draw(card)
cd2.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=40, fill=(255, 255, 255, 255))
mask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=28, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

CX, CY = 1150, 190
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 222, 130, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 16, CY - 22))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 128, 176, 225))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 28, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (40, 16, 60, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(40, 16, 60, 150))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(22)), (CX - 80, CY - 66))
ROT = -3.5
card_rot = card.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - CW) // 2, CY - (card_rot.height - CH) // 2))

# 和紙膠帶
tape = Image.new("RGBA", (200, 54), (0, 0, 0, 0))
td = ImageDraw.Draw(tape)
td.rounded_rectangle([0, 0, 199, 53], radius=6, fill=(255, 246, 232, 210))
for k in range(-2, 10):
    td.line([(k * 26, 0), (k * 26 + 26, 54)], fill=(255, 158, 190, 150), width=5)
tape = tape.rotate(-34, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(tape, (CX + 18, CY - 26))

SC = PW / photo.width


def map_face(fx, fy):
    lx = BORDER + fx * SC - CW / 2
    ly = BORDER + fy * (PH / photo.height) - CH / 2
    a = math.radians(-ROT)
    rx = lx * math.cos(a) - ly * math.sin(a)
    ry = lx * math.sin(a) + ly * math.cos(a)
    return [round(CX + CW / 2 + rx), round(CY + CH / 2 + ry)]


FACES = [map_face(330, 390), map_face(505, 195)]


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
text_layer((108, 86), "TVアニメ『異世界美少女受肉おじさんと』", font(F_JP6, 42), (255, 255, 255, 245),
           shadow=(3, 4, (54, 22, 72, 210)))
text_layer((110, 142), "オープニングテーマ", font(F_JP6, 44), (255, 224, 132, 255),
           shadow=(3, 4, (54, 22, 72, 210)))

# 大標題：「暁の」「サラリーマン」
title = font(F_JP9, 158)
text_layer((104, 210), "暁の", title, (255, 255, 255, 255), stroke=20, stroke_fill=(255, 255, 255, 255),
           shadow=(10, 12, (54, 20, 74, 235)))
text_layer((104, 210), "暁の", title, (255, 112, 152, 255), stroke=0)
title2 = font(F_JP9, 138)
text_layer((104, 386), "サラリーマン", title2, (255, 255, 255, 255), stroke=20, stroke_fill=(255, 255, 255, 255),
           shadow=(10, 12, (54, 20, 74, 235)))
text_layer((104, 386), "サラリーマン", title2, (255, 112, 152, 255), stroke=0)

# 歌手
text_layer((116, 574), "福山芳樹", font(F_JP7, 88), (255, 255, 255, 255),
           shadow=(5, 6, (54, 20, 74, 220)))
text_layer((118, 690), "YOSHIKI FUKUYAMA", font(F_DIN_ALT, 56), (255, 226, 138, 255),
           shadow=(4, 5, (54, 20, 74, 210)))

# tagline
text_layer((116, 826), "今日もまた戦いの日々", font(F_JP7, 54), (255, 255, 255, 245),
           shadow=(4, 5, (54, 20, 74, 205)))
text_layer((118, 898), "迷って悩んで笑いながら進もう", font(F_JP6, 42), (255, 240, 224, 240),
           shadow=(3, 4, (54, 20, 74, 200)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 90), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

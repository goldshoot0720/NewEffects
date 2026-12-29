#!/usr/bin/env python3
"""\"FA\"NTASYと!／Luce Twinkle Wink☆：合成 1920×1080 主視覺 group.png。

素材：官方封面（assets/ref/fantasy-to/cover.jpg，354×513，異世界美少女受肉おじさんと）
放進右側相片卡；左側以桃紅→晴空藍→檸檬黃的斜條紋、半調網點、星星與紙花，
配上「"FA"NTASYと!」大標題與歌手名。輸出 assets/ref/fantasy-to/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "fantasy-to")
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


random.seed(402)
# 桃紅 → 紫 → 晴空藍 → 薄荷 → 奶油黃（封面繽紛配色）
bg = vgrad((W, H), [(0.0, (255, 92, 164)), (0.30, (150, 96, 240)), (0.60, (58, 176, 246)),
                    (0.84, (120, 226, 214)), (1.0, (255, 236, 150))])

# 斜向彩色條紋
stripes = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(stripes)
cols = [(255, 255, 255, 26), (255, 236, 130, 44), (255, 120, 180, 38), (90, 220, 255, 34)]
for i in range(-10, 30):
    x0 = i * 170
    col = cols[i % len(cols)]
    sd.polygon([(x0, 0), (x0 + 64, 0), (x0 - 300, H), (x0 - 364, H)], fill=col)
bg.alpha_composite(stripes)

# 半調網點（右上與左下）
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
for y in range(0, H, 26):
    for x in range(0, W, 26):
        r = 0
        if x + y < 900:
            r = max(0, (900 - (x + y)) / 900 * 11)
        if (W - x) + (H - y) < 800:
            r = max(r, (800 - ((W - x) + (H - y))) / 800 * 10)
        if r > 1.2:
            dd.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 60))
bg.alpha_composite(dots)

# 柔和光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1500, 460, 560, (255, 244, 190, 70)), (260, 900, 420, (255, 150, 200, 66)),
                         (940, 120, 320, (150, 235, 255, 70))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))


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


def heart(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    s = size * 0.9
    d.ellipse([size - s, size - s * 0.9, size, size + s * 0.1], fill=color)
    d.ellipse([size, size - s * 0.9, size + s, size + s * 0.1], fill=color)
    d.polygon([(size - s * 0.96, size - s * 0.2), (size + s * 0.96, size - s * 0.2), (size, size + s * 0.95)], fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


# 紙花、星星、愛心
for (x, y, s, ang, col) in [(840, 84, 34, 12, (255, 252, 235, 240)), (1760, 60, 28, -10, (255, 226, 110, 245)),
                            (60, 420, 26, 8, (255, 130, 190, 235)), (760, 1000, 28, -14, (255, 226, 110, 240)),
                            (1870, 1000, 30, 10, (255, 255, 255, 230)), (980, 620, 20, 6, (255, 255, 255, 225)),
                            (40, 720, 18, -8, (255, 240, 150, 240)), (560, 150, 16, 14, (255, 255, 255, 225))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(940, 250, 22, 8, (255, 255, 255, 235)), (70, 560, 18, -10, (255, 226, 110, 240)),
                            (1900, 240, 20, 14, (255, 255, 255, 230)), (660, 820, 16, 0, (255, 255, 255, 220)),
                            (1030, 930, 16, -10, (255, 226, 110, 230)), (500, 300, 14, 6, (255, 255, 255, 225)),
                            (1460, 980, 16, -8, (255, 255, 255, 215))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(920, 520, 30, 10, (255, 255, 255, 225)), (58, 900, 26, -12, (255, 110, 170, 235)),
                            (1840, 380, 22, 14, (255, 255, 255, 215))]:
    bg.alpha_composite(star(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(800, 720, 30, -14, (255, 110, 170, 235)), (1830, 780, 26, 12, (255, 255, 255, 230)),
                            (470, 60, 22, 10, (255, 240, 150, 240))]:
    bg.alpha_composite(heart(s, col, ang), (x, y))

# ---------- 右側相片卡：官方封面（354×513）
photo = Image.open(SRC).convert("RGB")
OW, OH = photo.size
PH = 760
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

CX, CY = 1236, 150
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 226, 96, 240))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 16, CY - 22))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 110, 170, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 28, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (60, 20, 90, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(60, 20, 90, 150))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(22)), (CX - 80, CY - 66))
ROT = -3.0
card_rot = card.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - CW) // 2, CY - (card_rot.height - CH) // 2))

# 和紙膠帶
tape = Image.new("RGBA", (210, 56), (0, 0, 0, 0))
td = ImageDraw.Draw(tape)
td.rounded_rectangle([0, 0, 209, 55], radius=6, fill=(255, 250, 235, 215))
for k in range(-2, 11):
    td.line([(k * 26, 0), (k * 26 + 26, 56)], fill=(90, 214, 246, 165), width=5)
tape = tape.rotate(-34, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(tape, (CX + 16, CY - 24))

SC = PW / OW


def map_face(fx, fy):
    lx = BORDER + fx * SC - CW / 2
    ly = BORDER + fy * (PH / OH) - CH / 2
    a = math.radians(-ROT)
    rx = lx * math.cos(a) - ly * math.sin(a)
    ry = lx * math.sin(a) + ly * math.cos(a)
    return [round(CX + CW / 2 + rx), round(CY + CH / 2 + ry)]


FACES = [map_face(148, 242), map_face(218, 265)]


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
text_layer((104, 78), "TVアニメ『異世界美少女受肉おじさんと』", font(F_JP6, 42), (255, 255, 255, 250),
           shadow=(3, 4, (86, 26, 110, 215)))
text_layer((106, 134), "エンディングテーマ", font(F_JP6, 46), (255, 236, 120, 255),
           shadow=(3, 4, (86, 26, 110, 215)))

# 大標題：「"FA"NTASYと!」
title = font(F_JP9, 132)
text_layer((100, 226), '"FA"NTASYと!', title, (255, 255, 255, 255), stroke=22, stroke_fill=(255, 255, 255, 255),
           shadow=(10, 12, (76, 22, 104, 240)))
text_layer((100, 226), '"FA"NTASYと!', title, (255, 86, 158, 255), stroke=0)

# 歌手
text_layer((112, 428), "Luce Twinkle Wink☆", font(F_JP7, 78), (255, 255, 255, 255),
           shadow=(5, 6, (76, 22, 104, 225)))
text_layer((114, 536), "ルーチェ・トゥインクル・ウィンク", font(F_JP6, 44), (255, 240, 150, 255),
           shadow=(4, 5, (76, 22, 104, 215)))

# tagline
text_layer((112, 668), "キュンと 神のセットリスト", font(F_JP7, 56), (255, 255, 255, 248),
           shadow=(4, 5, (76, 22, 104, 210)))
text_layer((114, 744), "この幻想は YES? でも可能性は NO?", font(F_JP6, 44), (255, 250, 235, 242),
           shadow=(3, 4, (76, 22, 104, 205)))
text_layer((114, 808), "ふぁびゅらす×ふぁびゅらす", font(F_JP6, 44), (255, 250, 235, 242),
           shadow=(3, 4, (76, 22, 104, 205)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 110), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

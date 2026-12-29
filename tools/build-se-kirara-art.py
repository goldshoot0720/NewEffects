#!/usr/bin/env python3
"""セ・キララ／橋本みゆき：合成 1920×1080 主視覺 group.png。

素材：官方封面（assets/ref/se-kirara/cover.jpg，567×567，五位女主角）放進右側相片卡；
左側以晴空藍→水藍→霧白的「赤裸真心」漸層、雲朵／氣泡／閃光與愛心，配上「セ・キララ」大標題與歌手名。
輸出：assets/ref/se-kirara/group.png（PV 的 ARTS.seKirara 主視覺）。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "se-kirara")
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


random.seed(11)
# 晴空藍 → 水藍 → 霧白 → 淡粉
bg = vgrad((W, H), [(0.0, (24, 104, 208)), (0.32, (74, 172, 240)), (0.66, (186, 232, 252)),
                    (0.86, (255, 244, 248)), (1.0, (255, 226, 238))])

# 右側柔和光暈
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for r, a in [(560, 50), (420, 64), (280, 84)]:
    gd.ellipse([1390 - r, 480 - r, 1390 + r, 480 + r], fill=(255, 255, 255, a))
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(80)))

# 放射光束（以右側相片卡為中心）
rays = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(rays)
cx, cy = 1390, 500
for i in range(24):
    a0 = math.radians(i * 15)
    a1 = a0 + math.radians(5)
    R = 2400
    rd.polygon([(cx, cy), (cx + R * math.cos(a0), cy + R * math.sin(a0)),
                (cx + R * math.cos(a1), cy + R * math.sin(a1))], fill=(255, 255, 255, 20))
bg.alpha_composite(rays.filter(ImageFilter.GaussianBlur(3)))


# 雲朵
def cloud(w, h, alpha=150):
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for (fx, fy, fr) in [(0.22, 0.62, 0.30), (0.42, 0.46, 0.36), (0.64, 0.54, 0.32), (0.82, 0.66, 0.24)]:
        r = w * fr * 0.5
        d.ellipse([w * fx - r, h * fy - r * 0.8, w * fx + r, h * fy + r * 0.8], fill=(255, 255, 255, alpha))
    d.rounded_rectangle([w * 0.12, h * 0.58, w * 0.9, h * 0.82], radius=int(h * 0.12), fill=(255, 255, 255, alpha))
    return layer.filter(ImageFilter.GaussianBlur(max(2, w * 0.012)))


for (x, y, w, h, a) in [(-40, 60, 520, 220, 165), (420, -30, 460, 190, 130), (980, 30, 420, 170, 120),
                        (40, 880, 560, 230, 170), (1180, 920, 600, 230, 150), (1620, 60, 380, 170, 130)]:
    bg.alpha_composite(cloud(w, h, a), (x, y))


# 氣泡（セキララ＝透明感）
def bubble(size, alpha=120):
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([1, 1, size - 2, size - 2], outline=(255, 255, 255, alpha), width=max(2, size // 22))
    d.ellipse([size * 0.18, size * 0.16, size * 0.42, size * 0.36], fill=(255, 255, 255, int(alpha * 0.75)))
    d.ellipse([size * 0.60, size * 0.64, size * 0.72, size * 0.74], fill=(255, 255, 255, int(alpha * 0.45)))
    return layer


for (x, y, s, a) in [(60, 210, 96, 130), (250, 150, 46, 120), (700, 120, 60, 120), (880, 420, 110, 110),
                     (80, 720, 70, 125), (620, 930, 54, 130), (1030, 880, 42, 120), (1850, 840, 64, 120),
                     (1720, 180, 34, 120), (520, 640, 34, 110)]:
    bg.alpha_composite(bubble(s, a), (x, y))


def star(size, color, angle=0, outline=None, width=0):
    layer = Image.new("RGBA", (size * 2 + 20, size * 2 + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size + 10
    pts = []
    for i in range(10):
        r = size * 0.92 if i % 2 == 0 else size * 0.42
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((c + r * math.cos(a), c + r * math.sin(a)))
    if outline:
        d.line(pts + [pts[0]], fill=outline, width=width, joint="curve")
    else:
        d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


def heart(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    d.ellipse([c - size * 0.95, c - size * 0.92, c + size * 0.02, c + size * 0.06], fill=color)
    d.ellipse([c - size * 0.02, c - size * 0.92, c + size * 0.95, c + size * 0.06], fill=color)
    d.polygon([(c - size * 0.86, c - size * 0.22), (c + size * 0.86, c - size * 0.22), (c, c + size * 0.95)], fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


# 裝飾：閃光、愛心、星星
for (x, y, s, ang, col) in [(860, 90, 34, 12, (255, 255, 255, 235)), (1730, 70, 28, -10, (255, 226, 120, 240)),
                            (40, 470, 26, 8, (255, 150, 190, 235)), (760, 960, 30, -14, (255, 226, 120, 240)),
                            (1860, 900, 30, 10, (255, 255, 255, 230))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(930, 250, 20, 8, (255, 255, 255, 240)), (70, 610, 18, -8, (255, 226, 120, 245)),
                            (1880, 240, 20, 14, (255, 255, 255, 235)), (690, 780, 16, 0, (255, 255, 255, 225)),
                            (1040, 980, 16, -10, (255, 226, 120, 235))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(800, 360, 34, -16, (255, 128, 176, 215)), (1800, 790, 30, 14, (255, 128, 176, 205)),
                            (960, 620, 24, 10, (255, 255, 255, 200)), (50, 330, 22, -12, (255, 255, 255, 195))]:
    bg.alpha_composite(heart(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(900, 500, 26, 10, (255, 255, 255, 225)), (60, 860, 22, -12, (255, 226, 120, 230))]:
    bg.alpha_composite(star(s, col, ang), (x, y))

# ---------- 右側相片卡：官方封面（567×567）
photo = Image.open(SRC).convert("RGB")
PW = 560
PH = round(PW * photo.height / photo.width)  # 560
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 14
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
cd = ImageDraw.Draw(card)
cd.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=40, fill=(255, 255, 255, 255))
mask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=28, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

CX, CY = 1150, 190
# 後方斜放色塊卡
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 226, 118, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 16, CY - 22))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 128, 176, 225))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 28, CY + 24))

# 卡片陰影與本體（微傾）
shadow = Image.new("RGBA", (CW + 180, CH + 180), (12, 52, 110, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(12, 52, 110, 150))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(22)), (CX - 80, CY - 66))
ROT = -3.5
card_rot = card.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - CW) // 2, CY - (card_rot.height - CH) // 2))

# 和紙膠帶（卡片上緣）
tape = Image.new("RGBA", (200, 54), (0, 0, 0, 0))
td = ImageDraw.Draw(tape)
td.rounded_rectangle([0, 0, 199, 53], radius=6, fill=(255, 250, 232, 210))
for k in range(-2, 10):
    td.line([(k * 26, 0), (k * 26 + 26, 54)], fill=(120, 200, 255, 155), width=5)
tape = tape.rotate(-34, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(tape, (CX + 18, CY - 26))

# 臉部座標（封面 567×567 → 卡片縮放、邊框、旋轉）
SC = PW / photo.width


def map_face(fx, fy):
    lx = BORDER + fx * SC - CW / 2
    ly = BORDER + fy * (PH / photo.height) - CH / 2
    a = math.radians(-ROT)  # PIL 逆時針旋轉，ROT 為負 → 順時針
    rx = lx * math.cos(a) - ly * math.sin(a)
    ry = lx * math.sin(a) + ly * math.cos(a)
    return [round(CX + CW / 2 + rx), round(CY + CH / 2 + ry)]


FACES = [map_face(85, 175), map_face(285, 190), map_face(455, 150), map_face(80, 460), map_face(440, 450)]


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
text_layer((112, 92), "PCゲーム『se・きらら』", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (14, 62, 128, 205)))
text_layer((112, 148), "オープニングテーマ", font(F_JP6, 44), (255, 236, 128, 255),
           shadow=(3, 4, (14, 62, 128, 205)))

# 大標題：「セ・キララ」
title = font(F_JP9, 190)
text_layer((104, 222), "セ・キララ", title, (255, 255, 255, 255), stroke=22, stroke_fill=(255, 255, 255, 255),
           shadow=(10, 12, (16, 70, 140, 235)))
text_layer((104, 222), "セ・キララ", title, (255, 96, 156, 255), stroke=0)

# 歌手
text_layer((116, 470), "橋本みゆき", font(F_JP7, 92), (255, 255, 255, 255),
           shadow=(5, 6, (16, 70, 140, 220)))
text_layer((116, 590), "MIYUKI HASHIMOTO", font(F_DIN_ALT, 56), (255, 236, 128, 255),
           shadow=(4, 5, (16, 70, 140, 210)))

# tagline
text_layer((116, 740), "蒼く澄んだ“セキララ”を", font(F_JP7, 58), (255, 255, 255, 248),
           shadow=(4, 5, (16, 70, 140, 205)))
text_layer((116, 818), "あなたにあげたい", font(F_JP6, 50), (255, 255, 255, 242),
           shadow=(4, 5, (16, 70, 140, 200)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 90), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

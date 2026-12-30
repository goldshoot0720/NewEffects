#!/usr/bin/env python3
"""ありがとう（いきものがかり／Covered by 朱名）：合成 1920×1080 主視覺 group.png。

素材：使用者提供的 YouTube 封面圖（assets/ref/arigatou/cover.jpg，750×421，朱名翻唱版縮圖：
紅色「ありがとう」標題、黃色洋裝歌唱的朱名、紅色花紋與氣泡）放進右側主相片卡。
左側以縮圖的暖酒紅→深紅→琥珀金漸層、紅線五瓣花、透明氣泡與星芒，
配上大標題「ありがとう」、歌手 朱名、原曲 いきものがかり 與 NHK 連續電視小說『ゲゲゲの女房』主題歌標示。
輸出 assets/ref/arigatou/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "arigatou")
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


random.seed(407)
# 暖酒紅 → 深紅 → 琥珀金（呼應縮圖的暗紅背景、黃色洋裝與紅色標題）
bg = vgrad((W, H), [(0.0, (30, 8, 14)), (0.32, (98, 20, 34)),
                    (0.66, (178, 58, 52)), (1.0, (242, 168, 96))])

# 柔和光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1430, 380, 640, (255, 190, 110, 95)), (240, 900, 540, (255, 92, 110, 85)),
                         (900, 80, 420, (255, 150, 120, 85)), (1800, 980, 380, (255, 210, 130, 90)),
                         (600, 440, 380, (255, 130, 90, 70))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(140)))

# 放射狀暖光（從右上斜射）
rays = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(rays)
for k in range(14):
    a = math.radians(-58 + k * 7)
    r0, r1 = 300, 1700
    cx, cy = 1500, 120
    wdt = math.radians(1.6)
    pts = [(cx + math.cos(a - wdt) * r0, cy + math.sin(a - wdt) * r0),
           (cx + math.cos(a - wdt * 2.4) * r1, cy + math.sin(a - wdt * 2.4) * r1),
           (cx + math.cos(a + wdt * 2.4) * r1, cy + math.sin(a + wdt * 2.4) * r1),
           (cx + math.cos(a + wdt) * r0, cy + math.sin(a + wdt) * r0)]
    rd.polygon(pts, fill=(255, 220, 160, 26 if k % 2 else 40))
bg.alpha_composite(rays.filter(ImageFilter.GaussianBlur(18)))


def flower(size, color, angle=0, width=4):
    """五瓣花線稿（呼應縮圖角落的紅色花紋）。"""
    layer = Image.new("RGBA", (size * 3, size * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size * 1.5
    for k in range(5):
        a = math.radians(angle + k * 72 - 90)
        px, py = c + math.cos(a) * size * 0.52, c + math.sin(a) * size * 0.52
        pr = size * 0.34
        d.ellipse([px - pr, py - pr, px + pr, py + pr], outline=color, width=width)
    d.ellipse([c - size * 0.12, c - size * 0.12, c + size * 0.12, c + size * 0.12], outline=color, width=width)
    return layer


for (x, y, s, ang, col, wd) in [
    (1120, 70, 64, 10, (255, 96, 110, 150), 5), (1850, 60, 46, 0, (255, 120, 120, 130), 4),
    (880, 330, 44, 20, (255, 130, 120, 120), 4), (900, 880, 70, 5, (255, 110, 110, 140), 5),
    (1300, 820, 46, 14, (255, 120, 110, 120), 4), (1900, 660, 40, 8, (255, 140, 120, 110), 4),
    (46, 400, 42, 12, (255, 130, 110, 120), 4), (660, 990, 44, 18, (255, 120, 110, 115), 4),
    (1660, 1030, 38, 6, (255, 130, 110, 110), 4), (1040, 1000, 34, 22, (255, 140, 120, 105), 4),
    (420, 60, 34, 30, (255, 140, 120, 95), 4),
]:
    bg.alpha_composite(flower(s, col, ang, wd), (int(x - s * 1.5), int(y - s * 1.5)))


def bubble(r, col, alpha=150):
    """透明氣泡：外環＋高光（呼應縮圖中的泡泡）。"""
    layer = Image.new("RGBA", (r * 4, r * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = r * 2
    d.ellipse([c - r, c - r, c + r, c + r], outline=col + (alpha,), width=max(3, r // 12))
    d.arc([c - r, c - r, c + r, c + r], 200, 260, fill=(255, 255, 255, 200), width=max(4, r // 8))
    d.ellipse([c + r * 0.35, c + r * 0.3, c + r * 0.6, c + r * 0.55], fill=(255, 255, 255, 140))
    return layer


for (x, y, r, col, al) in [
    (1700, 560, 46, (255, 200, 190), 150), (1820, 780, 34, (255, 220, 180), 140),
    (980, 620, 38, (255, 190, 170), 120), (1240, 980, 42, (255, 210, 180), 120),
    (560, 980, 30, (255, 190, 170), 110), (1620, 990, 28, (255, 220, 190), 120),
    (760, 120, 26, (255, 200, 180), 110),
]:
    bg.alpha_composite(bubble(r, col, al), (x - r * 2, y - r * 2))


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, s, ang, col) in [(860, 60, 30, 12, (255, 255, 255, 240)), (1870, 50, 24, -10, (255, 250, 210, 245)),
                            (640, 520, 20, 8, (255, 255, 255, 235)), (720, 1010, 24, -14, (255, 250, 210, 235)),
                            (1890, 1010, 26, 10, (255, 255, 255, 230)), (1010, 640, 18, 6, (255, 255, 255, 225)),
                            (44, 460, 18, -8, (255, 250, 210, 240)), (540, 230, 18, 14, (255, 255, 255, 230)),
                            (1340, 990, 18, 10, (255, 230, 250, 235)), (1150, 920, 14, 4, (255, 255, 255, 225))]:
    bg.alpha_composite(sparkle(s, col, ang), (x - s, y - s))


# ---------- 右側主相片卡：使用者提供的封面縮圖（750×421，16:9）
photo = Image.open(SRC).convert("RGB")
OW, OH = photo.size
PW = 780
PH = round(PW * photo.height / photo.width)
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 16
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
ImageDraw.Draw(card).rounded_rectangle([0, 0, CW - 1, CH - 1], radius=40, fill=(255, 255, 255, 255))
mask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=28, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

CX, CY = 1040, 146
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 186, 96, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 92, 110, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (30, 8, 14, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(30, 8, 14, 170))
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


# 朱名的臉（封面 750×421 約 (205, 88)）
FACES = [map_face(205, 88)]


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
text_layer((84, 42), "NHK連続テレビ小説『ゲゲゲの女房』主題歌", font(F_JP6, 42), (255, 255, 255, 250),
           shadow=(3, 4, (30, 8, 14, 230)))
text_layer((86, 94), "いきものがかり「ありがとう」／ Covered by 朱名", font(F_JP6, 38), (255, 228, 190, 250),
           shadow=(3, 4, (30, 8, 14, 225)))

# 大標題：ありがとう（白色粗描邊＋玫瑰紅→琥珀金漸層）
text_grad((56, 186), "ありがとう", font(F_JP9, 172), (255, 86, 100), (255, 176, 84),
          stroke=22, shadow=(9, 11, (30, 8, 14, 240)))

# 歌手
text_grad((80, 408), "朱名", font(F_JP9, 156), (255, 244, 196), (255, 126, 92),
          stroke=16, shadow=(7, 8, (30, 8, 14, 240)))
text_layer((88, 586), "original: いきものがかり", font(F_JP7, 46), (255, 255, 255, 250),
           shadow=(3, 4, (30, 8, 14, 220)))

# tagline（歌詞）
text_layer((90, 672), "“ありがとう”って伝えたくて", font(F_JP7, 50), (255, 255, 255, 250),
           shadow=(4, 5, (30, 8, 14, 225)))
text_layer((92, 742), "あなたを見つめるけど", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (30, 8, 14, 220)))
text_layer((92, 806), "繋がれた右手は 誰よりも優しく", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (30, 8, 14, 220)))
text_layer((92, 870), "ほら この声を受けとめている", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (30, 8, 14, 220)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

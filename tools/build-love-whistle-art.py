#!/usr/bin/env python3
"""ラブホイッスル（CHiCO with HoneyWorks／Covered by Kotoha×めぐ）：合成 1920×1080 主視覺 group.png。

素材：使用者提供的封面圖（assets/ref/love-whistle/cover.jpg，1279×720，Illustration：SuNa）
放進右側相片卡；左側以夜空紫→粉紫漸層、彩虹弧、星星、星芒與音符，
配上「ラブホイッスル」大標題、歌手名 Kotoha×めぐ 與 CHiCO with HoneyWorks カバー標示。輸出 assets/ref/love-whistle/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "love-whistle")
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


random.seed(406)
# 夜空紫 → 藍紫 → 粉紫（封面背景的星空與彩虹）
bg = vgrad((W, H), [(0.0, (30, 20, 92)), (0.42, (76, 48, 170)),
                    (0.76, (140, 92, 214)), (1.0, (226, 146, 220))])

# 柔和光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1420, 460, 620, (255, 190, 235, 110)), (220, 860, 520, (130, 235, 190, 95)),
                         (900, 90, 420, (255, 245, 200, 95)), (1760, 950, 360, (150, 200, 255, 100))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(130)))

# 彩虹弧（封面背景的彩虹，畫在右側卡片後方）
rainbow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(rainbow)
cx, cy = 1420, 1120
cols = [(255, 120, 170), (255, 170, 120), (255, 228, 130), (130, 232, 170), (120, 200, 255), (170, 140, 255)]
for i, col in enumerate(cols):
    r0 = 760 + i * 26
    rd.arc([cx - r0, cy - r0, cx + r0, cy + r0], 200, 340, fill=col + (70,), width=24)
rainbow = rainbow.filter(ImageFilter.GaussianBlur(2))
bg.alpha_composite(rainbow)

# 星星（小點）
stars = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(stars)
for i in range(190):
    x = random.randint(0, W)
    y = random.randint(0, H)
    r = random.choice([1, 1, 2, 2, 3])
    a = random.randint(110, 230)
    col = random.choice([(255, 255, 255, a), (255, 240, 190, a), (255, 200, 235, a), (180, 240, 255, a)])
    sd.ellipse([x - r, y - r, x + r, y + r], fill=col)
bg.alpha_composite(stars)


def star5(size, color, angle=0, outline=None, width=0):
    layer = Image.new("RGBA", (size * 3, size * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size * 1.5
    pts = []
    for i in range(10):
        r = size if i % 2 == 0 else size * 0.44
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((c + r * math.cos(a), c + r * math.sin(a)))
    d.polygon(pts, fill=color, outline=outline, width=width)
    return layer.rotate(angle, expand=False, resample=Image.BICUBIC)


for (x, y, s, col, ang) in [(120, 120, 34, (255, 255, 255, 60), -14), (700, 90, 28, (255, 210, 240, 70), 10),
                            (880, 420, 22, (255, 255, 255, 70), 18), (760, 980, 30, (255, 230, 160, 70), -8),
                            (1830, 120, 34, (255, 220, 245, 70), 12), (1830, 990, 28, (190, 245, 220, 70), -10),
                            (150, 640, 26, (180, 230, 255, 70), 8), (600, 250, 18, (255, 255, 255, 80), -20)]:
    bg.alpha_composite(star5(s, col, ang))


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, s, ang, col) in [(880, 60, 30, 12, (255, 255, 255, 240)), (1860, 60, 24, -10, (255, 250, 210, 245)),
                            (620, 520, 20, 8, (255, 255, 255, 235)), (720, 1010, 24, -14, (255, 250, 210, 235)),
                            (1880, 1010, 26, 10, (255, 255, 255, 230)), (960, 640, 16, 6, (255, 255, 255, 225)),
                            (44, 460, 18, -8, (255, 250, 210, 240)), (560, 220, 18, 14, (255, 255, 255, 230)),
                            (300, 700, 16, 10, (255, 220, 245, 235))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))


# 音符（封面手帳上的音符元素）
def note(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r = size * 0.32
    d.ellipse([size * 0.3 - r, size * 2.0 - r, size * 0.3 + r, size * 2.0 + r], fill=color)
    d.ellipse([size * 1.2 - r, size * 1.7 - r, size * 1.2 + r, size * 1.7 + r], fill=color)
    d.rectangle([size * 0.3 + r * 0.55, size * 0.5, size * 0.3 + r * 0.95, size * 2.0], fill=color)
    d.rectangle([size * 1.2 + r * 0.55, size * 0.2, size * 1.2 + r * 0.95, size * 1.7], fill=color)
    d.polygon([(size * 0.3 + r * 0.55, size * 0.5), (size * 1.2 + r * 0.95, size * 0.2),
               (size * 1.2 + r * 0.95, size * 0.42), (size * 0.3 + r * 0.55, size * 0.72)], fill=color)
    return layer.rotate(angle, expand=False, resample=Image.BICUBIC)


for (x, y, s, col, ang) in [(880, 140, 26, (255, 255, 255, 210), -12), (700, 740, 22, (140, 240, 200, 220), 10),
                            (170, 760, 20, (255, 160, 200, 220), -6), (860, 930, 20, (255, 255, 255, 200), 14)]:
    bg.alpha_composite(note(s, col, ang), (x, y))

# ---------- 右側相片卡：封面（1279×720，16:9）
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
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(80, 210, 150, 230))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 130, 165, 230))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (20, 10, 60, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(20, 10, 60, 160))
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


FACES = [map_face(385, 245), map_face(941, 255)]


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
text_layer((84, 58), "CHiCO with HoneyWorks", font(F_JP6, 44), (255, 255, 255, 250),
           shadow=(3, 4, (40, 20, 90, 225)))
text_layer((86, 116), "Covered by Kotoha×めぐ", font(F_JP6, 44), (255, 255, 255, 250),
           shadow=(3, 4, (40, 20, 90, 225)))

# 大標題：ラブホイッスル（白色粗描邊＋薄荷綠→粉紅漸層）
title_font = font(F_JP9, 122)
text_grad((66, 190), "ラブホイッスル", title_font, (126, 242, 190), (255, 118, 168),
          stroke=20, shadow=(9, 11, (30, 14, 80, 235)))

# 歌手
text_grad((88, 372), "Kotoha×めぐ", font(F_JP9, 108), (64, 208, 150), (255, 110, 160),
          stroke=16, shadow=(7, 8, (30, 14, 80, 235)))
text_layer((90, 512), "original: CHiCO with HoneyWorks", font(F_JP7, 46), (255, 255, 255, 250),
           shadow=(3, 4, (40, 20, 90, 215)))

# tagline（歌詞）
text_layer((90, 640), "「お疲れ様」バイト終わり君を待って", font(F_JP7, 44), (255, 255, 255, 250),
           shadow=(4, 5, (40, 20, 90, 220)))
text_layer((92, 714), "止まれないよ止まんないよ", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (40, 20, 90, 215)))
text_layer((92, 782), "ブレーキ踏んでも好きなのよ", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (40, 20, 90, 215)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

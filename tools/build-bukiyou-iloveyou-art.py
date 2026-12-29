#!/usr/bin/env python3
"""不器用なI love you／angela：合成 1920×1080 主視覺 group.png。

素材：官方封面（assets/ref/bukiyou-iloveyou/cover.jpg，354×513，鉄輪梓與亀川侑）放進右側相片卡；
左側以梅紫→玫瑰→蜜桃的暮色漸層、星星／閃光／孔雀羽圖案，配上「不器用なI love you」大標題與歌手名。
輸出：assets/ref/bukiyou-iloveyou/group.png（PV 的 ARTS.bukiyouIloveyou 主視覺）。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "bukiyou-iloveyou")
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


random.seed(41)
# 梅紫夜空 → 紫羅蘭 → 玫瑰 → 珊瑚蜜桃 → 奶油杏
bg = vgrad((W, H), [(0.0, (40, 15, 70)), (0.26, (104, 42, 128)), (0.52, (186, 78, 138)),
                    (0.76, (252, 148, 132)), (1.0, (255, 214, 164))])

# 右側柔和光暈
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for r, a in [(560, 42), (420, 56), (280, 72)]:
    gd.ellipse([1400 - r, 470 - r, 1400 + r, 470 + r], fill=(255, 230, 196, a))
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(80)))

# 放射光束（以右側相片卡為中心）
rays = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(rays)
cx, cy = 1400, 500
for i in range(20):
    a0 = math.radians(i * 18)
    a1 = a0 + math.radians(7)
    R = 2400
    rd.polygon([(cx, cy), (cx + R * math.cos(a0), cy + R * math.sin(a0)),
                (cx + R * math.cos(a1), cy + R * math.sin(a1))], fill=(255, 255, 255, 16))
bg.alpha_composite(rays.filter(ImageFilter.GaussianBlur(3)))

# 細點網紋（左上與右下）
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
for gy in range(0, 600, 34):
    for gx in range(0, 820, 34):
        if (gx // 34 + gy // 34) % 2 == 0:
            dd.ellipse([gx - 3, gy - 3, gx + 3, gy + 3], fill=(255, 255, 255, 30))
for gy in range(780, H, 34):
    for gx in range(1300, W, 34):
        if (gx // 34 + gy // 34) % 2 == 0:
            dd.ellipse([gx - 4, gy - 4, gx + 4, gy + 4], fill=(255, 255, 255, 36))
bg.alpha_composite(dots)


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


def zigzag(x, y, length, amp, n, color, width=7):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    pts = []
    for i in range(n + 1):
        pts.append((x + length * i / n, y + (amp if i % 2 else -amp)))
    d.line(pts, fill=color, width=width, joint="curve")
    return layer


def feather(size, angle=0):
    """簡化的孔雀羽：外圈青綠、中圈金黃、羽心紫藍。"""
    layer = Image.new("RGBA", (size * 2, int(size * 2.6)), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx, cy = size, size * 0.82
    d.ellipse([cx - size * 0.66, cy - size * 0.82, cx + size * 0.66, cy + size * 0.82], fill=(38, 166, 154, 230))
    d.ellipse([cx - size * 0.50, cy - size * 0.62, cx + size * 0.50, cy + size * 0.62], fill=(255, 205, 92, 240))
    d.ellipse([cx - size * 0.34, cy - size * 0.42, cx + size * 0.34, cy + size * 0.42], fill=(92, 70, 170, 245))
    d.ellipse([cx - size * 0.20, cy - size * 0.25, cx + size * 0.20, cy + size * 0.25], fill=(42, 24, 82, 250))
    d.line([(cx, cy + size * 0.8), (cx, size * 2.55)], fill=(255, 226, 160, 220), width=max(3, size // 26))
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


# 裝飾：星星、閃光、鋸齒線、孔雀羽
for (x, y, s, ang, col) in [(880, 70, 36, 14, (255, 255, 255, 225)), (1750, 80, 30, -12, (255, 232, 120, 235)),
                            (60, 500, 26, 8, (255, 150, 190, 235)), (770, 940, 32, -16, (255, 232, 120, 235)),
                            (1850, 930, 34, 10, (255, 255, 255, 220))]:
    bg.alpha_composite(star(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(950, 190, 22, 10, (255, 255, 255, 235)), (90, 640, 18, -8, (255, 232, 120, 240)),
                            (1860, 200, 20, 16, (255, 255, 255, 230)), (700, 760, 16, 0, (255, 255, 255, 220)),
                            (1010, 960, 18, -10, (255, 232, 120, 235))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
# 空心星星（封面裡的塗鴉感）
for (x, y, s, ang, col) in [(820, 320, 46, -14, (255, 150, 190, 210)), (1770, 760, 42, 12, (255, 232, 120, 220))]:
    bg.alpha_composite(star(s, None, ang, outline=col, width=8), (x, y))
bg.alpha_composite(zigzag(40, 760, 190, 16, 6, (255, 150, 190, 190), 8))
bg.alpha_composite(zigzag(1660, 150, 200, 15, 6, (255, 232, 120, 200), 8))
bg.alpha_composite(feather(92, 24), (40, 300))
bg.alpha_composite(feather(70, -28), (905, 800))

# ---------- 右側相片卡：官方封面（354×513）
photo = Image.open(SRC).convert("RGB")
PW = 470
PH = round(PW * photo.height / photo.width)  # 681
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 14
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
cd = ImageDraw.Draw(card)
cd.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=38, fill=(255, 255, 255, 255))
mask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=26, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

CX, CY = 1235, 168
# 後方斜放色塊卡
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=38, fill=(255, 226, 118, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 16, CY - 22))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=38, fill=(255, 108, 164, 225))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 28, CY + 24))

# 卡片陰影與本體（微傾）
shadow = Image.new("RGBA", (CW + 180, CH + 180), (28, 10, 50, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=38, fill=(28, 10, 50, 140))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(22)), (CX - 80, CY - 66))
ROT = -3.5
card_rot = card.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - CW) // 2, CY - (card_rot.height - CH) // 2))

# 和紙膠帶（卡片上緣）
tape = Image.new("RGBA", (200, 54), (0, 0, 0, 0))
td = ImageDraw.Draw(tape)
td.rounded_rectangle([0, 0, 199, 53], radius=6, fill=(255, 246, 224, 205))
for k in range(-2, 10):
    td.line([(k * 26, 0), (k * 26 + 26, 54)], fill=(255, 178, 198, 150), width=5)
tape = tape.rotate(-34, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(tape, (CX + 18, CY - 26))

# 臉部座標（封面 354×513 → 卡片縮放、邊框、旋轉）
SC = PW / photo.width
def map_face(fx, fy):
    lx = BORDER + fx * SC - CW / 2
    ly = BORDER + fy * (PH / (photo.height)) - CH / 2
    a = math.radians(-ROT)  # PIL 逆時針旋轉，ROT 為負 → 順時針
    rx = lx * math.cos(a) - ly * math.sin(a)
    ry = lx * math.sin(a) + ly * math.cos(a)
    return [round(CX + CW / 2 + rx), round(CY + CH / 2 + ry)]

FACE_AZUSA = map_face(125, 195)
FACE_YU = map_face(215, 85)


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
text_layer((112, 92), "TVアニメ『不器用な先輩。』", font(F_JP6, 46), (255, 255, 255, 242),
           shadow=(3, 4, (32, 10, 58, 200)))
text_layer((112, 148), "オープニングテーマ", font(F_JP6, 44), (255, 232, 122, 255),
           shadow=(3, 4, (32, 10, 58, 200)))

# 大標題：兩行「不器用な」「I love you」
title1 = font(F_JP9, 172)
text_layer((108, 210), "不器用な", title1, (255, 255, 255, 255), stroke=20, stroke_fill=(255, 255, 255, 255),
           shadow=(10, 12, (40, 12, 66, 235)))
text_layer((108, 210), "不器用な", title1, (255, 104, 166, 255), stroke=0)
title2 = font(F_DIN, 208)
text_layer((108, 386), "I love you", title2, (255, 255, 255, 255), stroke=18, stroke_fill=(255, 255, 255, 255),
           shadow=(10, 12, (40, 12, 66, 235)))
text_layer((108, 386), "I love you", title2, (255, 224, 96, 255), stroke=0)

# 歌手
text_layer((116, 600), "angela", font(F_DIN_ALT, 88), (255, 255, 255, 255),
           shadow=(5, 6, (40, 12, 66, 215)))

# tagline
text_layer((116, 748), "急接近 急上昇", font(F_JP7, 56), (255, 255, 255, 245),
           shadow=(4, 5, (40, 12, 66, 205)))
text_layer((116, 824), "見つめ合うだけで 高鳴っていくのは何故?", font(F_JP6, 46), (255, 255, 255, 240),
           shadow=(4, 5, (40, 12, 66, 200)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 80), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACE_AZUSA, FACE_YU)

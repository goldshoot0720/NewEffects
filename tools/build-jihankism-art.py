#!/usr/bin/env python3
"""ジハンキズム／ビバラッシュ：合成 1920×1080 主視覺 group.png。

素材：官方 Music Video 的 YouTube 縮圖（assets/ref/jihankism/cover.jpg 1280×720：視覺系主唱的青色調特寫、
白花與金屬質感的「JIHANKISM」「VIVARUSH」標誌）。cover.jpg 放進右側主相片卡；右下小卡改畫一台自販機與罐裝飲料
（呼應曲名「ジハンキズム」與「ヌルい缶ジュース」「キミは微炭酸」）。左側以 MV 的青色、白、金屬金與深藍為底
（青色漸層、网点、上升的氣泡、金色閃電、星芒），配上大標題「ジハンキズム」、歌手「ビバラッシュ」與作詞作曲編曲標示。
輸出 assets/ref/jihankism/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "jihankism")
SRC = os.path.join(REF, "cover.jpg")
OUT = os.path.join(REF, "group.png")
W, H = 1920, 1080


def find_font(pattern, fallback):
    hits = sorted(glob.glob(pattern))
    return hits[0] if hits else fallback


F_JP9 = find_font("/System/Library/Fonts/*W9.ttc", "/System/Library/Fonts/Hiragino Sans GB.ttc")
F_JP7 = find_font("/System/Library/Fonts/*W7.ttc", F_JP9)
F_JP6 = find_font("/System/Library/Fonts/*W6.ttc", F_JP9)
F_LATIN = find_font("/System/Library/Fonts/Supplemental/Arial Bold.ttf", F_JP9)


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


random.seed(410)
# 深青 → 青 → 亮青 → 深青藍（呼應 MV 的青色調與金屬藍）
bg = vgrad((W, H), [(0.0, (3, 36, 52)), (0.28, (10, 104, 130)), (0.56, (34, 178, 202)),
                    (0.8, (12, 118, 150)), (1.0, (4, 52, 76))])

# 柔光光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1420, 330, 700, (190, 250, 255, 120)), (240, 920, 560, (255, 196, 80, 70)),
                         (820, 80, 460, (140, 240, 255, 95)), (1800, 1000, 420, (90, 220, 255, 105)),
                         (520, 420, 420, (255, 255, 255, 60))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(130)))

# 斜射光束（舞台聚光燈）
beams = Image.new("RGBA", (W, H), (0, 0, 0, 0))
bd = ImageDraw.Draw(beams)
for (x0, w0, x1, w1, col) in [(120, 90, 760, 300, (200, 250, 255, 40)),
                              (560, 70, 1500, 280, (255, 220, 150, 36)),
                              (900, 80, 300, 260, (255, 255, 255, 30)),
                              (1500, 90, 1000, 260, (255, 200, 110, 30))]:
    bd.polygon([(x0 - w0, -20), (x0 + w0, -20), (x1 + w1, H + 20), (x1 - w1, H + 20)], fill=col)
bg.alpha_composite(beams.filter(ImageFilter.GaussianBlur(26)))

# 網點（白色圓點陣列，越往右下越淡）
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
for gy in range(24, H, 36):
    for gx in range(24, W, 36):
        fade = max(0.0, 1.0 - (gx + gy) / (W + H) * 1.6)
        if fade > 0.05:
            r = 5 + 5 * fade
            dd.ellipse([gx - r, gy - r, gx + r, gy + r], fill=(255, 255, 255, int(18 + 60 * fade)))
bg.alpha_composite(dots.filter(ImageFilter.GaussianBlur(1.2)))


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


# 上升的氣泡（微炭酸）
bubbles = Image.new("RGBA", (W, H), (0, 0, 0, 0))
bdw = ImageDraw.Draw(bubbles)
for (cx, cy, r) in [(1000, 700, 16), (940, 640, 10), (1010, 800, 22), (900, 880, 12), (990, 940, 18),
                    (60, 900, 12), (250, 1000, 18), (640, 1010, 10), (880, 1010, 16), (1200, 980, 12),
                    (1500, 70, 10), (1700, 60, 16), (1900, 180, 12), (960, 60, 9), (760, 60, 12), (60, 60, 10),
                    (420, 1010, 8), (170, 980, 7)]:
    bdw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 255, 255, 150), width=3)
    bdw.ellipse([cx - r * 0.45, cy - r * 0.55, cx - r * 0.05, cy - r * 0.15], fill=(255, 255, 255, 170))
bg.alpha_composite(bubbles.filter(ImageFilter.GaussianBlur(0.6)))


def bolt(x, y, s, color, outline):
    """金色閃電（Divine trigger），左上角放在 (x, y)，邊長 s。"""
    pts = [(0, 0), (0.62, 0), (0.30, 0.42), (0.66, 0.42), (0.12, 1.0), (0.34, 0.56), (0.0, 0.56)]
    layer = Image.new("RGBA", (int(s) + 12, int(s) + 12), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.polygon([(px * s + 6, py * s + 6) for px, py in pts], fill=color, outline=outline, width=5)
    return layer


for (x, y, s) in [(700, 360, 180), (900, 560, 100)]:
    bg.alpha_composite(bolt(x, y, s, (255, 214, 84, 235), (255, 255, 255, 240)), (x, y))

for (x, y, s, ang, col) in [(700, 56, 30, 12, (255, 255, 255, 240)), (1870, 58, 24, -10, (255, 250, 190, 245)),
                            (618, 522, 20, 8, (255, 255, 255, 235)), (718, 1012, 24, -14, (255, 250, 190, 235)),
                            (1892, 1012, 26, 10, (255, 255, 255, 230)), (956, 640, 16, 6, (255, 255, 255, 225)),
                            (44, 462, 18, -8, (255, 250, 190, 240)), (558, 232, 18, 14, (255, 255, 255, 230)),
                            (1342, 990, 18, 10, (255, 255, 255, 235)), (1700, 90, 20, 16, (140, 236, 255, 240)),
                            (100, 700, 22, -12, (255, 230, 120, 235))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))

# ---------- 右側主相片卡：cover.jpg（1280×720）
photo = Image.open(SRC).convert("RGB")
OW, OH = photo.size
PW = 790
PH = round(PW * photo.height / photo.width)
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 16
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
ImageDraw.Draw(card).rounded_rectangle([0, 0, CW - 1, CH - 1], radius=40, fill=(255, 255, 255, 255))
mask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=28, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

CX, CY = 1034, 196
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(28, 70, 150, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(246, 182, 66, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (20, 8, 50, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(3, 30, 44, 170))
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


FACES = [map_face(300, 215)]

# ---------- 右下小卡：自販機與罐裝飲料（手繪）
SW, SH = 800, 450  # 2 倍解析度繪製，再縮小
il = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
d = ImageDraw.Draw(il)
# 地面陰影
d.ellipse([60, 372, 400, 420], fill=(6, 40, 60, 90))
d.ellipse([430, 372, 760, 420], fill=(6, 40, 60, 90))
# 自販機本體
MX0, MY0, MX1, MY1 = 90, 40, 360, 392
d.rounded_rectangle([MX0 + 10, MY0 + 12, MX1 + 14, MY1 + 10], radius=26, fill=(120, 20, 24, 120))
d.rounded_rectangle([MX0, MY0, MX1, MY1], radius=24, fill=(226, 52, 44))
# 側面（深紅）
d.rounded_rectangle([MX1 - 26, MY0, MX1, MY1], radius=20, fill=(178, 34, 36))
# 頂部招牌（深藍＋金）
d.rounded_rectangle([MX0 + 12, MY0 + 12, MX1 - 34, MY0 + 74], radius=14, fill=(24, 58, 130))
d.rectangle([MX0 + 30, MY0 + 56, MX1 - 52, MY0 + 62], fill=(246, 182, 66))
# 陳列窗
WX0, WY0, WX1, WY1 = MX0 + 16, MY0 + 92, MX1 - 40, MY0 + 262
d.rounded_rectangle([WX0, WY0, WX1, WY1], radius=12, fill=(226, 246, 255))
can_cols = [(255, 140, 40), (60, 140, 220), (80, 190, 110), (250, 200, 60), (240, 100, 160), (230, 60, 60)]
for i, col in enumerate(can_cols):
    r, c = divmod(i, 3)
    x = WX0 + 22 + c * 66
    y = WY0 + 20 + r * 78
    d.rounded_rectangle([x, y, x + 46, y + 62], radius=10, fill=col)
    d.rounded_rectangle([x + 2, y, x + 44, y + 10], radius=5, fill=(220, 230, 236))
    d.rectangle([x + 6, y + 26, x + 40, y + 36], fill=(255, 255, 255))
    d.rounded_rectangle([x - 6, y + 60, x + 52, y + 70], radius=5, fill=(180, 200, 210))
# 投幣面板
PX0, PY0, PX1, PY1 = MX1 - 36, MY0 + 92, MX1 - 6, MY1 - 70
d.rounded_rectangle([PX0, PY0, PX1, PY1], radius=8, fill=(24, 58, 130))
d.rounded_rectangle([PX0 + 8, PY0 + 14, PX1 - 8, PY0 + 60], radius=6, fill=(12, 30, 70))
d.ellipse([PX0 + 10, PY0 + 80, PX1 - 10, PY0 + 100], fill=(246, 182, 66))
for k in range(3):
    d.ellipse([PX0 + 10, PY0 + 116 + k * 22, PX1 - 10, PY0 + 130 + k * 22], fill=(200, 220, 240))
# 取物口
d.rounded_rectangle([MX0 + 22, MY1 - 60, MX1 - 48, MY1 - 16], radius=10, fill=(12, 30, 70))
d.rounded_rectangle([MX0 + 32, MY1 - 52, MX1 - 58, MY1 - 24], radius=8, fill=(40, 70, 120))
# 機身下緣
d.rectangle([MX0, MY1 - 14, MX1, MY1 - 2], fill=(178, 34, 36))


def can(x, y, w, h, body, band):
    d.rounded_rectangle([x, y + 10, x + w, y + h], radius=w * 0.28, fill=body)
    d.rounded_rectangle([x + 2, y, x + w - 2, y + 18], radius=w * 0.26, fill=(222, 232, 238))
    d.ellipse([x + w * 0.36, y + 3, x + w * 0.64, y + 11], fill=(170, 186, 196))
    d.rectangle([x, y + h * 0.36, x + w, y + h * 0.62], fill=band)
    d.rounded_rectangle([x + 2, y + h - 10, x + w - 2, y + h + 2], radius=6, fill=(190, 204, 214))
    d.rounded_rectangle([x + w * 0.14, y + 22, x + w * 0.30, y + h - 16], radius=6, fill=(255, 255, 255, 90))


can(420, 236, 96, 150, (246, 182, 66), (24, 58, 130))
can(540, 262, 96, 150, (24, 58, 130), (255, 255, 255))
can(660, 236, 96, 150, (255, 255, 255), (226, 52, 44))
for (cx, cy, r) in [(470, 200, 9), (510, 170, 6), (590, 190, 8), (630, 150, 5), (710, 190, 10), (750, 160, 6), (450, 120, 6), (700, 90, 7)]:
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 255, 255, 200), width=3)
    d.ellipse([cx - r * 0.45, cy - r * 0.55, cx - r * 0.05, cy - r * 0.15], fill=(255, 255, 255, 220))
il = il.resize((400, 225), Image.LANCZOS)
# 底色（淡青）
panel = Image.new("RGBA", (400, 225), (0, 0, 0, 0))
panel.paste(Image.new("RGBA", (400, 225), (226, 246, 255, 255)), (0, 0))
panel.alpha_composite(il)
SB = 12
SCW, SCH = 400 + SB * 2, 225 + SB * 2
scard = Image.new("RGBA", (SCW, SCH), (0, 0, 0, 0))
ImageDraw.Draw(scard).rounded_rectangle([0, 0, SCW - 1, SCH - 1], radius=30, fill=(255, 255, 255, 255))
smask = Image.new("L", (400, 225), 0)
ImageDraw.Draw(smask).rounded_rectangle([0, 0, 399, 224], radius=20, fill=255)
scard.paste(panel, (SB, SB), smask)
SX, SY = 1336, 716
sshadow = Image.new("RGBA", (SCW + 120, SCH + 120), (20, 8, 50, 0))
ImageDraw.Draw(sshadow).rounded_rectangle([60, 60, 60 + SCW - 1, 60 + SCH - 1], radius=30, fill=(3, 30, 44, 170))
bg.alpha_composite(sshadow.filter(ImageFilter.GaussianBlur(18)), (SX - 50, SY - 40))
SROT = 6.0
sc_rot = scard.rotate(SROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(sc_rot, (SX - (sc_rot.width - SCW) // 2, SY - (sc_rot.height - SCH) // 2))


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


def fit_font(path, text, size, max_w):
    while size > 40 and font(path, size).getlength(text) > max_w:
        size -= 2
    return font(path, size), size


# kicker
text_layer((84, 40), "ビバラッシュ「ジハンキズム」Music Video", font(F_JP6, 40), (255, 255, 255, 250),
           shadow=(3, 4, (3, 30, 44, 220)))
text_layer((86, 94), "TVアニメ『自動販売機に生まれ変わった俺は迷宮を彷徨う』第3期オープニングテーマ", font(F_JP6, 32),
           (255, 255, 255, 245), shadow=(3, 4, (3, 30, 44, 215)))
text_layer((86, 136), "作詞：るいまる ／ 作曲：パーミー。 ／ 編曲：ビバラッシュ・GAK", font(F_JP6, 30),
           (255, 244, 200, 240), shadow=(3, 4, (3, 30, 44, 210)))

# 大標題：ジハンキズム（深藍描邊＋金屬金→橘漸層）
tf, tsize = fit_font(F_JP9, "ジハンキズム", 128, 920)
text_grad((56, 186), "ジハンキズム", tf, (255, 236, 140), (255, 128, 40),
          stroke=20, stroke_fill=(24, 58, 130), shadow=(9, 11, (3, 30, 44, 235)))

# 歌手
text_grad((84, 386), "ビバラッシュ", font(F_JP9, 92), (255, 255, 255), (255, 214, 110),
          stroke=14, stroke_fill=(24, 58, 130), shadow=(6, 7, (3, 30, 44, 230)))
text_layer((88, 512), "VIVARUSH - JIHANKISM", font(F_LATIN, 30), (255, 255, 255, 250),
           shadow=(3, 4, (3, 30, 44, 215)))
text_layer((88, 556), "Divine trigger ／ ジハンキズム", font(F_JP6, 30), (255, 244, 200, 240),
           shadow=(3, 4, (3, 30, 44, 210)))

# tagline（歌詞）
text_layer((90, 712), "Divine trigger　ヌルい缶ジュース", font(F_JP7, 48), (255, 255, 255, 250),
           shadow=(4, 5, (3, 30, 44, 220)))
text_layer((92, 782), "いらっしゃいませ　覚悟を販売中", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (3, 30, 44, 215)))
text_layer((92, 846), "「守りたい」それが武器に", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (3, 30, 44, 215)))
text_layer((92, 910), "終わらせない", font(F_JP6, 44), (255, 255, 255, 245),
           shadow=(3, 4, (3, 30, 44, 215)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES, "title size", tsize)

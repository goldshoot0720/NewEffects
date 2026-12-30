#!/usr/bin/env python3
"""ガラクタロード／初星学園（HATSUBOSHI GAKUEN，藤田ことね）：合成 1920×1080 主視覺 group.png。

素材：使用者提供的 MV 截圖（assets/ref/garakuta/cover.jpg 1279×546，mv2 舞台鏡頭去掉上下黑邊；
mv1.jpg 1279×720，遊戲內曲目卡：封面、曲名「ガラクタロード」、歌手「藤田 ことね」、作詞 Rou-hou／作曲 佐藤貴文／編曲 鈴木俊介、大澤めい）。
cover.jpg 放進右側主相片卡，mv1 放進右下小卡；左側以 MV 的霓虹舞台（深夜藍紫→洋紅漸層、LED 點陣、斜射光束、星芒）為底，
配上大標題「ガラクタロード」、歌手「初星学園」「藤田ことね」與作詞作曲編曲標示。
輸出 assets/ref/garakuta/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "garakuta")
SRC = os.path.join(REF, "cover.jpg")
SUB = os.path.join(REF, "mv1.jpg")
OUT = os.path.join(REF, "group.png")
W, H = 1920, 1080


def find_font(pattern, fallback):
    hits = sorted(glob.glob(pattern))
    return hits[0] if hits else fallback


F_JP9 = find_font("/System/Library/Fonts/*W9.ttc", "/System/Library/Fonts/Hiragino Sans GB.ttc")
F_JP7 = find_font("/System/Library/Fonts/*W7.ttc", F_JP9)
F_JP6 = find_font("/System/Library/Fonts/*W6.ttc", F_JP9)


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


random.seed(409)
# 深夜藍紫 → 紫 → 洋紅（呼應 MV 的霓虹舞台與 LED 燈牆）
bg = vgrad((W, H), [(0.0, (26, 12, 62)), (0.34, (70, 28, 126)),
                    (0.68, (146, 42, 152)), (1.0, (238, 96, 164))])

# 舞台燈光光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1440, 320, 640, (255, 110, 200, 120)), (260, 900, 560, (90, 220, 255, 105)),
                         (820, 60, 460, (255, 240, 150, 95)), (1800, 1000, 420, (255, 150, 90, 105)),
                         (520, 420, 420, (180, 120, 255, 90))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(130)))

# 斜射光束（舞台聚光燈）
beams = Image.new("RGBA", (W, H), (0, 0, 0, 0))
bd = ImageDraw.Draw(beams)
for (x0, w0, x1, w1, col) in [(120, 90, 760, 300, (120, 230, 255, 46)),
                              (560, 70, 1500, 280, (255, 120, 220, 42)),
                              (900, 80, 300, 260, (255, 245, 160, 34)),
                              (1500, 90, 1000, 260, (255, 160, 110, 34))]:
    bd.polygon([(x0 - w0, -20), (x0 + w0, -20), (x1 + w1, H + 20), (x1 - w1, H + 20)], fill=col)
bg.alpha_composite(beams.filter(ImageFilter.GaussianBlur(26)))

# LED 點陣燈牆（棋盤格排列的圓角方塊）
leds = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(leds)
palette = [(255, 255, 255), (255, 120, 210), (110, 226, 255), (255, 236, 150)]
for gy in range(0, H + 48, 48):
    for gx in range(0, W + 48, 48):
        if (gx // 48 + gy // 48) % 2 == 0 and random.random() < 0.6:
            col = random.choice(palette)
            a = random.randint(28, 78)
            ld.rounded_rectangle([gx + 8, gy + 8, gx + 32, gy + 32], radius=6, fill=col + (a,))
bg.alpha_composite(leds)


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, s, ang, col) in [(700, 56, 30, 12, (255, 255, 255, 240)), (1870, 58, 24, -10, (255, 250, 190, 245)),
                            (618, 522, 20, 8, (255, 255, 255, 235)), (718, 1012, 24, -14, (255, 250, 190, 235)),
                            (1892, 1012, 26, 10, (255, 255, 255, 230)), (956, 640, 16, 6, (255, 255, 255, 225)),
                            (44, 462, 18, -8, (255, 250, 190, 240)), (558, 232, 18, 14, (255, 255, 255, 230)),
                            (1342, 990, 18, 10, (255, 255, 255, 235)), (1700, 90, 20, 16, (140, 236, 255, 240)),
                            (100, 700, 22, -12, (255, 140, 220, 235))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))

# ---------- 右側主相片卡：cover.jpg（1279×546）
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
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 96, 190, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(96, 220, 255, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (20, 8, 50, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(20, 8, 50, 170))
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


FACES = [map_face(655, 202)]

# ---------- 右下小卡：mv1（1279×720，遊戲內曲目卡）
sub = Image.open(SUB).convert("RGB")
SW = 400
SH = round(SW * sub.height / sub.width)
sub = sub.resize((SW, SH), Image.LANCZOS).convert("RGBA")
SB = 12
SCW, SCH = SW + SB * 2, SH + SB * 2
scard = Image.new("RGBA", (SCW, SCH), (0, 0, 0, 0))
ImageDraw.Draw(scard).rounded_rectangle([0, 0, SCW - 1, SCH - 1], radius=30, fill=(255, 255, 255, 255))
smask = Image.new("L", (SW, SH), 0)
ImageDraw.Draw(smask).rounded_rectangle([0, 0, SW - 1, SH - 1], radius=20, fill=255)
scard.paste(sub, (SB, SB), smask)
SX, SY = 1336, 716
sshadow = Image.new("RGBA", (SCW + 120, SCH + 120), (20, 8, 50, 0))
ImageDraw.Draw(sshadow).rounded_rectangle([60, 60, 60 + SCW - 1, 60 + SCH - 1], radius=30, fill=(20, 8, 50, 170))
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
text_layer((84, 44), "初星学園「ガラクタロード」Official Music Video", font(F_JP6, 40), (255, 255, 255, 250),
           shadow=(3, 4, (28, 10, 60, 220)))
text_layer((86, 98), "作詞：Rou-hou ／ 作曲：佐藤貴文 ／ 編曲：鈴木俊介・大澤めい（Bandai Namco Studios Inc.）", font(F_JP6, 32),
           (255, 255, 255, 245), shadow=(3, 4, (28, 10, 60, 215)))

# 大標題：ガラクタロード（白色粗描邊＋亮黃→洋紅漸層）
tf, tsize = fit_font(F_JP9, "ガラクタロード", 128, 920)
text_grad((56, 168), "ガラクタロード", tf, (255, 230, 84), (255, 84, 168),
          stroke=20, shadow=(9, 11, (26, 8, 56, 235)))

# 歌手
text_grad((84, 368), "初星学園", font(F_JP9, 92), (120, 232, 255), (255, 120, 210),
          stroke=14, shadow=(6, 7, (26, 8, 56, 230)))
text_layer((88, 494), "藤田ことね ／ CV：飯田ヒカル", font(F_JP7, 44), (255, 255, 255, 250),
           shadow=(3, 4, (28, 10, 60, 215)))
text_layer((88, 558), "HATSUBOSHI GAKUEN - GARAKUTA ROAD", font(F_JP6, 30), (255, 244, 200, 240),
           shadow=(3, 4, (28, 10, 60, 210)))

# tagline（歌詞）
text_layer((90, 712), "わっはっは　笑おうぜ", font(F_JP7, 48), (255, 255, 255, 250),
           shadow=(4, 5, (28, 10, 60, 220)))
text_layer((92, 782), "私、宇宙の　メ組のメ！", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (28, 10, 60, 215)))
text_layer((92, 846), "どや！どや！どや！どや！", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (28, 10, 60, 215)))
text_layer((92, 910), "人生って一度キリキリだもんね", font(F_JP6, 44), (255, 255, 255, 245),
           shadow=(3, 4, (28, 10, 60, 215)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES, "title size", tsize)

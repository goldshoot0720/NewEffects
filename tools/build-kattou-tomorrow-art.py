#!/usr/bin/env python3
"""葛藤Tomorrow／Lezel：合成 1920×1080 主視覺 group.png。

素材：官方單曲封面（assets/ref/kattou-tomorrow/cover.jpg，1200×1200，Lezel「葛藤Tomorrow」）
放進右側相片卡；左側以深藍夜空→電光藍→青色的漸層、發光魔法陣、符文刻度、斜向光條、
半調網點與星芒，配上「葛藤Tomorrow」大標題與歌手名 Lezel。輸出 assets/ref/kattou-tomorrow/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "kattou-tomorrow")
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


random.seed(403)
# 深藍夜空 → 寶藍 → 電光藍 → 青（封面的魔法陣配色）
bg = vgrad((W, H), [(0.0, (4, 8, 30)), (0.38, (13, 34, 118)), (0.74, (26, 86, 212)),
                    (1.0, (78, 196, 248))])

# 斜向光條
stripes = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(stripes)
cols = [(255, 255, 255, 18), (120, 232, 255, 40), (60, 120, 255, 36), (255, 255, 255, 26)]
for i in range(-10, 30):
    x0 = i * 180
    col = cols[i % len(cols)]
    sd.polygon([(x0, 0), (x0 + 58, 0), (x0 - 320, H), (x0 - 378, H)], fill=col)
bg.alpha_composite(stripes)

# 半調網點（左下與右上）
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
for y in range(0, H, 26):
    for x in range(0, W, 26):
        r = 0
        if x + y < 820:
            r = max(0, (820 - (x + y)) / 820 * 11)
        if (W - x) + (H - y) < 760:
            r = max(r, (760 - ((W - x) + (H - y))) / 760 * 10)
        if r > 1.2:
            dd.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 52))
bg.alpha_composite(dots)

# 左側柔光
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1380, 520, 640, (90, 220, 255, 84)), (300, 900, 460, (60, 110, 255, 78)),
                         (980, 120, 320, (150, 236, 255, 56))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(110)))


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


def ring(draw, cx, cy, r, color, width=4):
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=width)


# ---------- 右側魔法陣（封面背景的發光魔法陣）
mc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
md = ImageDraw.Draw(mc)
MCX, MCY = 1270, 520
for (r, col, wdt) in [(520, (110, 226, 255, 120), 6), (470, (90, 200, 255, 80), 3),
                      (380, (130, 236, 255, 110), 5), (300, (90, 190, 255, 70), 3),
                      (150, (150, 240, 255, 90), 4)]:
    ring(md, MCX, MCY, r, col, wdt)
# 符文刻度
for k in range(72):
    a = 2 * math.pi * k / 72
    r0, r1 = 470, 520
    md.line([(MCX + r0 * math.cos(a), MCY + r0 * math.sin(a)),
             (MCX + r1 * math.cos(a), MCY + r1 * math.sin(a))], fill=(170, 240, 255, 110), width=4)
for k in range(24):
    a = 2 * math.pi * k / 24
    md.line([(MCX + 300 * math.cos(a), MCY + 300 * math.sin(a)),
             (MCX + 380 * math.cos(a), MCY + 380 * math.sin(a))], fill=(150, 236, 255, 80), width=3)
# 內接六芒星
for off in (0, math.pi / 3):
    pts = [(MCX + 380 * math.cos(off + i * 2 * math.pi / 3), MCY + 380 * math.sin(off + i * 2 * math.pi / 3))
           for i in range(3)]
    md.polygon(pts, outline=(140, 232, 255, 90), width=4)
# 小圓點
for k in range(36):
    a = 2 * math.pi * k / 36
    x, y = MCX + 425 * math.cos(a), MCY + 425 * math.sin(a)
    md.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(190, 246, 255, 130))
glow_mc = mc.filter(ImageFilter.GaussianBlur(16))
bg.alpha_composite(glow_mc)
bg.alpha_composite(mc)

# 星芒
for (x, y, s, ang, col) in [(860, 86, 34, 12, (255, 255, 255, 240)), (1790, 62, 28, -10, (150, 240, 255, 245)),
                            (52, 430, 26, 8, (150, 240, 255, 235)), (760, 1006, 28, -14, (255, 180, 90, 240)),
                            (1872, 1010, 30, 10, (255, 255, 255, 230)), (990, 620, 20, 6, (255, 255, 255, 225)),
                            (40, 720, 18, -8, (150, 240, 255, 240)), (560, 148, 16, 14, (255, 255, 255, 225))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(930, 250, 22, 8, (255, 255, 255, 235)), (66, 566, 18, -10, (255, 180, 90, 240)),
                            (1902, 240, 20, 14, (255, 255, 255, 230)), (668, 824, 16, 0, (150, 240, 255, 220)),
                            (1030, 934, 16, -10, (255, 255, 255, 230)), (500, 300, 14, 6, (150, 240, 255, 225)),
                            (1460, 986, 16, -8, (255, 255, 255, 215))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))
for (x, y, s, ang, col) in [(918, 522, 28, 10, (255, 255, 255, 225)), (58, 902, 24, -12, (150, 240, 255, 235)),
                            (1846, 384, 22, 14, (255, 255, 255, 215))]:
    bg.alpha_composite(star(s, col, ang), (x, y))

# ---------- 右側相片卡：官方封面（1200×1200）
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
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(96, 226, 255, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 16, CY - 22))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(44, 96, 255, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 28, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (2, 6, 40, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(2, 6, 40, 170))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(24)), (CX - 80, CY - 64))
ROT = -3.0
card_rot = card.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - CW) // 2, CY - (card_rot.height - CH) // 2))

# 發光邊框
edge = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
ImageDraw.Draw(edge).rounded_rectangle([2, 2, CW - 3, CH - 3], radius=40, outline=(120, 232, 255, 170), width=6)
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


FACES = [map_face(650, 575), map_face(430, 840)]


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
text_layer((104, 78), "TVアニメ『嘆きの亡霊は引退したい』", font(F_JP6, 42), (255, 255, 255, 250),
           shadow=(3, 4, (2, 10, 48, 220)))
text_layer((106, 134), "オープニングテーマ", font(F_JP6, 46), (130, 236, 255, 255),
           shadow=(3, 4, (2, 10, 48, 220)))

# 大標題：「葛藤Tomorrow」（白色粗描邊貼紙風＋上白下青的漸層填色）
title_font = font(F_JP9, 108)
shadow_c = (2, 10, 50, 240)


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


text_grad((100, 244), "葛藤", title_font, (255, 242, 170), (255, 150, 52), shadow=(9, 11, shadow_c))
text_grad((332, 244), "Tomorrow", title_font, (132, 236, 255), (52, 150, 255), shadow=(9, 11, shadow_c))

# 歌手
text_layer((112, 408), "Lezel", font(F_DIN, 104), (255, 255, 255, 255),
           shadow=(5, 6, (2, 10, 48, 230)))
text_layer((368, 446), "レゼル", font(F_JP6, 46), (255, 190, 96, 255),
           shadow=(4, 5, (2, 10, 48, 215)))

# tagline
text_layer((112, 640), "明日は必ず来るなんて本当かな", font(F_JP7, 54), (255, 255, 255, 248),
           shadow=(4, 5, (2, 10, 48, 215)))
text_layer((114, 716), "後悔はないのさ 誰にも止められない", font(F_JP6, 46), (206, 244, 255, 245),
           shadow=(3, 4, (2, 10, 48, 210)))
text_layer((114, 782), "行き先求めず 君と旅に出ようか", font(F_JP6, 46), (206, 244, 255, 245),
           shadow=(3, 4, (2, 10, 48, 210)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(200, 244, 255, 110), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

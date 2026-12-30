#!/usr/bin/env python3
"""好き！雪！本気マジック（Mitchie M／Covered by Kotoha）：合成 1920×1080 主視覺 group.png。

素材：Kotoha 翻唱 MV 封面（assets/ref/suki-yuki-maji-magic/cover.jpg，1280×720，Illust：笹倉紅葉）
放進右側主相片卡；使用者提供的 MV 截圖 mv2.jpg（魔法少女插畫）裁去左側歌詞後放進右下小卡。
左側以 SNOW MIKU 2014「Magical Snow」的冬夜深藍→極光青漸層、極光帶、雪花、四葉草、五彩紙花與星芒，
配上兩行大標題「好き！雪！／本気マジック」、歌手 Kotoha、原曲 Mitchie M 與 SNOW MIKU 2014 テーマソング標示。
輸出 assets/ref/suki-yuki-maji-magic/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "suki-yuki-maji-magic")
SRC = os.path.join(REF, "cover.jpg")
SUB = os.path.join(REF, "mv2.jpg")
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
# 冬夜深藍 → 寶石藍 → 極光青（Snow Miku 2014 Magical Snow 的夜空）
bg = vgrad((W, H), [(0.0, (8, 18, 66)), (0.34, (18, 46, 132)),
                    (0.66, (26, 108, 178)), (1.0, (120, 208, 236))])

# 柔和光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1420, 420, 640, (120, 245, 220, 95)), (240, 880, 520, (255, 150, 205, 85)),
                         (900, 70, 420, (150, 200, 255, 90)), (1770, 950, 380, (140, 255, 205, 85)),
                         (620, 420, 380, (255, 235, 160, 70))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(140)))


# 極光帶：三條波浪光帶（綠、青、粉紫），模糊後疊在夜空上
def aurora(y0, amp, wavelength, phase, thick, col, alpha):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    top, bot = [], []
    for x in range(-20, W + 21, 12):
        y = y0 + amp * math.sin(x / wavelength + phase) + amp * 0.4 * math.sin(x / (wavelength * 0.37) + phase * 2)
        top.append((x, y))
        bot.append((x, y + thick))
    d.polygon(top + bot[::-1], fill=col + (alpha,))
    return layer.filter(ImageFilter.GaussianBlur(46))


for (y0, amp, wl, ph, th, col, al) in [
    (150, 70, 260, 0.4, 120, (110, 255, 190), 105),
    (250, 90, 320, 2.1, 90, (110, 220, 255), 95),
    (120, 60, 210, 4.0, 70, (255, 150, 225), 80),
    (520, 80, 300, 1.2, 110, (130, 245, 210), 55),
]:
    bg.alpha_composite(aurora(y0, amp, wl, ph, th, col, al))

# 星星
stars = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(stars)
for i in range(230):
    x = random.randint(0, W)
    y = random.randint(0, H)
    r = random.choice([1, 1, 2, 2, 3])
    a = random.randint(110, 235)
    col = random.choice([(255, 255, 255, a), (255, 248, 200, a), (200, 240, 255, a), (255, 205, 235, a)])
    sd.ellipse([x - r, y - r, x + r, y + r], fill=col)
bg.alpha_composite(stars)


def snowflake(size, color, angle=0, width=3):
    layer = Image.new("RGBA", (size * 3, size * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size * 1.5
    for k in range(6):
        a = math.radians(angle + k * 60)
        x1, y1 = c + math.cos(a) * size, c + math.sin(a) * size
        d.line([(c, c), (x1, y1)], fill=color, width=width)
        for f, bl in ((0.55, 0.32), (0.78, 0.22)):
            bx, by = c + math.cos(a) * size * f, c + math.sin(a) * size * f
            for sgn in (-1, 1):
                b = a + sgn * math.radians(55)
                d.line([(bx, by), (bx + math.cos(b) * size * bl, by + math.sin(b) * size * bl)], fill=color, width=max(2, width - 1))
    return layer


for (x, y, s, ang, col, wd) in [
    (1180, 60, 42, 10, (255, 255, 255, 215), 4), (1800, 80, 34, 0, (255, 255, 255, 200), 4),
    (930, 330, 30, 20, (255, 255, 255, 185), 3), (960, 860, 44, 5, (255, 255, 255, 205), 4),
    (1290, 760, 30, 14, (255, 255, 255, 180), 3), (1870, 620, 26, 8, (255, 255, 255, 180), 3),
    (60, 420, 26, 12, (255, 255, 255, 170), 3), (700, 980, 30, 18, (255, 255, 255, 175), 3),
    (1640, 1010, 24, 6, (255, 255, 255, 170), 3), (1120, 980, 22, 22, (255, 255, 255, 160), 3),
]:
    bg.alpha_composite(snowflake(s, col, ang, wd), (int(x - s * 1.5), int(y - s * 1.5)))


def clover(size, color, angle=0):
    layer = Image.new("RGBA", (size * 4, size * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size * 2
    for dx, dy in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
        cx, cy = c + dx * size * 0.62, c + dy * size * 0.62
        r = size * 0.62
        d.ellipse([cx - r, cy - r * 0.86, cx + r, cy + r * 0.86], fill=color)
    d.line([(c, c + size * 0.2), (c + size * 0.1, c + size * 1.7)], fill=color, width=max(3, int(size * 0.22)))
    return layer.rotate(angle, expand=False, resample=Image.BICUBIC)


for (x, y, s, col, ang) in [
    (890, 120, 22, (120, 235, 170, 200), -18), (1760, 720, 18, (150, 245, 190, 190), 14),
    (100, 590, 18, (140, 240, 180, 185), 10), (760, 620, 16, (180, 250, 210, 190), -8),
    (1240, 1030, 18, (140, 240, 180, 190), 20), (60, 990, 16, (160, 245, 200, 180), -12),
]:
    bg.alpha_composite(clover(s, col, ang), (int(x - s * 2), int(y - s * 2)))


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

# 五彩紙花（コンフェッティ）
conf_cols = [(255, 120, 170), (255, 210, 110), (120, 225, 255), (130, 240, 180), (255, 160, 110), (200, 160, 255)]
for i in range(46):
    x = random.randint(0, W)
    y = random.randint(0, H)
    if 1000 < x < 1880 and 120 < y < 720:
        continue
    w, h = random.randint(8, 18), random.randint(4, 9)
    layer = Image.new("RGBA", (w * 3, h * 3), (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle([w, h, w + w, h + h], radius=3, fill=conf_cols[i % len(conf_cols)] + (210,))
    layer = layer.rotate(random.randint(0, 180), resample=Image.BICUBIC)
    bg.alpha_composite(layer, (x - w, y - h))


# ---------- 右下小卡：使用者提供的魔法少女 MV 截圖（裁去左側歌詞）
sub = Image.open(SUB).convert("RGB")
sub = sub.crop((540, 0, sub.width, sub.height))
OW2, OH2 = sub.size
PW2 = 360
PH2 = round(PW2 * OH2 / OW2)
sub = sub.resize((PW2, PH2), Image.LANCZOS).convert("RGBA")
B2 = 14
CW2, CH2 = PW2 + B2 * 2, PH2 + B2 * 2
card2 = Image.new("RGBA", (CW2, CH2), (0, 0, 0, 0))
ImageDraw.Draw(card2).rounded_rectangle([0, 0, CW2 - 1, CH2 - 1], radius=34, fill=(255, 255, 255, 255))
mask2 = Image.new("L", (PW2, PH2), 0)
ImageDraw.Draw(mask2).rounded_rectangle([0, 0, PW2 - 1, PH2 - 1], radius=24, fill=255)
card2.paste(sub, (B2, B2), mask2)
CX2, CY2, ROT2 = 1436, 646, 5.0
sh2 = Image.new("RGBA", (CW2 + 140, CH2 + 140), (10, 20, 70, 0))
ImageDraw.Draw(sh2).rounded_rectangle([70, 70, 70 + CW2 - 1, 70 + CH2 - 1], radius=34, fill=(10, 20, 70, 150))
bg.alpha_composite(sh2.filter(ImageFilter.GaussianBlur(22)), (CX2 - 60, CY2 - 50))
c2r = card2.rotate(ROT2, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(c2r, (CX2 - (c2r.width - CW2) // 2, CY2 - (c2r.height - CH2) // 2))
e2 = Image.new("RGBA", (CW2, CH2), (0, 0, 0, 0))
ImageDraw.Draw(e2).rounded_rectangle([2, 2, CW2 - 3, CH2 - 3], radius=34, outline=(255, 255, 255, 190), width=5)
e2r = e2.rotate(ROT2, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(e2r, (CX2 - (e2r.width - CW2) // 2, CY2 - (e2r.height - CH2) // 2))


# ---------- 右側主相片卡：Kotoha 翻唱封面（1280×720，16:9）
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
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(90, 220, 170, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 140, 190, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (6, 14, 60, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(6, 14, 60, 165))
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


SC2 = PW2 / OW2


def map_face2(fx, fy):
    lx = B2 + (fx - 540) * SC2 - CW2 / 2
    ly = B2 + fy * SC2 - CH2 / 2
    a = math.radians(-ROT2)
    rx = lx * math.cos(a) - ly * math.sin(a)
    ry = lx * math.sin(a) + ly * math.cos(a)
    return [round(CX2 + CW2 / 2 + rx), round(CY2 + CH2 / 2 + ry)]


FACES = [map_face(920, 240), map_face2(880, 165)]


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
text_layer((84, 42), "SNOW MIKU 2014 テーマソング", font(F_JP6, 42), (255, 255, 255, 250),
           shadow=(3, 4, (8, 20, 70, 230)))
text_layer((86, 94), "雪ミク Magical Snow Ver. ／ Covered by Kotoha", font(F_JP6, 38), (200, 245, 255, 250),
           shadow=(3, 4, (8, 20, 70, 225)))

# 大標題（兩行）：好き！雪！／本気マジック（白色粗描邊＋粉紅→極光青漸層）
text_grad((62, 174), "好き！雪！", font(F_JP9, 138), (255, 150, 205), (110, 215, 255),
          stroke=22, shadow=(9, 11, (6, 16, 66, 240)))
text_grad((62, 320), "本気マジック", font(F_JP9, 138), (150, 250, 225), (80, 180, 255),
          stroke=22, shadow=(9, 11, (6, 16, 66, 240)))

# 歌手
text_grad((80, 484), "Kotoha", font(F_DIN, 158), (255, 246, 200), (255, 150, 190),
          stroke=16, shadow=(7, 8, (6, 16, 66, 240)))
text_layer((88, 648), "original: Mitchie M", font(F_JP7, 46), (255, 255, 255, 250),
           shadow=(3, 4, (8, 20, 70, 220)))

# tagline（歌詞）
text_layer((90, 724), "Ah Whipしたケーキのような街は", font(F_JP7, 50), (255, 255, 255, 250),
           shadow=(4, 5, (8, 20, 70, 225)))
text_layer((92, 792), "好き！雪！本気 Magic", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (8, 20, 70, 220)))
text_layer((92, 856), "子供でいられたら Dream Land", font(F_JP6, 46), (255, 255, 255, 245),
           shadow=(3, 4, (8, 20, 70, 220)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

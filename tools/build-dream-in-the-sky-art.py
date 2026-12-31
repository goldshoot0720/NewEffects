#!/usr/bin/env python3
"""Dream in the sky／中山愛梨沙：合成 1920×1080 主視覺 group.png。

素材：官方專輯封面（assets/ref/dream-in-the-sky/cover.jpg，1600×1600，AQUAPLUS VOCAL COLLECTION VOL.5，
F.I.X RECORDS KICA-1440：Tears to Tiara、ToHeart2、こみっくパーティー、うたわれるもの的角色）放進右側方形相片卡；
左側以「Brand-new day!」的黎明天空為底：深夜靛藍→薰衣草紫→珊瑚橘→金黃的日出漸層、初昇的朝陽、
雨後的七色彩虹弧、柔雲與殘星，配上大標題「Dream in the sky」、歌手「中山愛梨沙」、
「PSP『こみっくパーティーPortable』オープニングテーマ」與作詞作曲標示。
輸出 assets/ref/dream-in-the-sky/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "dream-in-the-sky")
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


random.seed(410)
# 黎明天空：深夜靛藍 → 薰衣草紫 → 珊瑚橘 → 金黃（朝日が昇るように）
bg = vgrad((W, H), [(0.0, (24, 32, 92)), (0.42, (96, 112, 208)), (0.74, (255, 150, 112)), (1.0, (255, 214, 112))])

# 朝陽與天空光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(360, 1180, 760, (255, 236, 170, 190)), (1500, 1040, 520, (255, 170, 120, 110)),
                         (960, 520, 620, (255, 190, 160, 70)), (1800, 120, 380, (150, 130, 255, 80)),
                         (200, 120, 420, (120, 110, 230, 90))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(150)))

# 雨後的彩虹弧（七色，半透明）
rainbow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(rainbow)
CX, CY = 960, 1620
bands = [(255, 80, 80), (255, 150, 70), (255, 225, 90), (110, 225, 130), (90, 180, 255), (90, 110, 230), (170, 100, 220)]
for i, col in enumerate(bands):
    r = 1330 - i * 20
    rd.arc([CX - r, CY - r, CX + r, CY + r], start=196, end=344, fill=col + (78,), width=20)
bg.alpha_composite(rainbow.filter(ImageFilter.GaussianBlur(7)))

# 柔雲（地平線與中天）
clouds = Image.new("RGBA", (W, H), (0, 0, 0, 0))
cd = ImageDraw.Draw(clouds)
for (x0, y0, n, scale, a) in [(120, 900, 7, 1.0, 120), (700, 980, 6, 1.2, 130), (1500, 940, 6, 1.1, 120),
                              (300, 560, 5, 0.7, 70), (1250, 420, 5, 0.8, 60), (1700, 640, 4, 0.6, 65)]:
    for k in range(n):
        w = int(random.uniform(150, 260) * scale)
        h = int(w * random.uniform(0.32, 0.45))
        x = x0 + k * int(95 * scale) + random.randint(-30, 30)
        y = y0 + random.randint(-25, 25)
        cd.ellipse([x - w // 2, y - h // 2, x + w // 2, y + h // 2], fill=(255, 248, 240, a))
bg.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(28)))

# 殘星（夜色未褪的上方）
stars = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(stars)
for _ in range(90):
    x = random.randint(0, W)
    y = int(random.expovariate(1 / 260))
    if y > 520:
        continue
    r = random.choice([1, 1, 1, 2, 2, 3])
    sd.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, random.randint(90, 200)))
bg.alpha_composite(stars)


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, s, ang, col) in [(640, 70, 30, 12, (255, 255, 255, 240)), (1880, 60, 24, -10, (255, 250, 190, 245)),
                            (60, 150, 22, 8, (255, 255, 255, 235)), (560, 300, 18, -14, (255, 250, 190, 235)),
                            (1892, 1012, 26, 10, (255, 255, 255, 230)), (930, 560, 16, 6, (255, 255, 255, 225)),
                            (44, 462, 18, -8, (255, 250, 190, 240)), (558, 860, 18, 14, (255, 255, 255, 230)),
                            (820, 1010, 22, -12, (255, 255, 255, 235)), (1200, 80, 20, 16, (255, 230, 160, 240))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))

# ---------- 右側方形相片卡：cover.jpg（1600×1600）
photo = Image.open(SRC).convert("RGB")
OW, OH = photo.size
PW = 740
PH = round(PW * photo.height / photo.width)
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 16
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
ImageDraw.Draw(card).rounded_rectangle([0, 0, CW - 1, CH - 1], radius=40, fill=(255, 255, 255, 255))
mask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=28, fill=255)
card.paste(photo, (BORDER, BORDER), mask)

CX, CY = 1040, 150
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 96, 120, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(96, 180, 255, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (20, 8, 50, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(20, 12, 60, 170))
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


# 高瀬瑞希（封面左下，金髮紅蝴蝶結水手服）的臉：cover.jpg 1600×1600 的 (299, 853)
FACES = [map_face(299, 853)]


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
text_layer((84, 44), "PSP「こみっくパーティーPortable」オープニングテーマ", font(F_JP6, 40), (255, 255, 255, 250),
           shadow=(3, 4, (28, 20, 70, 220)))
text_layer((86, 98), "AQUAPLUS VOCAL COLLECTION VOL.5 ／ F.I.X RECORDS KICA-1440", font(F_JP6, 32),
           (255, 255, 255, 245), shadow=(3, 4, (28, 20, 70, 215)))

# 大標題：Dream in the sky（DIN Condensed Bold，白色粗描邊＋金黃→珊瑚漸層）
tf, tsize = fit_font(F_DIN, "Dream in the sky", 176, 920)
text_grad((60, 166), "Dream in the sky", tf, (255, 236, 120), (255, 112, 120),
          stroke=20, shadow=(9, 11, (26, 16, 70, 235)))

# 歌手
text_grad((84, 368), "中山愛梨沙", font(F_JP9, 92), (120, 232, 255), (255, 140, 170),
          stroke=14, shadow=(6, 7, (26, 16, 70, 230)))
text_layer((88, 494), "作詞：華音 ／ 作曲：松岡純也", font(F_JP7, 44), (255, 255, 255, 250),
           shadow=(3, 4, (28, 20, 70, 215)))
text_layer((88, 560), "AQUAPLUS VOCAL COLLECTION VOL.5 収録曲", font(F_JP6, 30), (255, 244, 200, 240),
           shadow=(3, 4, (28, 20, 70, 210)))

# tagline（歌詞）
text_grad((90, 700), "Brand-new day!", font(F_JP9, 72), (255, 250, 160), (255, 150, 110),
          stroke=12, shadow=(5, 6, (26, 16, 70, 225)))
text_layer((92, 812), "見上げれば未来へと続く空", font(F_JP7, 46), (255, 255, 255, 250),
           shadow=(4, 5, (28, 20, 70, 220)))
text_layer((92, 876), "雨上がりのRainbow　ずっとココロに描いていよう", font(F_JP6, 36), (255, 255, 255, 245),
           shadow=(3, 4, (28, 20, 70, 215)))
text_layer((92, 930), "朝日が昇るように　きっと何度だって立ち上がろう", font(F_JP6, 36), (255, 255, 255, 245),
           shadow=(3, 4, (28, 20, 70, 215)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES, "title size", tsize)

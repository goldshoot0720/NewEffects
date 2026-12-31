#!/usr/bin/env python3
"""君のままで／元田恵美（TVアニメ「こみっくパーティー」OP）：合成 1920×1080 主視覺 group.png。

素材：使用者提供的卡拉 OK 影片截圖與標題橫幅。mv1.jpg 720×720（卡拉 OK 影片畫面去掉左右黑邊，含字幕）；
cover.jpg 720×540（同畫面去掉底部字幕列）；mv2.jpg 1279×720（「こみっくパーティー COMIC PARTY」標題與漫畫分格橫幅）；
mv3.jpg 520×720（橫幅左側的漫畫分格：牧村南、塚本千紗、大庭詠美、長谷部彩、芳賀玲子、猪名川由宇）。
cover.jpg 放進右側主相片卡，mv3 放進右下小卡，標誌裁成圓角貼紙；左側以同人誌紙張（奶油白、網點、分格框、速度線）為底，
配色取自標誌（湖水藍、粉紅、澄黃），配上標題「君のままで」、歌手「元田恵美」與作詞作曲編曲標示。
輸出 assets/ref/kimi-no-mama-de/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "kimi-no-mama-de")
SRC = os.path.join(REF, "cover.jpg")
SUB = os.path.join(REF, "mv3.jpg")
LOGO = os.path.join(REF, "mv2.jpg")
OUT = os.path.join(REF, "group.png")
W, H = 1920, 1080
TEAL = (42, 167, 201)
PINK = (247, 143, 184)
YELLOW = (246, 185, 64)
BLUE = (63, 143, 212)
DEEP = (28, 79, 134)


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


random.seed(2001)
# 同人誌紙張：奶油白 → 淡湖水藍
bg = Image.new("RGBA", (W, H))
px = bg.load()
top, bottom = (255, 253, 248), (226, 244, 250)
for y in range(H):
    k = y / (H - 1)
    row = tuple(int(top[j] + (bottom[j] - top[j]) * k) for j in range(3))
    for x in range(W):
        px[x, y] = row + (255,)

# 網點（三色，斜向排列的圓點）
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
palette = [(120, 200, 228, 70), (247, 170, 205, 70), (250, 214, 130, 70)]
step = 26
for gy in range(-step, H + step, step):
    for gx in range(-step, W + step, step):
        r = 5 if (gx // step + gy // step) % 2 == 0 else 3
        col = palette[(gx // step * 7 + gy // step * 3) % 3]
        dd.ellipse([gx - r, gy - r, gx + r, gy + r], fill=col)
# 網點只在畫面上方與左下角淡出，中間留白給文字
mask = Image.new("L", (W, H), 0)
md = ImageDraw.Draw(mask)
md.rectangle([0, 0, W, 150], fill=255)
md.polygon([(0, 1080), (0, 700), (420, 1080)], fill=255)
md.polygon([(1920, 0), (1500, 0), (1920, 260)], fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(60))
dots.putalpha(Image.composite(dots.getchannel("A"), Image.new("L", (W, H), 0), mask))
bg.alpha_composite(dots)

# 速度線：從右上往左下放射的細線
lines = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(lines)
cx, cy = 2150, -250
for i in range(90):
    a = math.radians(100 + i * 0.75)
    r0, r1 = 420 + random.random() * 200, 1500 + random.random() * 500
    ld.line([(cx + r0 * math.cos(a), cy + r0 * math.sin(a)), (cx + r1 * math.cos(a), cy + r1 * math.sin(a))],
            fill=TEAL + (40,), width=2 if i % 3 else 4)
bg.alpha_composite(lines.filter(ImageFilter.GaussianBlur(0.6)))

# 漫畫分格框（左下與右上的空角）
frames = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(frames)
fd.rectangle([60, 830, 1040, 1036], outline=TEAL + (170,), width=5)
fd.rectangle([76, 846, 1024, 1020], outline=PINK + (170,), width=3)
fd.rectangle([1480, 40, 1860, 110], outline=PINK + (170,), width=5)
bg.alpha_composite(frames)


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, s, ang, col) in [(700, 60, 30, 12, YELLOW + (240,)), (1880, 120, 24, -10, PINK + (245,)),
                            (880, 1010, 22, 8, TEAL + (235,)), (60, 60, 20, -14, PINK + (235,)),
                            (1200, 1040, 18, 10, YELLOW + (235,)), (1860, 700, 20, 16, TEAL + (230,))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))


def photo_card(path, width, border, radius, rot, center, back_colors):
    """把截圖放進白色圓角相片卡（含陰影與兩張色紙），傳回卡片尺寸與放上的左上角。"""
    photo = Image.open(path).convert("RGB")
    pw = width
    ph = round(pw * photo.height / photo.width)
    photo = photo.resize((pw, ph), Image.LANCZOS).convert("RGBA")
    cw, ch = pw + border * 2, ph + border * 2
    card = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    ImageDraw.Draw(card).rounded_rectangle([0, 0, cw - 1, ch - 1], radius=radius, fill=(255, 255, 255, 255))
    m = Image.new("L", (pw, ph), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, pw - 1, ph - 1], radius=radius - 10, fill=255)
    card.paste(photo, (border, border), m)
    cx0, cy0 = center
    # 色紙
    for (ang, col, dx, dy) in back_colors:
        back = Image.new("RGBA", (cw + 60, ch + 60), (0, 0, 0, 0))
        ImageDraw.Draw(back).rounded_rectangle([30, 30, 30 + cw - 1, 30 + ch - 1], radius=radius, fill=col + (235,))
        back = back.rotate(ang, resample=Image.BICUBIC, expand=False)
        bg.alpha_composite(back, (cx0 - cw // 2 + dx, cy0 - ch // 2 + dy))
    # 陰影
    pad = 120
    shadow = Image.new("RGBA", (cw + pad * 2, ch + pad * 2), (20, 40, 60, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([pad, pad, pad + cw - 1, pad + ch - 1], radius=radius, fill=(20, 40, 60, 150))
    bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(28)), (cx0 - cw // 2 - pad, cy0 - ch // 2 - pad + 16))
    rot_img = card.rotate(rot, resample=Image.BICUBIC, expand=True)
    ox, oy = cx0 - rot_img.width // 2, cy0 - rot_img.height // 2
    bg.alpha_composite(rot_img, (ox, oy))
    edge = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    ImageDraw.Draw(edge).rounded_rectangle([2, 2, cw - 3, ch - 3], radius=radius, outline=(255, 255, 255, 200), width=6)
    edge = edge.rotate(rot, resample=Image.BICUBIC, expand=True)
    bg.alpha_composite(edge, (ox, oy))
    return pw, ph, border, cw, ch, rot, cx0, cy0, (pw / Image.open(path).width, ph / Image.open(path).height)


# ---------- 右側主相片卡：cover.jpg（720×540，全體群像）
PW, PH, BORDER, CW, CH, ROT, CX, CY, (SCX, SCY) = photo_card(
    SRC, 800, 16, 40, -2.0, (1340, 356), [(5, PINK, 18, -20), (-5, TEAL, -26, 24)])
# 座標映射：cover.jpg 像素 → 畫面
CARD_X, CARD_Y = CX - CW // 2, CY - CH // 2


def map_face(fx, fy):
    lx = BORDER + fx * SCX - CW / 2
    ly = BORDER + fy * SCY - CH / 2
    a = math.radians(-ROT)
    rx = lx * math.cos(a) - ly * math.sin(a)
    ry = lx * math.sin(a) + ly * math.cos(a)
    return [round(CX + rx), round(CY + ry)]


# 群像裡每張臉（cover.jpg 座標）：高瀬瑞希、御影すばる、長谷部彩、大庭詠美、芳賀玲子、塚本千紗、九品仏大志、奧 Bob 髮少女
FACES = [map_face(380, 380), map_face(598, 235), map_face(417, 185), map_face(77, 232),
         map_face(98, 372), map_face(310, 88), map_face(125, 100), map_face(545, 140)]

# ---------- 右下小卡：mv3（520×720，漫畫分格）
photo_card(SUB, 380, 12, 30, 6.0, (1630, 800), [(-4, YELLOW, 14, 16)])

# ---------- 標誌貼紙：mv2 的「こみっくパーティー COMIC PARTY」
logo = Image.open(LOGO).convert("RGB").crop((600, 205, 1160, 515)).resize((460, 254), Image.LANCZOS).convert("RGBA")
lw, lh = logo.size
sticker = Image.new("RGBA", (lw + 24, lh + 24), (0, 0, 0, 0))
ImageDraw.Draw(sticker).rounded_rectangle([0, 0, lw + 23, lh + 23], radius=36, fill=(255, 255, 255, 255),
                                           outline=TEAL + (255,), width=6)
lm = Image.new("L", (lw, lh), 0)
ImageDraw.Draw(lm).rounded_rectangle([0, 0, lw - 1, lh - 1], radius=26, fill=255)
sticker.paste(logo, (12, 12), lm)
sticker = sticker.rotate(-4, resample=Image.BICUBIC, expand=True)
sshadow = Image.new("RGBA", (sticker.width + 80, sticker.height + 80), (20, 40, 60, 0))
ImageDraw.Draw(sshadow).rounded_rectangle([40, 40, 40 + sticker.width - 1, 40 + sticker.height - 1], radius=40, fill=(20, 40, 60, 120))
bg.alpha_composite(sshadow.filter(ImageFilter.GaussianBlur(18)), (84 - 40, 516 - 40 + 10))
bg.alpha_composite(sticker, (84, 516))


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
text_layer((84, 44), "TVアニメ「こみっくパーティー」オープニングテーマ", font(F_JP6, 40), DEEP + (250,),
           shadow=(3, 4, (255, 255, 255, 220)))
text_layer((86, 98), "作詞：須谷尚子 ／ 作曲：中上和英 ／ 編曲：豆田将", font(F_JP6, 32), (70, 110, 140, 245),
           shadow=(3, 4, (255, 255, 255, 215)))

# 大標題：君のままで（白色粗描邊＋湖水藍→藍漸層，粉紅陰影）
tf, tsize = fit_font(F_JP9, "君のままで", 150, 820)
text_grad((56, 150), "君のままで", tf, (86, 206, 236), (63, 143, 212),
          stroke=20, shadow=(10, 12, PINK + (235,)))

# 歌手
text_grad((84, 340), "元田恵美", font(F_JP9, 92), (247, 143, 184), (246, 185, 64),
          stroke=14, shadow=(6, 7, TEAL + (230,)))
text_layer((88, 468), 'TV anime "Comic Party" Opening Theme', font(F_JP6, 28), (90, 120, 150, 240),
           shadow=(3, 4, (255, 255, 255, 215)))

# tagline（歌詞）
text_layer((92, 852), "君のままで変わらないで　誰よりも大切な", font(F_JP7, 44), DEEP + (250,),
           shadow=(4, 5, (255, 255, 255, 230)))
text_layer((94, 912), "大きな夢輝かせた　ただひとりの友達", font(F_JP6, 42), (40, 100, 140, 245),
           shadow=(3, 4, (255, 255, 255, 225)))
text_layer((94, 968), "そのまま受けいれてゆこう", font(F_JP6, 42), (200, 70, 120, 245), shadow=(3, 4, (255, 255, 255, 225)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd2 = ImageDraw.Draw(fr)
fd2.rectangle([20, 20, W - 20, H - 20], outline=TEAL + (150,), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES, "title size", tsize)

#!/usr/bin/env python3
"""恋わずらい／美崎しのぶ（PCゲーム『こみっくパーティー』ED）：合成 1920×1080 主視覺 group.png。

素材：使用者提供的「こみっくパーティー COMIC PARTY」標題橫幅（banner.png／cover.jpg，1279×720）
與官方角色立繪（official/*.jpg，白底）。cover.jpg 放進右側主相片卡；左下立著高瀬瑞希、御影すばる、大庭詠美。
左側以春日奶油白→腮紅粉→蒲公英金為底（網點、蒲公英絨毛、柔光），配上標題「恋わずらい」、歌手「美崎しのぶ」
與作詞作曲標示。輸出 assets/ref/koiwazurai/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "koiwazurai")
SRC = os.path.join(REF, "cover.jpg")
OUT = os.path.join(REF, "group.png")
W, H = 1920, 1080
ROSE = (196, 48, 96)
PINK = (240, 120, 160)
TEAL = (42, 167, 201)
GOLD = (244, 186, 72)
DEEP = (120, 36, 64)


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


def flood_key(im, tol=28):
    """從四角灌掉近白色背景，保留角色身上的白衣服。"""
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    stack = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    while stack:
        x, y = stack.pop()
        i = y * w + x
        if seen[i]:
            continue
        r, g, b, a = px[x, y]
        if a < 16 or r < 255 - tol or g < 255 - tol or b < 255 - tol:
            continue
        seen[i] = 1
        px[x, y] = (r, g, b, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                stack.append((nx, ny))
    return im


def trim(im, pad=8):
    bbox = im.getchannel("A").point(lambda p: 255 if p > 16 else 0).getbbox()
    if not bbox:
        return im
    x0, y0, x1, y1 = bbox
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(im.width, x1 + pad), min(im.height, y1 + pad)
    return im.crop((x0, y0, x1, y1))


random.seed(1999)
bg = vgrad((W, H), [(0.0, (255, 248, 252)), (0.42, (255, 214, 228)),
                    (0.72, (255, 236, 214)), (1.0, (255, 214, 196))])

glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1500, 280, 620, (255, 255, 255, 140)), (280, 860, 480, (255, 186, 214, 90)),
                         (980, 40, 360, (255, 230, 160, 80)), (1700, 980, 400, (255, 176, 196, 70))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))

dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
palette = [(240, 120, 160, 55), (244, 186, 72, 50), (42, 167, 201, 40)]
step = 28
for gy in range(-step, H + step, step):
    for gx in range(-step, W + step, step):
        rad = 5 if (gx // step + gy // step) % 2 == 0 else 3
        dd.ellipse([gx - rad, gy - rad, gx + rad, gy + rad], fill=palette[(gx // step + gy // step) % 3])
mask = Image.new("L", (W, H), 0)
md = ImageDraw.Draw(mask)
md.rectangle([0, 0, W, 180], fill=220)
md.polygon([(0, 1080), (0, 760), (520, 1080)], fill=180)
md.polygon([(1920, 0), (1500, 0), (1920, 280)], fill=160)
mask = mask.filter(ImageFilter.GaussianBlur(50))
dots.putalpha(Image.composite(dots.getchannel("A"), Image.new("L", (W, H), 0), mask))
bg.alpha_composite(dots)

# 蒲公英絨毛
fluff = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fluff)
for i in range(46):
    x = random.randrange(40, W - 40)
    y = random.randrange(40, H - 40)
    s = random.choice((10, 14, 18))
    fd.ellipse([x - s, y - s // 2, x + s, y + s // 2], fill=(255, 255, 255, 150))
    fd.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(255, 248, 220, 200))
bg.alpha_composite(fluff.filter(ImageFilter.GaussianBlur(0.4)))


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.22, c - size * 0.22), (size * 2, c), (c + size * 0.22, c + size * 0.22),
           (c, size * 2), (c - size * 0.22, c + size * 0.22), (0, c), (c - size * 0.22, c - size * 0.22)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, s, ang, col) in [(640, 70, 26, 12, (255, 255, 255, 230)), (980, 150, 18, -8, (255, 230, 150, 230)),
                            (70, 620, 20, 10, (255, 255, 255, 220)), (860, 980, 22, -12, (255, 210, 160, 220)),
                            (40, 120, 16, 8, (255, 180, 200, 210))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))

# ---------- 右側主相片卡
photo = Image.open(SRC).convert("RGB")
OW, OH = photo.size
PW = 860
PH = round(PW * photo.height / photo.width)
photo = photo.resize((PW, PH), Image.LANCZOS).convert("RGBA")
BORDER = 16
CW, CH = PW + BORDER * 2, PH + BORDER * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
ImageDraw.Draw(card).rounded_rectangle([0, 0, CW - 1, CH - 1], radius=36, fill=(255, 255, 255, 255))
pmask = Image.new("L", (PW, PH), 0)
ImageDraw.Draw(pmask).rounded_rectangle([0, 0, PW - 1, PH - 1], radius=26, fill=255)
card.paste(photo, (BORDER, BORDER), pmask)

CX, CY = 1008, 78
ROT = -2.6
shadow = Image.new("RGBA", (CW + 160, CH + 160), (120, 40, 70, 0))
ImageDraw.Draw(shadow).rounded_rectangle([80, 80, 80 + CW - 1, 80 + CH - 1], radius=36, fill=(160, 60, 90, 110))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(22)), (CX - 70, CY - 50))
back = Image.new("RGBA", (CW + 70, CH + 70), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([35, 35, 35 + CW - 1, 35 + CH - 1], radius=36, fill=TEAL + (210,))
back = back.rotate(4.5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 16, CY - 8))
card_rot = card.rotate(ROT, resample=Image.BICUBIC, expand=True)
bg.alpha_composite(card_rot, (CX - (card_rot.width - CW) // 2, CY - (card_rot.height - CH) // 2))

SC = PW / OW


def map_face(fx, fy):
    lx = BORDER + fx * SC - CW / 2
    ly = BORDER + fy * (PH / OH) - CH / 2
    a = math.radians(-ROT)
    rx = lx * math.cos(a) - ly * math.sin(a)
    ry = lx * math.sin(a) + ly * math.cos(a)
    return [round(CX + CW / 2 + rx), round(CY + CH / 2 + ry)]


# 橫幅左側分格裡的臉（1279×720 上的大約位置）
FACES = [map_face(150, 110), map_face(400, 130), map_face(160, 430), map_face(430, 500)]

# ---------- 左下立繪：高瀬瑞希、御影すばる、大庭詠美
standees = [("mizuki.jpg", 210, 500), ("subaru.jpg", 470, 440), ("eimi.jpg", 720, 460)]
for name, x0, hh in standees:
    im = trim(flood_key(Image.open(os.path.join(REF, "official", name))))
    im = im.resize((max(1, round(im.width * hh / im.height)), hh), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2))
    foot = 1048
    bg.alpha_composite(im, (x0 - im.width // 2, foot - im.height))
    # 頭在裁切後角色上緣約 16%
    FACES.append([x0, foot - im.height + round(im.height * 0.16)])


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


def text_grad(xy, text, fnt, top, bottom, stroke=18, stroke_fill=(255, 255, 255, 255), shadow=None):
    tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    if shadow:
        dx, dy, scol = shadow
        td.text((xy[0] + dx, xy[1] + dy), text, font=fnt, fill=scol, stroke_width=stroke, stroke_fill=scol)
    td.text(xy, text, font=fnt, fill=stroke_fill, stroke_width=stroke, stroke_fill=stroke_fill)
    bg.alpha_composite(tmp)
    box = td.textbbox(xy, text, font=fnt)
    x0, y0, x1, y1 = box
    gmask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(gmask).text(xy, text, font=fnt, fill=255)
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gp = grad.load()
    for y in range(max(0, y0), min(H, y1 + 1)):
        k = (y - y0) / max(1, y1 - y0)
        col = tuple(int(top[j] + (bottom[j] - top[j]) * k) for j in range(3)) + (255,)
        for x in range(max(0, x0), min(W, x1 + 1)):
            gp[x, y] = col
    bg.paste(grad, (0, 0), gmask)


text_layer((72, 40), "PCゲーム「こみっくパーティー」エンディングテーマ", font(F_JP6, 34), DEEP + (245,),
           shadow=(2, 3, (255, 255, 255, 180)))
text_layer((74, 88), "作詞：須谷尚子　／　作曲・編曲：松岡純也", font(F_JP6, 28), (90, 48, 64, 235),
           shadow=(2, 2, (255, 255, 255, 160)))
text_grad((64, 150), "恋わずらい", font(F_JP9, 132), (255, 120, 160), (196, 40, 90),
          stroke=16, stroke_fill=(255, 255, 255, 255), shadow=(6, 8, (180, 80, 110, 90)))
text_grad((78, 340), "美崎しのぶ", font(F_JP9, 72), (42, 167, 201), (240, 120, 160),
          stroke=12, stroke_fill=(255, 255, 255, 255), shadow=(4, 5, (180, 80, 110, 70)))
text_layer((80, 450), "AQUAPLUS VOCAL COLLECTION VOL.1 収録", font(F_JP6, 28), (90, 48, 64, 230),
           shadow=(2, 2, (255, 255, 255, 150)))
text_layer((80, 530), "そよ風がつれてきた", font(F_JP7, 40), ROSE + (245,),
           shadow=(2, 3, (255, 255, 255, 180)))
text_layer((82, 586), "たんぽぽの綿毛が　ほら　とんでく", font(F_JP7, 36), (120, 72, 48, 240),
           shadow=(2, 3, (255, 255, 255, 170)))

fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(fr).rounded_rectangle([18, 18, W - 19, H - 19], radius=8, outline=(255, 255, 255, 180), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, "faces", FACES)

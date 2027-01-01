#!/usr/bin/env python3
"""Shuffle／奥井雅美 covered by 羽竜メイ：1920×1080 主視覺。
右側主卡是這次翻唱的縮圖（去掉播放器進度條與時長徽章），右下小卡是另一張 Shuffle 插圖。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = "/Volumes/adata/NewEffects/repo"
REF = os.path.join(ROOT, "assets", "ref", "shuffle")
os.makedirs(REF, exist_ok=True)
SRC_DIR = REF
W, H = 1920, 1080


def find_font(pattern, fallback):
    hits = sorted(glob.glob(pattern))
    return hits[0] if hits else fallback


F_JP9 = find_font("/System/Library/Fonts/*W9.ttc", "/System/Library/Fonts/Hiragino Sans GB.ttc")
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


def crop_thumb(name, bottom):
    im = Image.open(os.path.join(SRC_DIR, name)).convert("RGB")
    return im.crop((0, 0, im.width, bottom))


random.seed(2001)
bg = vgrad((W, H), [(0.0, (18, 6, 16)), (0.45, (92, 18, 28)), (0.72, (176, 48, 16)), (1.0, (48, 10, 18))])
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for cx, cy, r, col in [(1480, 280, 640, (255, 140, 40, 90)), (260, 860, 480, (255, 60, 90, 70)),
                       (900, 80, 360, (255, 210, 90, 50))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(80)))

# 卡牌斜格
grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gdr = ImageDraw.Draw(grid)
for i in range(-8, 28):
    x = i * 90
    gdr.line([(x, 0), (x + 420, H)], fill=(255, 186, 70, 28), width=2)
bg.alpha_composite(grid)

spark = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(spark)
for i in range(70):
    x, y = random.randrange(W), random.randrange(H)
    s = random.choice((2, 3, 5))
    sd.ellipse([x, y, x + s, y + s], fill=(255, 220, 140, random.randint(80, 180)))
bg.alpha_composite(spark)


def place_card(photo, pw, cx, cy, rot, back):
    ph = round(pw * photo.height / photo.width)
    photo = photo.resize((pw, ph), Image.LANCZOS).convert("RGBA")
    border = 14
    cw, ch = pw + border * 2, ph + border * 2
    card = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    ImageDraw.Draw(card).rounded_rectangle([0, 0, cw - 1, ch - 1], radius=28, fill=(255, 248, 240, 255))
    mask = Image.new("L", (pw, ph), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, pw - 1, ph - 1], radius=18, fill=255)
    card.paste(photo, (border, border), mask)
    shadow = Image.new("RGBA", (cw + 140, ch + 140), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([70, 70, 70 + cw - 1, 70 + ch - 1], radius=28, fill=(20, 4, 8, 160))
    bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)), (cx - 60, cy - 40))
    plate = Image.new("RGBA", (cw + 60, ch + 60), (0, 0, 0, 0))
    ImageDraw.Draw(plate).rounded_rectangle([30, 30, 30 + cw - 1, 30 + ch - 1], radius=28, fill=back)
    plate = plate.rotate(rot * -0.6, resample=Image.BICUBIC, expand=False)
    bg.alpha_composite(plate, (cx + 10, cy - 6))
    rot_im = card.rotate(rot, resample=Image.BICUBIC, expand=True)
    bg.alpha_composite(rot_im, (cx - (rot_im.width - cw) // 2, cy - (rot_im.height - ch) // 2))
    return cw, ch, pw, ph, photo.width and photo


main = Image.open(os.path.join(REF, "cover.jpg"))
sub = Image.open(os.path.join(REF, "mv2.jpg"))
place_card(main, 780, 1040, 70, -2.4, (255, 120, 40, 220))
place_card(sub, 460, 1380, 640, 5.5, (80, 170, 255, 210))


def text_layer(xy, text, fnt, fill, shadow=None):
    tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    if shadow:
        dx, dy, scol = shadow
        td.text((xy[0] + dx, xy[1] + dy), text, font=fnt, fill=scol)
    td.text(xy, text, font=fnt, fill=fill)
    bg.alpha_composite(tmp)


def text_grad(xy, text, fnt, top, bottom, stroke=16, stroke_fill=(40, 8, 16, 255)):
    tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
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


text_layer((72, 48), "TVアニメ「遊☆戯☆王デュエルモンスターズ」", font(F_JP6, 34), (255, 236, 210, 245),
           shadow=(3, 4, (40, 8, 12, 220)))
text_layer((74, 96), "オープニングテーマ  ／  作詞：奥井雅美  ／  作曲・編曲：矢吹俊郎", font(F_JP6, 26),
           (255, 214, 150, 240), shadow=(2, 3, (40, 8, 12, 200)))
text_grad((64, 168), "SHUFFLE", font(F_LATIN, 132), (255, 244, 180), (255, 90, 40),
          stroke=18, stroke_fill=(60, 10, 20, 255))
text_grad((72, 340), "羽竜メイ", font(F_JP9, 78), (255, 255, 255), (255, 150, 190),
          stroke=12, stroke_fill=(90, 16, 36, 255))
text_layer((76, 450), "covered by 羽竜メイ  ／  原唱：奥井雅美", font(F_JP6, 30), (255, 236, 220, 245),
           shadow=(2, 3, (40, 8, 12, 200)))
text_layer((76, 560), "目を閉じて 心で切る", font(F_JP6, 42), (255, 248, 230, 250),
           shadow=(3, 4, (40, 8, 12, 210)))
text_layer((78, 620), "just like cards", font(F_LATIN, 40), (255, 210, 120, 245),
           shadow=(3, 4, (40, 8, 12, 210)))

fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(fr).rounded_rectangle([16, 16, W - 17, H - 17], radius=10, outline=(255, 220, 150, 160), width=4)
bg.alpha_composite(fr)
out = os.path.join(REF, "group.png")
bg.convert("RGB").save(out, quality=92, subsampling=1)
print("saved", out)

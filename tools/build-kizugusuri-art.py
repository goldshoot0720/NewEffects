#!/usr/bin/env python3
"""絆創膏／金子みゆ（TVアニメ『ブサメンガチファイター』ED）：合成 1920×1080 主視覺 group.png。

以官方影片截圖（assets/ref/kizugusuri/ref.jpg，1279×720）中女主角的特寫作為相片卡，
左側以梅紫→玫瑰→蜜桃漸層、斜貼的絆創膏圖案與大字標題排版。
輸出：assets/ref/kizugusuri/group.png（PV 的 ARTS.kizugusuri 主視覺）。
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "kizugusuri")
SRC = os.path.join(REF, "ref.jpg")
OUT = os.path.join(REF, "group.png")
W, H = 1920, 1080

F_JP = "/System/Library/Fonts/ヒラギノ角ゴシック W9.ttc"
F_JP6 = "/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc"
F_DIN = "/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf"


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.truetype(F_JP, size)


def vgrad(size, stops):
    w, h = size
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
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


random.seed(11)
bg = vgrad((W, H), [(0.0, (38, 14, 52)), (0.45, (124, 40, 92)), (0.78, (226, 96, 128)), (1.0, (255, 190, 150))])

# 柔光圓
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for _ in range(14):
    x, y, r = random.randint(0, W), random.randint(0, H), random.randint(120, 420)
    gd.ellipse([x - r, y - r, x + r, y + r], fill=(255, 220, 230, 16))
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(40)))

# 網點
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
for gy in range(0, H, 30):
    for gx in range(0, W, 30):
        if (gx // 30 + gy // 30) % 2 == 0 and gy < 620:
            dd.ellipse([gx - 3, gy - 3, gx + 3, gy + 3], fill=(255, 255, 255, 22))
bg.alpha_composite(dots)


def plaster(w, h, angle, color=(255, 232, 214, 235), pad=(255, 196, 170, 240)):
    layer = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle([20, 20, 20 + w, 20 + h], radius=h // 2, fill=color)
    pw, ph = int(w * 0.34), h
    d.rounded_rectangle([20 + (w - pw) // 2, 20, 20 + (w + pw) // 2, 20 + h], radius=8, fill=pad)
    for i in range(4):
        for j in range(3):
            cx = 20 + (w - pw) // 2 + pw * (i + 1) // 5
            cy = 20 + h * (j + 1) // 4
            d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=(255, 255, 255, 150))
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, w, h, a) in [(760, 30, 300, 96, -24), (520, 900, 360, 110, 18), (1500, 40, 320, 100, 24),
                        (40, 880, 260, 84, 58), (1640, 900, 300, 92, -40)]:
    p = plaster(w, h, a)
    bg.alpha_composite(p, (x, y))

# 相片卡
photo = Image.open(SRC).convert("RGB").crop((250, 0, 1279, 470))  # 1029x470
CW, CH = 980, 448
photo = photo.resize((CW, CH), Image.LANCZOS).convert("RGBA")
card = Image.new("RGBA", (CW + 24, CH + 24), (0, 0, 0, 0))
cd = ImageDraw.Draw(card)
cd.rounded_rectangle([0, 0, CW + 23, CH + 23], radius=34, fill=(255, 255, 255, 255))
mask = Image.new("L", (CW, CH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, CW - 1, CH - 1], radius=26, fill=255)
card.paste(photo, (12, 12), mask)
CX, CY = 850, 300
shadow = Image.new("RGBA", (CW + 120, CH + 120), (20, 6, 30, 0))
ImageDraw.Draw(shadow).rounded_rectangle([40, 40, 40 + CW + 24, 40 + CH + 24], radius=34, fill=(20, 6, 30, 120))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)), (CX - 40, CY - 10))
bg.alpha_composite(card, (CX, CY))

# 文字
def text_layer(base, xy, text, fnt, fill, anchor="la", stroke=0, stroke_fill=None, shadow=None, rot=0, center=None):
    tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    if shadow:
        dx, dy, scol = shadow
        td.text((xy[0] + dx, xy[1] + dy), text, font=fnt, fill=scol, anchor=anchor, stroke_width=stroke, stroke_fill=scol)
    td.text(xy, text, font=fnt, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_fill or fill)
    if rot:
        tmp = tmp.rotate(rot, resample=Image.BICUBIC, center=center or xy)
    base.alpha_composite(tmp)


# 標題：絆創膏
tf = font(F_JP, 210)
text_layer(bg, (110, 250), "絆創膏", tf, (255, 255, 255, 255), stroke=16, stroke_fill=(255, 255, 255, 255), shadow=(12, 14, (44, 14, 56, 230)))
text_layer(bg, (110, 250), "絆創膏", tf, (255, 255, 255, 255), stroke=10, stroke_fill=(255, 255, 255, 255))
text_layer(bg, (110, 250), "絆創膏", tf, (236, 64, 122, 255), stroke=0)
# 歌手
text_layer(bg, (118, 520), "金子みゆ", font(F_JP6, 92), (255, 236, 200, 255), shadow=(6, 8, (44, 14, 56, 200)))
# kicker
text_layer(bg, (118, 112), "TVアニメ『ブサメンガチファイター』", font(F_JP6, 38), (255, 255, 255, 235))
text_layer(bg, (118, 160), "エンディングテーマ", font(F_JP6, 38), (255, 226, 170, 255))
# 歌詞 tagline
text_layer(bg, (118, 700), "痛みも 恨みも", font(F_JP6, 56), (255, 255, 255, 235))
text_layer(bg, (118, 775), "絆創膏 貼って", font(F_JP6, 56), (255, 255, 255, 235))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 70), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size)

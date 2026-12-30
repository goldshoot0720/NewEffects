#!/usr/bin/env python3
"""ラブホイッスル Alert！／CHiCO with HoneyWorks（原創 MV）：合成 1920×1080 主視覺 group.png。

素材：使用者提供的 MV 截圖（assets/ref/love-whistle-alert/mv1.jpg 1279×720，分割畫面：琴音與僕；
mv3.jpg 1279×720，沙發上的兩人）。mv1 去掉播放器進度條後裁成 cover.jpg（1102×620）放進右側主相片卡，
mv3 去掉字幕後放進右下小卡；左側以 MV 的晴空藍→粉紅→蜜桃奶油漸層、愛心、星芒與網點，
配上大標題「ラブホイッスル」「Alert！」、歌手 CHiCO with HoneyWorks 與「Lines by 下野紘」標示。
輸出 assets/ref/love-whistle-alert/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "love-whistle-alert")
SRC = os.path.join(REF, "cover.jpg")
SUB = os.path.join(REF, "mv3.jpg")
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


random.seed(408)
# 晴空藍 → 粉紅 → 蜜桃奶油（呼應 MV 的粉藍天空與柔光街景）
bg = vgrad((W, H), [(0.0, (150, 206, 242)), (0.34, (236, 196, 226)),
                    (0.68, (255, 196, 208)), (1.0, (255, 232, 206))])

# 柔和光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1440, 380, 620, (255, 236, 250, 120)), (240, 880, 540, (255, 210, 220, 100)),
                         (860, 80, 420, (255, 255, 230, 100)), (1780, 980, 380, (190, 226, 255, 110)),
                         (560, 460, 400, (255, 190, 215, 80))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(130)))

# 網點（MV 背景常見的柔邊圓點）
dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dots)
for gy in range(0, H + 40, 44):
    for gx in range(0, W + 40, 44):
        if (gx // 44 + gy // 44) % 2 == 0 and random.random() < 0.55:
            r = random.choice([3, 4, 5])
            dd.ellipse([gx - r, gy - r, gx + r, gy + r], fill=(255, 255, 255, random.randint(40, 90)))
bg.alpha_composite(dots)


def heart(size, color, angle=0):
    layer = Image.new("RGBA", (size * 3, size * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size * 1.5
    pts = []
    for i in range(72):
        t = i / 72 * 2 * math.pi
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((c + x * size / 17.0, c + y * size / 17.0))
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=False, resample=Image.BICUBIC)


for (x, y, s, col, ang) in [(720, 120, 26, (255, 120, 160, 90), -14), (930, 300, 18, (255, 150, 185, 100), 12),
                            (1080, 90, 22, (255, 255, 255, 110), 8), (900, 560, 20, (255, 130, 170, 90), -8),
                            (1820, 150, 26, (255, 255, 255, 100), 14), (70, 500, 22, (255, 130, 170, 90), 10),
                            (640, 980, 24, (255, 120, 160, 85), -6), (1260, 1000, 18, (255, 255, 255, 100), 4)]:
    bg.alpha_composite(heart(s, col, ang), (int(x - s * 1.5), int(y - s * 1.5)))


def sparkle(size, color, angle=0):
    layer = Image.new("RGBA", (size * 2, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = size
    pts = [(c, 0), (c + size * 0.2, c - size * 0.2), (size * 2, c), (c + size * 0.2, c + size * 0.2),
           (c, size * 2), (c - size * 0.2, c + size * 0.2), (0, c), (c - size * 0.2, c - size * 0.2)]
    d.polygon(pts, fill=color)
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


for (x, y, s, ang, col) in [(700, 60, 30, 12, (255, 255, 255, 240)), (1870, 60, 24, -10, (255, 250, 210, 245)),
                            (620, 520, 20, 8, (255, 255, 255, 235)), (720, 1010, 24, -14, (255, 250, 210, 235)),
                            (1890, 1010, 26, 10, (255, 255, 255, 230)), (960, 640, 16, 6, (255, 255, 255, 225)),
                            (44, 460, 18, -8, (255, 250, 210, 240)), (560, 230, 18, 14, (255, 255, 255, 230)),
                            (1340, 990, 18, 10, (255, 255, 255, 235))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))


# ---------- 右側主相片卡：cover.jpg（1102×620）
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

CX, CY = 1024, 150
back = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 150, 185, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(120, 196, 240, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (60, 30, 80, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(60, 30, 80, 150))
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


FACES = [map_face(340, 115), map_face(745, 305)]

# ---------- 右下小卡：mv3（1279×625，去掉底部字幕）
sub = Image.open(SUB).convert("RGB").crop((0, 0, 1279, 625))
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
SX, SY = 1360, 742
sshadow = Image.new("RGBA", (SCW + 120, SCH + 120), (60, 30, 80, 0))
ImageDraw.Draw(sshadow).rounded_rectangle([60, 60, 60 + SCW - 1, 60 + SCH - 1], radius=30, fill=(60, 30, 80, 150))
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


# kicker
text_layer((84, 46), "CHiCO with HoneyWorks「ラブホイッスル」続編 MV", font(F_JP6, 40), (255, 255, 255, 250),
           shadow=(3, 4, (70, 40, 100, 220)))
text_layer((86, 100), "Lines by 下野紘 ／ Illust：サコ ／ Movie：楪のどか", font(F_JP6, 34), (255, 255, 255, 245),
           shadow=(3, 4, (70, 40, 100, 215)))

# 大標題：ラブホイッスル（白色粗描邊＋玫瑰粉→紫漸層）
text_grad((60, 172), "ラブホイッスル", font(F_JP9, 120), (255, 92, 150), (150, 96, 226),
          stroke=20, shadow=(9, 11, (70, 36, 110, 230)))
# Alert！（珊瑚紅→橘金漸層）
text_grad((66, 322), "Alert！", font(F_JP9, 176), (255, 84, 96), (255, 168, 72),
          stroke=22, shadow=(9, 11, (70, 36, 110, 235)))

# 歌手
text_grad((84, 560), "CHiCO with HoneyWorks", font(F_JP9, 70), (58, 150, 228), (255, 110, 168),
          stroke=12, shadow=(6, 7, (70, 36, 110, 230)))
text_layer((88, 664), "original MV ／ 下野紘 ver.", font(F_JP7, 42), (255, 255, 255, 250),
           shadow=(3, 4, (70, 40, 100, 215)))

# tagline（歌詞）
text_layer((90, 746), "バイト終わりいつも君は", font(F_JP7, 46), (255, 255, 255, 250),
           shadow=(4, 5, (70, 40, 100, 220)))
text_layer((92, 812), "偶然って嘘ついて待つ", font(F_JP6, 44), (255, 255, 255, 245),
           shadow=(3, 4, (70, 40, 100, 215)))
text_layer((92, 874), "好きだよだけどその好きじゃない", font(F_JP6, 44), (255, 255, 255, 245),
           shadow=(3, 4, (70, 40, 100, 215)))
text_layer((92, 936), "あれれ？恋は待ってくれない", font(F_JP6, 44), (255, 255, 255, 245),
           shadow=(3, 4, (70, 40, 100, 215)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES)

#!/usr/bin/env python3
"""BROKEN GAMES／FZMZ：合成 1920×1080 主視覺 group.png。

素材：TVアニメ『シャングリラ・フロンティア』ノンクレジット OP 映像的 YouTube 縮圖
（assets/ref/brokengames/cover.jpg 1280×720）與官方角色立繪（assets/ref/shanfro/）。
cover.jpg 放進右側主相片卡；右下小卡畫成遊戲任務 UI（呼應「シャングリラ・フロンティア」的遊戲世界與
歌詞的 broken games），並立著サンラク、エムル、サイガ-0 的官方立繪。左側以夜空藍→遊戲天空藍→
湖水綠為底（青色漸層、光束、網點、星芒、紅藍錯位殘影表現「broken」），配上大標題「BROKEN GAMES」、
歌手「FZMZ」與作詞作曲編曲標示。輸出 assets/ref/brokengames/group.png。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "brokengames")
SRC = os.path.join(REF, "cover.jpg")
OUT = os.path.join(REF, "group.png")
CAST = os.path.join(ROOT, "assets", "ref", "cast")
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


random.seed(411)
# 夜空藍 → 遊戲天空藍 → 湖水綠（シャンフロ的世界色）
bg = vgrad((W, H), [(0.0, (4, 24, 56)), (0.30, (13, 86, 176)), (0.58, (36, 168, 208)),
                    (0.82, (28, 150, 176)), (1.0, (6, 66, 96))])

# 柔光光斑
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for (cx, cy, r, col) in [(1420, 320, 700, (190, 245, 255, 115)), (240, 920, 560, (255, 205, 90, 70)),
                         (820, 80, 460, (150, 240, 255, 95)), (1800, 1000, 420, (95, 230, 255, 105)),
                         (520, 420, 420, (255, 255, 255, 60))]:
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(130)))

# 斜射光束
beams = Image.new("RGBA", (W, H), (0, 0, 0, 0))
bd = ImageDraw.Draw(beams)
for (x0, w0, x1, w1, col) in [(120, 90, 760, 300, (200, 250, 255, 40)),
                              (560, 70, 1500, 280, (255, 220, 150, 36)),
                              (900, 80, 300, 260, (255, 255, 255, 30)),
                              (1500, 90, 1000, 260, (255, 200, 110, 30))]:
    bd.polygon([(x0 - w0, -20), (x0 + w0, -20), (x1 + w1, H + 20), (x1 - w1, H + 20)], fill=col)
bg.alpha_composite(beams.filter(ImageFilter.GaussianBlur(26)))

# 網點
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


for (x, y, s, ang, col) in [(700, 56, 30, 12, (255, 255, 255, 240)), (1870, 58, 24, -10, (255, 250, 190, 245)),
                            (618, 522, 20, 8, (255, 255, 255, 235)), (718, 1012, 24, -14, (255, 250, 190, 235)),
                            (1892, 1012, 26, 10, (255, 255, 255, 230)), (956, 640, 16, 6, (255, 255, 255, 225)),
                            (44, 462, 18, -8, (255, 250, 190, 240)), (558, 232, 18, 14, (255, 255, 255, 230)),
                            (1342, 990, 18, 10, (255, 255, 255, 235)), (1700, 90, 20, 16, (140, 236, 255, 240)),
                            (100, 700, 22, -12, (255, 230, 120, 235))]:
    bg.alpha_composite(sparkle(s, col, ang), (x, y))

# 「broken」紅藍錯位殘影（斜向長條）
glitch = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gld = ImageDraw.Draw(glitch)
for (x0, y0, w0, h0, col) in [(430, 236, 380, 14, (255, 60, 90, 90)), (520, 268, 300, 10, (60, 200, 255, 95)),
                              (600, 330, 260, 12, (255, 60, 90, 80)), (180, 560, 200, 10, (60, 200, 255, 70)),
                              (1480, 620, 220, 12, (255, 60, 90, 75)), (1650, 700, 180, 10, (60, 200, 255, 80))]:
    gld.rectangle([x0, y0, x0 + w0, y0 + h0], fill=col)
bg.alpha_composite(glitch.filter(ImageFilter.GaussianBlur(2.5)))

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
ImageDraw.Draw(back).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(16, 90, 190, 235))
back = back.rotate(5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back, (CX + 18, CY - 20))
back2 = Image.new("RGBA", (CW + 90, CH + 90), (0, 0, 0, 0))
ImageDraw.Draw(back2).rounded_rectangle([45, 45, 45 + CW - 1, 45 + CH - 1], radius=40, fill=(255, 158, 60, 235))
back2 = back2.rotate(-5, resample=Image.BICUBIC, expand=False)
bg.alpha_composite(back2, (CX - 26, CY + 24))

shadow = Image.new("RGBA", (CW + 180, CH + 180), (4, 16, 40, 0))
ImageDraw.Draw(shadow).rounded_rectangle([90, 90, 90 + CW - 1, 90 + CH - 1], radius=40, fill=(4, 24, 56, 170))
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


FACES = [map_face(300, 300), map_face(640, 420)]

# ---------- 右下小卡：遊戲任務 UI＋官方立繪（サンラク、エムル、サイガ-0）
SW, SH = 820, 460  # 2 倍解析度繪製，再縮小
il = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
d = ImageDraw.Draw(il)
# 任務面板底
d.rounded_rectangle([10, 10, SW - 10, SH - 10], radius=28, fill=(232, 246, 255, 255))
d.rounded_rectangle([10, 10, SW - 10, 78], radius=28, fill=(13, 86, 176, 255))
d.rectangle([10, 60, SW - 10, 78], fill=(13, 86, 176, 255))
# 標題列
try:
    tf = ImageFont.truetype(F_LATIN, 34)
except Exception:
    tf = ImageFont.truetype(F_JP7, 34)
d.text((36, 22), "QUEST LOG", font=tf, fill=(255, 255, 255, 255))
d.text((SW - 220, 26), "Shangri-La", font=ImageFont.truetype(F_LATIN, 24), fill=(255, 214, 110, 255))
# 地面
d.rounded_rectangle([24, SH - 96, SW - 24, SH - 24], radius=18, fill=(202, 228, 240, 255))
d.ellipse([120, SH - 128, 420, SH - 84], fill=(150, 186, 205, 120))
d.ellipse([500, SH - 128, 760, SH - 84], fill=(150, 186, 205, 120))
# 立繪
standees = [("shanfro-0.png", 96, 320), ("shanfro-1.png", 360, 300), ("shanfro-2.png", 600, 300)]
for name, x0, hh in standees:
    im = Image.open(os.path.join(CAST, name)).convert("RGBA")
    im = im.resize((max(1, round(im.width * hh / im.height)), hh), Image.LANCZOS)
    il.alpha_composite(im, (x0 - im.width // 2, SH - 100 - im.height))
# HP／EXP 條
d.rounded_rectangle([36, 96, 420, 122], radius=12, fill=(255, 255, 255, 255))
d.rounded_rectangle([40, 100, 40 + 290, 118], radius=8, fill=(80, 200, 110, 255))
d.rounded_rectangle([440, 96, SW - 40, 122], radius=12, fill=(255, 255, 255, 255))
d.rounded_rectangle([444, 100, 444 + 260, 118], radius=8, fill=(255, 176, 60, 255))
# 對話框
d.rounded_rectangle([36, 138, SW - 40, 216], radius=14, fill=(255, 255, 255, 235), outline=(13, 86, 176, 255), width=4)
try:
    jf = ImageFont.truetype(F_JP7, 44)
except Exception:
    jf = ImageFont.truetype(F_JP9, 44)
d.text((52, 152), "クソゲーハンター、神ゲーに挑まんとす", font=jf, fill=(16, 32, 56, 255))
# 傷害數字
for (cx, cy, txt, col) in [(700, 210, "9999", (255, 90, 90, 230)), (630, 168, "CRITICAL!", (255, 158, 60, 230))]:
    d.text((cx, cy), txt, font=ImageFont.truetype(F_LATIN, 40), fill=col)
il = il.resize((410, 230), Image.LANCZOS)
panel = Image.new("RGBA", (410, 230), (0, 0, 0, 0))
panel.paste(Image.new("RGBA", (410, 230), (232, 246, 255, 255)), (0, 0))
panel.alpha_composite(il)
SB = 12
SCW, SCH = 410 + SB * 2, 230 + SB * 2
scard = Image.new("RGBA", (SCW, SCH), (0, 0, 0, 0))
ImageDraw.Draw(scard).rounded_rectangle([0, 0, SCW - 1, SCH - 1], radius=30, fill=(255, 255, 255, 255))
smask = Image.new("L", (410, 230), 0)
ImageDraw.Draw(smask).rounded_rectangle([0, 0, 409, 229], radius=20, fill=255)
scard.paste(panel, (SB, SB), smask)
SX, SY = 1336, 716
sshadow = Image.new("RGBA", (SCW + 120, SCH + 120), (4, 16, 40, 0))
ImageDraw.Draw(sshadow).rounded_rectangle([60, 60, 60 + SCW - 1, 60 + SCH - 1], radius=30, fill=(4, 24, 56, 170))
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
text_layer((84, 40), "FZMZ「BROKEN GAMES」ノンクレジットオープニング", font(F_JP6, 40), (255, 255, 255, 250),
           shadow=(3, 4, (4, 24, 56, 220)))
text_layer((86, 94), "TVアニメ『シャングリラ・フロンティア〜クソゲーハンター、神ゲーに挑まんとす〜』", font(F_JP6, 32),
           (255, 255, 255, 245), shadow=(3, 4, (4, 24, 56, 215)))
text_layer((86, 136), "第1シーズン第1クールオープニングテーマ ／ 作詞：MAQUMA, JACK ／ 作曲：MAQUMA, JACK ／ 編曲：HONNWAKA88",
           font(F_JP6, 26), (255, 244, 200, 240), shadow=(3, 4, (4, 24, 56, 210)))

# 大標題：BROKEN GAMES（白→金屬金漸層，深藍描邊）
tf, tsize = fit_font(F_LATIN, "BROKEN GAMES", 150, 950)
text_grad((56, 186), "BROKEN GAMES", tf, (255, 244, 170), (255, 150, 52),
          stroke=22, stroke_fill=(13, 60, 140), shadow=(9, 11, (4, 24, 56, 235)))

# 歌手
text_grad((84, 400), "FZMZ", font(F_LATIN, 104), (255, 255, 255), (255, 214, 110),
          stroke=14, stroke_fill=(13, 60, 140), shadow=(6, 7, (4, 24, 56, 230)))
text_layer((88, 530), "MAQUMA (Vo.) / JACK (Rap) / GAVI (Gt.) / HONNWAKA88 (Ba.) / KAMATA (Dr.)", font(F_LATIN, 26),
           (255, 255, 255, 250), shadow=(3, 4, (4, 24, 56, 215)))
text_layer((88, 574), "デジタルシングル「BROKEN GAMES」2023.10.2 発売（SACR MUSIC）", font(F_JP6, 28),
           (255, 244, 200, 240), shadow=(3, 4, (4, 24, 56, 210)))

# tagline（歌詞）
text_layer((90, 712), "シールド防具捨て headgear トリ被り", font(F_JP7, 48), (255, 255, 255, 250),
           shadow=(4, 5, (4, 24, 56, 220)))
text_layer((92, 782), "We can go, we can go", font(F_LATIN, 46), (255, 255, 255, 245),
           shadow=(3, 4, (4, 24, 56, 215)))
text_layer((92, 846), "To that mountain top, not afraid to drop", font(F_LATIN, 40), (255, 255, 255, 245),
           shadow=(3, 4, (4, 24, 56, 215)))
text_layer((92, 910), "This world is going to be mine, duh", font(F_LATIN, 40), (255, 255, 255, 245),
           shadow=(3, 4, (4, 24, 56, 215)))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
fd = ImageDraw.Draw(fr)
fd.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255, 150), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=92, subsampling=1)
print("saved", OUT, bg.size, "faces", FACES, "title size", tsize)

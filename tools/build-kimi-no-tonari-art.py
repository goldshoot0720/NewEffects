#!/usr/bin/env python3
"""不器用に 君のとなり／前島亜美（TVアニメ『不器用な先輩。』ED）：合成 1920×1080 主視覺 group.png。

素材：官方網站的主視覺 visual.png（1640×1760，透明背景，四人：鉄輪梓・亀川侑・堀田美緒・観海寺律）。
背景以深夜褐→琥珀→蜜桃的黃昏漸層，加上官方 ED 影片截圖裡的暖色光斑（bokeh）與金色星星；
左側排版作品名 kicker、兩行大標題（白邊＋蜜桃金漸層）、歌手名與歌詞 tagline，
右側是圓角相片卡，卡內同樣以暖色光斑襯底放上官方主視覺。

輸出：assets/ref/bukiyou-senpai/group.png、assets/ref/bukiyou-senpai/cover.jpg（1280×720）。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "bukiyou-senpai")
SRC = os.path.join(REF, "visual.png")
OUT = os.path.join(REF, "group.png")
COVER = os.path.join(REF, "cover.jpg")
W, H = 1920, 1080


def find_font(pattern, fallback):
    hits = sorted(glob.glob(pattern))
    return hits[0] if hits else fallback


F_W9 = find_font("/System/Library/Fonts/*W9.ttc", "/Library/Fonts/Arial Unicode.ttf")
F_W6 = find_font("/System/Library/Fonts/*W6.ttc", F_W9)
F_W8 = find_font("/System/Library/Fonts/*W8.ttc", F_W9)
F_DIN = "/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf"


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.truetype(F_W9, size)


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


def sparkle(layer, cx, cy, r, color, alpha=235, rot=0.0):
    pts = []
    for k in range(8):
        ang = rot + k * math.pi / 4
        rad = r if k % 2 == 0 else r * 0.26
        pts.append((cx + math.sin(ang) * rad, cy - math.cos(ang) * rad))
    ImageDraw.Draw(layer).polygon(pts, fill=color + (alpha,))


def bokeh(layer, cx, cy, r, color, rim=255, fill=26):
    """半透明光斑：淡淡內填 + 一圈亮邊。"""
    d = ImageDraw.Draw(layer)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (fill,))
    wdt = max(2, int(r * 0.075))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color + (rim,), width=wdt)


def make_bokeh_layer(w, h, seed, n_big=9, n_small=16, scale=1.0):
    random.seed(seed)
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for _ in range(n_big):
        r = random.randint(int(90 * scale), int(190 * scale))
        bokeh(layer, random.randint(-r // 2, w + r // 2), random.randint(-r // 2, h + r // 2), r,
              (255, 238, 226), rim=random.randint(40, 78), fill=random.randint(10, 22))
    for _ in range(n_small):
        r = random.randint(int(16 * scale), int(46 * scale))
        bokeh(layer, random.randint(0, w), random.randint(0, h), r,
              (255, 226, 200), rim=random.randint(50, 90), fill=random.randint(14, 30))
    return layer.filter(ImageFilter.GaussianBlur(2.2))


def make_stars(w, h, seed, n=46, color=(255, 214, 140)):
    random.seed(seed)
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for _ in range(n):
        x, y = random.randint(0, w), random.randint(0, h)
        r = random.choice([4, 5, 6, 7, 9, 12])
        sparkle(layer, x, y, r, color, alpha=random.randint(120, 235), rot=random.choice([0, 0.2, 0.4]))
    return layer


def radial_glow(size, center, radius, color, strength=120):
    w, h = size
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    cx, cy = center
    steps = 26
    for k in range(steps, 0, -1):
        rr = radius * k / steps
        a = int(strength * (1 - k / steps) ** 1.7)
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=color + (a,))
    return glow.filter(ImageFilter.GaussianBlur(46))


# ---------------- 背景 ----------------
bg = vgrad((W, H), [(0.0, (18, 10, 15)), (0.40, (46, 20, 27)), (0.72, (124, 54, 40)), (1.0, (222, 116, 74))])
bg.alpha_composite(radial_glow((W, H), (1500, 700), 900, (255, 168, 110), 78))
bg.alpha_composite(make_bokeh_layer(W, H, seed=29, n_big=10, n_small=20))
bg.alpha_composite(make_stars(W, H, seed=7, n=52))

# 左上角柔和暗角，讓標題更跳
vignette = Image.new("RGBA", (W, H), (0, 0, 0, 0))
vd = ImageDraw.Draw(vignette)
for k in range(30):
    a = int(4 + k * 2.2)
    vd.rectangle([0, 0, W, H], outline=(10, 4, 10, a), width=8 + k * 2)
bg.alpha_composite(vignette.filter(ImageFilter.GaussianBlur(30)))

# ---------------- 右側相片卡 ----------------
CX, CY, CW, CH = 1090, 62, 740, 956
RAD = 36
BORDER = 12

card_bg = vgrad((CW, CH), [(0.0, (34, 16, 22)), (0.5, (92, 38, 32)), (1.0, (198, 104, 66))]).convert("RGBA")
card_bg.alpha_composite(radial_glow((CW, CH), (CW // 2, int(CH * 0.42)), 520, (255, 190, 140), 96))
card_bg.alpha_composite(make_bokeh_layer(CW, CH, seed=5, n_big=5, n_small=12, scale=0.8))
card_bg.alpha_composite(make_stars(CW, CH, seed=13, n=26))

# 官方主視覺：裁掉四周透明留白後等比例放入卡內
visual = Image.open(SRC).convert("RGBA").crop((200, 100, 1360, 1700))  # 1160×1600
inner_w, inner_h = CW - BORDER * 2, CH - BORDER * 2
pad = 26
scale = min((inner_w - pad * 2) / visual.width, (inner_h - pad * 2) / visual.height)
vw, vh = int(visual.width * scale), int(visual.height * scale)
visual = visual.resize((vw, vh), Image.LANCZOS)
# 腳下柔和暖光
card_bg.alpha_composite(radial_glow((CW, CH), (CW // 2, CH - 90), 300, (255, 200, 140), 110))
card_bg.alpha_composite(visual, ((CW - vw) // 2, (CH - vh) // 2 + 4))

mask = Image.new("L", (CW, CH), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, CW - 1, CH - 1], radius=RAD, fill=255)
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
card.paste(card_bg, (0, 0), mask)

frame = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
fd = ImageDraw.Draw(frame)
fd.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=RAD, outline=(255, 250, 245, 255), width=BORDER)
frame.putalpha(Image.composite(frame.getchannel("A"), Image.new("L", (CW, CH), 0), mask))

shadow = Image.new("RGBA", (CW + 160, CH + 160), (0, 0, 0, 0))
ImageDraw.Draw(shadow).rounded_rectangle([80, 80, 80 + CW, 80 + CH], radius=RAD, fill=(8, 3, 8, 170))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(26)), (CX - 80, CY - 62))
bg.alpha_composite(card, (CX, CY))
bg.alpha_composite(frame, (CX, CY))


# ---------------- 文字 ----------------
def text_mask(size, xy, text, fnt, anchor="la", stroke=0):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).text(xy, text, font=fnt, fill=255, anchor=anchor, stroke_width=stroke, stroke_fill=255)
    return m


def gradient_text(base, xy, text, fnt, top, bottom, stroke_w=0, stroke_col=(255, 255, 255), shadow=None, anchor="la"):
    """白邊＋垂直漸層字面＋陰影。"""
    # 陰影
    if shadow:
        dx, dy, scol, blur = shadow
        sh = text_mask((W, H), (xy[0] + dx, xy[1] + dy), text, fnt, anchor, stroke_w + 4)
        shl = Image.new("RGBA", (W, H), scol[:3] + (0,))
        shl.putalpha(sh.point(lambda v: int(v * scol[3] / 255)))
        base.alpha_composite(shl.filter(ImageFilter.GaussianBlur(blur)))
    # 白邊
    if stroke_w:
        st = text_mask((W, H), xy, text, fnt, anchor, stroke_w)
        stl = Image.new("RGBA", (W, H), stroke_col + (0,))
        stl.putalpha(st)
        base.alpha_composite(stl)
    # 漸層字面
    face = text_mask((W, H), xy, text, fnt, anchor, 0)
    bbox = face.getbbox()
    if not bbox:
        return
    g = vgrad((W, H), [(0.0, (255, 255, 255)), (0.0, top)])
    # 以字面範圍做垂直漸層
    x0, y0, x1, y1 = bbox
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gp = grad.load()
    for y in range(y0, y1 + 1):
        t = (y - y0) / max(1, y1 - y0)
        col = tuple(int(top[j] + (bottom[j] - top[j]) * t) for j in range(3))
        for x in range(x0, x1 + 1):
            gp[x, y] = col + (255,)
    grad.putalpha(face)
    base.alpha_composite(grad)


def plain_text(base, xy, text, fnt, fill, anchor="la", shadow=None):
    if shadow:
        dx, dy, scol, blur = shadow
        sh = text_mask((W, H), (xy[0] + dx, xy[1] + dy), text, fnt, anchor, 0)
        shl = Image.new("RGBA", (W, H), scol[:3] + (0,))
        shl.putalpha(sh.point(lambda v: int(v * scol[3] / 255)))
        base.alpha_composite(shl.filter(ImageFilter.GaussianBlur(blur)))
    tl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(tl).text(xy, text, font=fnt, fill=fill, anchor=anchor)
    base.alpha_composite(tl)


# kicker
plain_text(bg, (116, 88), "TVアニメ『不器用な先輩。』", font(F_W6, 40), (255, 246, 238, 240),
           shadow=(3, 4, (20, 8, 14, 150), 4))
plain_text(bg, (116, 140), "エンディングテーマ", font(F_W6, 40), (255, 210, 122, 255),
           shadow=(3, 4, (20, 8, 14, 150), 4))

# 標題（白邊＋蜜桃金漸層）
tf = font(F_W9, 176)
gradient_text(bg, (108, 216), "不器用に", tf, (255, 236, 190), (255, 122, 92),
              stroke_w=17, stroke_col=(255, 255, 255), shadow=(10, 13, (18, 6, 12, 210), 14))
gradient_text(bg, (108, 424), "君のとなり", tf, (255, 236, 190), (255, 122, 92),
              stroke_w=17, stroke_col=(255, 255, 255), shadow=(10, 13, (18, 6, 12, 210), 14))

# 歌手
plain_text(bg, (116, 652), "前島亜美", font(F_W8, 94), (255, 226, 192, 255),
           shadow=(5, 7, (18, 6, 12, 200), 8))

# 歌詞 tagline
plain_text(bg, (118, 800), "当たり前の毎日 今は", font(F_W6, 54), (255, 250, 244, 238),
           shadow=(3, 4, (18, 6, 12, 190), 5))
plain_text(bg, (118, 874), "なんだか愛おしい", font(F_W6, 54), (255, 250, 244, 238),
           shadow=(3, 4, (18, 6, 12, 190), 5))

# 框線
fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(fr).rectangle([22, 22, W - 22, H - 22], outline=(255, 238, 220, 56), width=4)
bg.alpha_composite(fr)

bg.convert("RGB").save(OUT, quality=93, subsampling=1)
bg.convert("RGB").resize((1280, 720), Image.LANCZOS).save(COVER, quality=90, subsampling=1)
print("saved", OUT, bg.size, "and", COVER)

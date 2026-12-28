#!/usr/bin/env python3
"""赤裸々キャンディ／藤白おとね（CV.小澤亜李）：合成 1920×1080 主視覺 group.png。

以使用者提供的單曲「楽園ファンファーレ」封面（assets/ref/sekirara-candy/cover.jpg，726×720）為主角，
右側放上白框專輯卡，左側以糖果黃格紋、紙花與大字標題排版。
輸出：assets/ref/sekirara-candy/group.png（PV 的 ARTS.sekiraraCandy 主視覺）。
"""
import glob
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "assets", "ref", "sekirara-candy")
COVER = os.path.join(REF, "cover.jpg")
OUT = os.path.join(REF, "group.png")
W, H = 1920, 1080

INK = (43, 23, 71)
PINK = (255, 79, 154)
PINK_D = (226, 43, 125)
CYAN = (43, 217, 232)
CYAN_D = (15, 168, 196)
YELLOW = (255, 217, 26)
CREAM = (255, 247, 224)
WHITE = (255, 255, 255)


def font(pattern, size, index=0):
    import unicodedata
    paths = sorted(glob.glob("/System/Library/Fonts/" + pattern)) or sorted(glob.glob("/System/Library/Fonts/" + unicodedata.normalize("NFD", pattern)))
    if not paths:
        raise SystemExit("font not found: " + pattern)
    return ImageFont.truetype(paths[0], size, index=index)


MARU = "ヒラギノ丸ゴ*ProN*.ttc"
GOTHIC8 = "ヒラギノ角ゴシック W8.ttc"
GOTHIC6 = "ヒラギノ角ゴシック W6.ttc"


def vertical_gradient(w, h, top, bottom):
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        u = y / max(1, h - 1)
        c = tuple(int(round(top[i] + (bottom[i] - top[i]) * u)) for i in range(3))
        for x in range(w):
            px[x, y] = c
    return img


def make_background():
    bg = vertical_gradient(W, H, (255, 233, 84), (254, 205, 15)).convert("RGBA")

    # 斜向格紋（白粗線＋粉紅細線＋水藍細線），旋轉後鋪滿
    tile = 168
    pat = Image.new("RGBA", (tile, tile), (0, 0, 0, 0))
    d = ImageDraw.Draw(pat)
    d.rectangle([0, 0, tile - 1, 26], fill=(255, 255, 255, 120))
    d.rectangle([0, 0, 26, tile - 1], fill=(255, 255, 255, 120))
    d.rectangle([86, 0, 94, tile - 1], fill=(255, 120, 170, 150))
    d.rectangle([0, 86, tile - 1, 94], fill=(255, 120, 170, 150))
    d.rectangle([tile // 2 - 3, 0, tile // 2 + 3, tile - 1], fill=(120, 230, 245, 130))
    d.rectangle([0, tile // 2 - 3, tile - 1, tile // 2 + 3], fill=(120, 230, 245, 130))
    big = Image.new("RGBA", (2600, 2600), (0, 0, 0, 0))
    for y in range(0, 2600, tile):
        for x in range(0, 2600, tile):
            big.alpha_composite(pat, (x, y))
    big = big.rotate(-9, resample=Image.BICUBIC, center=(1300, 1300))
    bg.alpha_composite(big.crop((340, 640, 340 + W, 640 + H)))

    # 放射狀光芒（右側角色背後）
    rays = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    cx, cy = 1380, 520
    for i in range(28):
        a0 = math.radians(i * 360 / 28)
        a1 = a0 + math.radians(5.2)
        p = [(cx, cy), (cx + 2400 * math.cos(a0), cy + 2400 * math.sin(a0)),
             (cx + 2400 * math.cos(a1), cy + 2400 * math.sin(a1))]
        rd.polygon(p, fill=(255, 255, 255, 46))
    bg.alpha_composite(rays.filter(ImageFilter.GaussianBlur(1.2)))

    # 半色調圓點：左下粉紅、右上水藍
    dots = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    step = 26
    for gy in range(0, H + step, step):
        for gx in range(0, W + step, step):
            ox = gx + (step // 2 if (gy // step) % 2 else 0)
            # 左下粉紅
            u = math.hypot((ox - 0) / 760, (gy - H) / 560)
            if u < 1:
                r = 9.5 * (1 - u) ** 0.8
                if r > 0.7:
                    dd.ellipse([ox - r, gy - r, ox + r, gy + r], fill=(255, 79, 154, 130))
            # 右上水藍
            u = math.hypot((ox - W) / 620, (gy - 0) / 520)
            if u < 1:
                r = 8.5 * (1 - u) ** 0.8
                if r > 0.7:
                    dd.ellipse([ox - r, gy - r, ox + r, gy + r], fill=(43, 200, 232, 120))
    bg.alpha_composite(dots)

    # 大色塊：粉紅圓、水藍鋸齒帶
    shapes = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shapes)
    sd.ellipse([-210, 690, 430, 1330], fill=(255, 79, 154, 210))
    sd.ellipse([-130, 770, 350, 1250], outline=(255, 255, 255, 170), width=10)
    sd.ellipse([1690, -170, 2130, 270], fill=(43, 217, 232, 220))
    sd.ellipse([1740, -120, 2080, 220], outline=(255, 255, 255, 170), width=9)
    bg.alpha_composite(shapes)
    return bg


def rounded_mask(w, h, r):
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], radius=r, fill=255)
    return m


def paste_jacket(bg):
    """右側白框專輯卡，回傳封面在畫布上的位置與縮放（供臉部座標換算）。"""
    cover = Image.open(COVER).convert("RGB")
    cw, ch = cover.size  # 726 x 720
    card_w, card_h = 880, 872
    cover_r = cover.resize((card_w, card_h), Image.LANCZOS)
    border = 18
    frame = Image.new("RGBA", (card_w + border * 2, card_h + border * 2), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle([0, 0, frame.width - 1, frame.height - 1], radius=46, fill=WHITE + (255,))
    inner = rounded_mask(card_w, card_h, 30)
    frame.paste(cover_r, (border, border), inner)
    frame = frame.rotate(-2.6, resample=Image.BICUBIC, expand=True)

    # 柔和陰影
    shadow = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    shadow.paste((40, 20, 70, 150), (0, 0), frame.split()[3])
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    px, py = 1020, 96
    bg.alpha_composite(shadow, (px - 6, py + 26))
    bg.alpha_composite(frame, (px, py))

    # 封面左上角在旋轉後的位置（以中心旋轉換算），回傳縮放與左上角
    ang = math.radians(2.6)
    fcx, fcy = frame.width / 2, frame.height / 2
    # 封面左上角在未旋轉框內的位置
    ux, uy = border - fcx, border - fcy
    rx = ux * math.cos(ang) - uy * math.sin(ang)
    ry = ux * math.sin(ang) + uy * math.cos(ang)
    ox = px + fcx + rx
    oy = py + fcy + ry
    return ox, oy, card_w / cw, card_h / ch


def candy_icon(size, color, wrapper=WHITE):
    """包裝糖果小圖示（RGBA）。"""
    s = size
    img = Image.new("RGBA", (s * 2, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(s * 0.42, s * 0.5), (0, s * 0.08), (s * 0.1, s * 0.5), (0, s * 0.92)], fill=wrapper)
    d.polygon([(s * 1.58, s * 0.5), (s * 2, s * 0.08), (s * 1.9, s * 0.5), (s * 2, s * 0.92)], fill=wrapper)
    d.ellipse([s * 0.34, s * 0.1, s * 1.66, s * 0.9], fill=color)
    d.ellipse([s * 0.55, s * 0.24, s * 0.85, s * 0.42], fill=(255, 255, 255, 190))
    d.arc([s * 0.5, s * 0.2, s * 1.5, s * 0.8], 200, 320, fill=(255, 255, 255, 150), width=max(3, s // 22))
    return img


def sticker_text(base, xy, text, fnt, fill, stroke=INK, sw=18, shadow=PINK, offset=(14, 14), outline_extra=CYAN):
    """大字貼紙：底層水藍錯位、粉紅投影、深紫描邊、白色字面。"""
    d = ImageDraw.Draw(base)
    x, y = xy
    if outline_extra:
        d.text((x - 9, y - 9), text, font=fnt, fill=outline_extra, stroke_width=sw, stroke_fill=outline_extra)
    if shadow:
        d.text((x + offset[0], y + offset[1]), text, font=fnt, fill=shadow, stroke_width=sw, stroke_fill=shadow)
    d.text((x, y), text, font=fnt, fill=fill, stroke_width=sw, stroke_fill=stroke)
    d.text((x, y), text, font=fnt, fill=fill)


def build():
    bg = make_background()
    ox, oy, sx, sy = paste_jacket(bg)

    # 角色背後的白色紙花／標籤
    d = ImageDraw.Draw(bg)
    # 左上：作品標籤
    f_tag = font(GOTHIC8, 34)
    tag = "TVアニメ「ミカグラ学園組曲」エンディングテーマシングル収録曲"
    tw = d.textlength(tag, font=f_tag)
    d.rounded_rectangle([84 + 8, 76 + 8, 84 + tw + 56 + 8, 76 + 70 + 8], radius=35, fill=(43, 23, 71, 70))
    d.rounded_rectangle([84, 76, 84 + tw + 56, 76 + 70], radius=35, fill=WHITE)
    d.rounded_rectangle([84, 76, 84 + tw + 56, 76 + 70], radius=35, outline=INK, width=5)
    d.text((84 + 28, 76 + 34), tag, font=f_tag, fill=INK, anchor="lm")

    # 標題
    f_big = font(MARU, 258)
    f_big2 = font(MARU, 178)
    sticker_text(bg, (78, 238), "赤裸々", f_big, WHITE, sw=20, shadow=PINK, offset=(16, 16), outline_extra=CYAN)
    sticker_text(bg, (74, 548), "キャンディ", f_big2, WHITE, sw=17, shadow=PINK, offset=(13, 13), outline_extra=CYAN)

    # 糖果小圖示
    c1 = candy_icon(86, PINK).rotate(-14, expand=True, resample=Image.BICUBIC)
    bg.alpha_composite(c1, (806, 150))
    c2 = candy_icon(62, CYAN).rotate(16, expand=True, resample=Image.BICUBIC)
    bg.alpha_composite(c2, (922, 244))
    c3 = candy_icon(60, PINK_D).rotate(-24, expand=True, resample=Image.BICUBIC)
    bg.alpha_composite(c3, (876, 852))

    # 歌手名牌
    f_ver = font(GOTHIC8, 58)
    ver = "藤白おとね（CV.小澤亜李）"
    vw = d.textlength(ver, font=f_ver)
    vx, vy = 86, 812
    d.rounded_rectangle([vx + 8, vy + 8, vx + vw + 64 + 8, vy + 92 + 8], radius=46, fill=INK)
    d.rounded_rectangle([vx, vy, vx + vw + 64, vy + 92], radius=46, fill=WHITE)
    d.rounded_rectangle([vx, vy, vx + vw + 64, vy + 92], radius=46, outline=INK, width=6)
    d.text((vx + 32, vy + 44), ver, font=f_ver, fill=INK, anchor="lm")

    # 底部小字
    f_small = font(GOTHIC6, 30)
    d.text((90, 950), "SEKIRARA CANDY  ·  作詞・作曲：Last Note.", font=f_small, fill=(43, 23, 71, 220))

    # 邊框
    d.rectangle([0, 0, W - 1, H - 1], outline=WHITE, width=10)
    d.rectangle([10, 10, W - 11, H - 11], outline=INK, width=4)

    out = bg.convert("RGB")
    out.save(OUT, optimize=True)

    faces_cover = [(172, 118), (536, 232), (122, 420)]
    faces = [(int(round(ox + fx * sx)), int(round(oy + fy * sy))) for fx, fy in faces_cover]
    print("saved", OUT, out.size)
    print("cover origin", round(ox, 1), round(oy, 1), "scale", round(sx, 3), round(sy, 3))
    print("faces", faces)


if __name__ == "__main__":
    build()

#!/usr/bin/env python3
"""根羽清ココロ（ロート製薬公式Vtuber）「キラッとアイズ」的主視覺與封面。

使用 tools/cutout-kokoro.py 切出的透明全身立繪 assets/ref/cast/nebasei-0.png，
合成 1920×1080 的官方 MV 風格主視覺：亮青→檸檬黃→粉紅的斜向漸層、六角形蜂巢紋、
亮藍圓角外框、標題「キラッとアイズ」與歌詞字卡，右側是全身的ココロ。
同時印出 ARTS 的人臉錨點（cast 只有ココロ一人）。

輸出：
  assets/ref/kiratto-eyes/group.png   1920×1080 主視覺
  assets/ref/kiratto-eyes/cover.jpg   720×720 封面（官方 MV 縮圖裁切）

用法：python3 tools/build-kiratto-eyes-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/kiratto-eyes')
SRC = os.path.join(ROOT, '.zwork/kiratto')
W, H = 1920, 1080

JP_FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
EN_FONT = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'

# 全身立繪裡的頭部錨點（716×1700，雙眼之間）
HEAD = (302, 200)
SPRITE_H = 1000
FOOT_X, FOOT_Y = 1442, 1038


def load_jp(size, bold=True):
    for idx in ((1, 0) if bold else (0, 1)):
        try:
            return ImageFont.truetype(JP_FONT, size, index=idx)
        except Exception:
            continue
    return ImageFont.truetype(JP_FONT, size)


def gradient(w, h, stops):
    canvas = np.zeros((h, w, 3), dtype=np.float32)
    ys = np.linspace(0, 1, h)
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]
        p1, c1 = stops[i + 1]
        seg = (ys >= p0) & (ys <= p1)
        u = np.zeros_like(ys)
        u[seg] = (ys[seg] - p0) / max(1e-6, p1 - p0)
        for k in range(3):
            canvas[seg, :, k] = (c0[k] + (c1[k] - c0[k]) * u[seg])[:, None]
    return canvas


def hexagon(d, cx, cy, r, **kw):
    pts = [(cx + math.cos(math.pi / 3 * i + math.pi / 6) * r,
            cy + math.sin(math.pi / 3 * i + math.pi / 6) * r) for i in range(6)]
    d.polygon(pts, **kw)


def star(d, x, y, r, fill, points=4, inner=0.34):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * inner
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def heart(d, x, y, s, fill):
    d.ellipse((x - s, y - s * 0.72, x, y + s * 0.32), fill=fill)
    d.ellipse((x, y - s * 0.72, x + s, y + s * 0.32), fill=fill)
    d.polygon([(x - s * 0.94, y + s * 0.02), (x + s * 0.94, y + s * 0.02), (x, y + s * 1.16)], fill=fill)


def stroked_text(draw, xy, text, font, fill, stroke, width, anchor='la', shadow=None):
    x, y = xy
    if shadow:
        dx, dy, col = shadow
        draw.text((x + dx, y + dy), text, font=font, fill=col, anchor=anchor, stroke_width=width, stroke_fill=col)
    draw.text((x, y), text, font=font, fill=fill, anchor=anchor, stroke_width=width, stroke_fill=stroke)


def build_group(kokoro):
    # 底色：上方亮青藍，中段薄荷白，下方檸檬黃與粉紅
    base = gradient(W, H, [
        (0.00, (96, 214, 255)),
        (0.34, (170, 240, 255)),
        (0.58, (255, 250, 214)),
        (0.82, (255, 214, 236)),
        (1.00, (255, 176, 214)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 斜向彩色光帶
    bands = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bands)
    bd.polygon([(-80, 640), (W + 80, 240), (W + 80, 420), (-80, 830)], fill=(255, 255, 255, 88))
    bd.polygon([(-80, 880), (W + 80, 520), (W + 80, 590), (-80, 960)], fill=(255, 238, 120, 96))
    bd.polygon([(-80, 120), (W + 80, -160), (W + 80, -60), (-80, 230)], fill=(255, 150, 205, 70))
    canvas.alpha_composite(bands)

    # 六角形蜂巢紋（官方 MV 背景的蜂巢格）
    honey = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(honey)
    r = 104
    dx, dy = r * math.sqrt(3), r * 1.5
    rnd = random.Random(20261225)
    for row in range(-1, int(H / dy) + 2):
        for col in range(-1, int(W / dx) + 2):
            cx = col * dx + (dx / 2 if row % 2 else 0)
            cy = row * dy
            roll = rnd.random()
            if roll < 0.34:
                hexagon(hd, cx, cy, r * 0.92, outline=(255, 255, 255, 150), width=6)
            elif roll < 0.50:
                hexagon(hd, cx, cy, r * 0.92, fill=(255, 255, 255, 58))
            elif roll < 0.60:
                hexagon(hd, cx, cy, r * 0.92, fill=(130, 224, 255, 70))
    canvas.alpha_composite(honey.filter(ImageFilter.GaussianBlur(0.6)))

    # 角落的大圓形色塊
    blobs = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bld = ImageDraw.Draw(blobs)
    bld.ellipse((-180, -220, 420, 380), fill=(255, 236, 110, 130))
    bld.ellipse((1560, -260, 2140, 320), fill=(255, 140, 200, 120))
    bld.ellipse((-260, 780, 380, 1400), fill=(120, 224, 255, 120))
    canvas.alpha_composite(blobs.filter(ImageFilter.GaussianBlur(40)))

    # 右側角色背後的柔光
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((1010, 10, 1860, 1060), fill=(255, 255, 255, 190))
    gd.ellipse((1130, 60, 1740, 620), fill=(255, 248, 190, 150))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(80)))

    # 右側白色圓形舞台
    stage = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stage)
    sd.ellipse((1064, 62, 1840, 838), fill=(255, 255, 255, 150))
    sd.ellipse((1064, 62, 1840, 838), outline=(255, 255, 255, 230), width=10)
    sd.ellipse((1110, 108, 1794, 792), outline=(120, 210, 255, 150), width=5)
    canvas.alpha_composite(stage)

    # 角色：右側全身立繪，腳底站在畫面下緣
    scale = SPRITE_H / kokoro.height
    mw = int(round(kokoro.width * scale))
    mh = int(round(kokoro.height * scale))
    sprite = kokoro.resize((mw, mh), Image.LANCZOS)
    left = int(round(FOOT_X - mw / 2))
    top = int(round(FOOT_Y - mh))

    # 腳下陰影
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((FOOT_X - mw * 0.42, FOOT_Y - 40, FOOT_X + mw * 0.42, FOOT_Y + 12),
                                   fill=(60, 90, 150, 110))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))
    # 白色描邊襯底讓角色從背景跳出來
    rim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rim.paste((255, 255, 255, 255), (left, top), sprite.split()[3])
    canvas.alpha_composite(rim.filter(ImageFilter.GaussianBlur(9)))
    canvas.alpha_composite(sprite, (left, top))

    # 亮藍圓角外框（官方 MV 的藍框）
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle((26, 26, W - 26, H - 26), radius=54, outline=(47, 127, 216, 255), width=20)
    fd.rounded_rectangle((48, 48, W - 48, H - 48), radius=40, outline=(255, 255, 255, 235), width=6)
    canvas.alpha_composite(frame)

    # 左側文字
    blue = (27, 95, 192)
    deep = (16, 62, 140)
    pink = (255, 92, 158)
    white = (255, 255, 255)
    lemon = (255, 238, 120)
    cyan = (86, 214, 255)

    f_kicker = ImageFont.truetype(EN_FONT, 44)
    f_title = load_jp(168)
    f_title_s = load_jp(118)
    f_sub = load_jp(60)
    f_mid = load_jp(52)
    f_lyric = load_jp(48)
    f_en = ImageFont.truetype(EN_FONT, 74)
    f_icon = load_jp(40)

    text = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(text)

    # 上方粉紅膠囊：1st Original Song
    pill = (118, 92, 496, 160)
    td.rounded_rectangle(pill, radius=34, fill=pink + (255,), outline=white + (255,), width=5)
    td.text(((pill[0] + pill[2]) / 2, (pill[1] + pill[3]) / 2 - 2), '1st Original Song', font=f_kicker,
            fill=white, anchor='mm')

    # 標題「キラッとアイズ」：白字＋亮藍粗描邊＋藍色陰影
    stroked_text(td, (118, 176), 'キラッと', f_title, white, blue, 16, shadow=(9, 11, deep + (255,)))
    stroked_text(td, (118, 366), 'アイズ', f_title, lemon, blue, 16, shadow=(9, 11, deep + (255,)))
    # 標題右上的閃光
    star(td, 704, 236, 40, white, 4, 0.3)
    star(td, 760, 300, 22, pink, 4, 0.3)
    star(td, 604, 520, 26, cyan, 4, 0.3)

    # 副標
    stroked_text(td, (122, 556), '根羽清ココロ', f_sub, white, blue, 7)
    td.text((480, 568), '／ ロート製薬公式Vtuber', font=f_icon, fill=deep + (235,))
    # 英文名
    td.text((122, 630), 'NEBASEI COCORO', font=ImageFont.truetype(EN_FONT, 50), fill=blue + (235,))

    # 歌詞字卡（官方 MV 的亮藍外框白底卡）
    def lyric_card(y, jp, accent):
        box = (116, y, 116 + 760, y + 92)
        td.rounded_rectangle((box[0] + 8, box[1] + 10, box[2] + 8, box[3] + 10), radius=30, fill=deep + (70,))
        td.rounded_rectangle(box, radius=30, fill=white + (250,), outline=blue + (255,), width=6)
        td.ellipse((box[0] + 24, y + 26, box[0] + 64, y + 66), fill=accent + (255,))
        td.text((box[0] + 86, y + 46), jp, font=f_lyric, fill=deep + (255,), anchor='lm')

    lyric_card(726, 'キラキラ パチパチ ウルルル', (255, 92, 158))
    lyric_card(834, '推せ推せ いっせーのーせで合図', (47, 127, 216))
    lyric_card(942, 'ぱっちり瞳で Eye love you', (255, 170, 30))

    canvas.alpha_composite(text)

    # 角色周圍與畫面各處的閃光、愛心、蜂巢
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    rnd2 = random.Random(1225)
    for _ in range(34):
        x = rnd2.uniform(60, W - 60)
        y = rnd2.uniform(60, H - 60)
        if 100 < x < 940 and 150 < y < 1050:
            continue
        if left + 20 < x < left + mw - 20 and top + 20 < y < FOOT_Y - 20:
            continue
        r = rnd2.uniform(10, 30)
        col = rnd2.choice([white + (235,), lemon + (240,), pink + (235,), cyan + (235,)])
        if rnd2.random() < 0.78:
            star(dd, x, y, r, col, 4, 0.3)
        else:
            heart(dd, x, y, r * 0.8, col)
    # 角色身旁的固定閃光
    for x, y, r, col in [(1066, 168, 34, white), (1832, 300, 30, lemon), (1790, 780, 26, pink),
                         (1112, 846, 28, cyan), (1706, 96, 22, pink), (1010, 560, 20, white)]:
        star(dd, x, y, r, col + (245,), 4, 0.3)
    canvas.alpha_composite(deco)

    face = [int(round(left + HEAD[0] * scale)), int(round(top + HEAD[1] * scale))]
    return canvas.convert('RGB'), face


def build_cover():
    raw = Image.open(os.path.join(SRC, 'cover-max.jpg')).convert('RGB')
    s = raw.height
    left = 372
    raw.crop((left, 0, left + s, s)).resize((720, 720), Image.LANCZOS).save(
        os.path.join(REF, 'cover.jpg'), 'JPEG', quality=90, optimize=True)


def main():
    os.makedirs(REF, exist_ok=True)
    kokoro = Image.open(os.path.join(CAST, 'nebasei-0.png')).convert('RGBA')
    group, face = build_group(kokoro)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    build_cover()
    print('group.png faces:', json.dumps([face]))


if __name__ == '__main__':
    main()

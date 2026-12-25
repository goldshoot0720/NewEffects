#!/usr/bin/env python3
"""μ's「Music S.T.A.R.T!!」的主視覺與封面（角色切圖沿用 cast.json 的 mus 群）。

素材：assets/ref/music-start/src/ 的九張《ラブライブ！スクールアイドルフェスティバル2 MIRACLE LIVE!》
官方角色立繪（https://lovelive-sif2.bushimo.jp/member/us/honoka/ 等，2022 年 12 月公開，
透明背景 840×1200，膝上構圖）：
  01_honoka.png  高坂穂乃果
  02_eli.png     絢瀬絵里
  03_kotori.png  南ことり
  04_umi.png     園田海未
  05_rin.png     星空凛
  06_maki.png    西木野真姫（本曲中心成員）
  07_nozomi.png  東條希
  08_hanayo.png  小泉花陽
  09_nico.png    矢澤にこ
九張都是已擺好姿勢的完整立繪（intact）。角色卡司沿用 cast.json 的 `mus` 群
（與〈これからのSomeday〉共用同一組 μ's 立繪與頭像），本腳本不修改 cast.json。
頭部錨點是雙眼之間，寫在 CHARS 裡。

輸出：
  assets/ref/music-start/group.png    1920×1080 主視覺（晴空到粉黃的樂園舞台、星芒、彩旗與標題）
  assets/ref/music-start/cover.jpg    720×720 封面（使用者提供的單曲封面裁切）
  .zwork/music-start/cut/muse-0..8.png  本機暫存切圖（不進版本庫）

用法：python3 tools/cutout-muse.py
"""
import os
import math
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/music-start')
SRC = os.path.join(REF, 'src')
OUT = os.path.join(ROOT, '.zwork/music-start/cut')
W, H = 1920, 1080

JP_FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
EN_FONT = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'

# (原圖, 官方日文姓名, 主題色, 頭部錨點在原始圖上的位置)
CHARS = [
    ('01_honoka.png', '高坂穂乃果', '#f08a24', (415, 245)),
    ('02_eli.png', '絢瀬絵里', '#59b8e8', (415, 212)),
    ('03_kotori.png', '南ことり', '#b3b3b3', (420, 245)),
    ('04_umi.png', '園田海未', '#3f6fb8', (415, 255)),
    ('05_rin.png', '星空凛', '#f2c230', (415, 230)),
    ('06_maki.png', '西木野真姫', '#e23a55', (420, 245)),
    ('07_nozomi.png', '東條希', '#8f5cc0', (417, 250)),
    ('08_hanayo.png', '小泉花陽', '#6fbf62', (408, 265)),
    ('09_nico.png', '矢澤にこ', '#e8589a', (413, 245)),
]

# 主視覺 1920×1080：西木野真姫（主唱、本曲中心）置中放大，其餘八人左右對稱排開。
# 每格：(角色索引, 中心 x, 高度, 底部 y)
SLOTS = [
    (2, 160, 600, 1095),   # 左後：南ことり
    (0, 445, 630, 1100),   # 左後：高坂穂乃果
    (1, 1410, 640, 1105),  # 右後：絢瀬絵里
    (3, 1750, 600, 1095),  # 右後：園田海未
    (4, 320, 700, 1120),   # 左中：星空凛
    (7, 1575, 700, 1120),  # 右中：小泉花陽
    (6, 700, 740, 1140),   # 左前：東條希
    (8, 1225, 740, 1140),  # 右前：矢澤にこ
    (5, 960, 820, 1160),   # 中央：西木野真姫
]

TITLE = 'Music S.T.A.R.T!!'
TITLE_COLORS = ['#ff5f9e', '#ff9a3c', '#ffd23f', '#5fd38a', '#3fb6f0', '#8f7bff',
                '#ff5f9e', '#ff9a3c', '#ffd23f', '#5fd38a', '#3fb6f0', '#8f7bff',
                '#ff5f9e', '#ff9a3c', '#ffd23f', '#5fd38a']


def cut(path, face):
    """裁掉透明邊界並補留白，回傳 (影像, 原圖裁切位置, 頭部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    mask = arr[:, :, 3] >= 10
    ys, xs = np.nonzero(mask)
    if not len(ys):
        raise RuntimeError(f'找不到人物：{path}')
    min_x, max_x = int(xs.min()), int(xs.max())
    min_y, max_y = int(ys.min()), int(ys.max())
    h = max_y - min_y + 1
    pad = max(5, int(math.ceil(h * 0.009)))
    left, top = min_x - pad, min_y - pad
    w = max_x - min_x + 1 + 2 * pad
    out_h = h + 2 * pad

    out = np.zeros((out_h, w, 4), dtype=np.uint8)
    out[pad:pad + h, pad:pad + w - 2 * pad] = arr[min_y:max_y + 1, min_x:max_x + 1]
    head = (face[0] - left, face[1] - top)
    return Image.fromarray(out), (left, top), head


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


def star(d, x, y, r, fill, points=5, inner=0.44):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * inner
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def sparkle(d, x, y, r, fill, points=4, inner=0.3):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * inner
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def load_jp(size, bold=True):
    for idx in ((1, 0) if bold else (0, 1)):
        try:
            return ImageFont.truetype(JP_FONT, size, index=idx)
        except Exception:
            continue
    return ImageFont.truetype(JP_FONT, size)


def build_group(images, heads):
    # 晴空藍→櫻粉→檸檬黃的樂園日光漸層
    base = gradient(W, H, [
        (0.0, (46, 164, 240)),
        (0.34, (120, 208, 252)),
        (0.62, (255, 196, 226)),
        (0.84, (255, 226, 172)),
        (1.0, (255, 244, 200)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 放射狀日光（白與淡黃相間）
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    cx, cy = 960, 330
    n = 26
    for i in range(n):
        a0 = i * math.tau / n
        a1 = a0 + math.tau / n * 0.46
        col = (255, 255, 255, 58) if i % 2 == 0 else (255, 244, 180, 52)
        pts = [(cx, cy), (cx + math.cos(a0) * 2400, cy + math.sin(a0) * 2400),
               (cx + math.cos(a1) * 2400, cy + math.sin(a1) * 2400)]
        rd.polygon(pts, fill=col)
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(3)))

    # 中央大光暈，人物背後提亮
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((300, 120, 1620, 1260), fill=(255, 250, 214, 150))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(130)))

    # 下方半色調圓點（粉紅與白），呼應偶像應援扇
    dots = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    rnd = random.Random(20131127)
    for gy in range(0, 7):
        for gx in range(0, 25):
            x = 30 + gx * 82 + (41 if gy % 2 else 0)
            y = 800 + gy * 46
            r = 5 + gy * 1.6
            dd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, 70 + gy * 10))
    canvas.alpha_composite(dots)

    # 頂端彩旗（μ's 九人代表色）
    flags = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(flags)
    colors = ['#f08a24', '#59b8e8', '#b3b3b3', '#3f6fb8', '#f2c230', '#e23a55', '#8f5cc0', '#6fbf62', '#e8589a']
    fd.line((0, 26, W, 26), fill=(255, 255, 255, 200), width=5)
    step = 96
    for i, x in enumerate(range(-30, W + 60, step)):
        col = colors[i % len(colors)]
        fd.polygon([(x, 28), (x + 76, 28), (x + 38, 108)], fill=col)
        fd.line((x, 28, x + 38, 108), fill=(255, 255, 255, 150), width=3)
        fd.line((x + 76, 28, x + 38, 108), fill=(255, 255, 255, 150), width=3)
    canvas.alpha_composite(flags)

    # 標題「Music S.T.A.R.T!!」：白邊＋彩色陰影＋逐字上色
    title_font = ImageFont.truetype(EN_FONT, 168)
    tlayer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(tlayer)
    text = TITLE
    widths = [td.textlength(ch, font=title_font) for ch in text]
    total = sum(widths)
    x = (W - total) / 2
    ty = 96
    # 底色描邊（先畫粗白邊與藍紫投影）
    for ch, wch in zip(text, widths):
        td.text((x + 5, ty + 9), ch, font=title_font, fill=(28, 58, 128, 120), stroke_width=16, stroke_fill=(28, 58, 128, 120))
        td.text((x, ty), ch, font=title_font, fill=(255, 255, 255, 255), stroke_width=16, stroke_fill=(255, 255, 255, 255))
        x += wch
    canvas.alpha_composite(tlayer)
    x = (W - total) / 2
    for k, (ch, wch) in enumerate(zip(text, widths)):
        col = TITLE_COLORS[k % len(TITLE_COLORS)]
        td2 = ImageDraw.Draw(canvas)
        td2.text((x, ty), ch, font=title_font, fill=col, stroke_width=5, stroke_fill=(255, 255, 255, 255))
        x += wch

    # 副標：μ's 徽章與歌曲開頭
    sub_font = load_jp(44, True)
    badge = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(badge)
    label = "μ's  ·  Welcome song! ひとつになる心"
    tw = bd.textlength(label, font=sub_font)
    bx0, bx1 = (W - tw) / 2 - 46, (W + tw) / 2 + 46
    bd.rounded_rectangle((bx0, 286, bx1, 360), radius=37, fill=(255, 255, 255, 228), outline=(255, 120, 170, 255), width=5)
    bd.text(((W - tw) / 2, 298), label, font=sub_font, fill=(232, 58, 122, 255))
    canvas.alpha_composite(badge)

    # 人物：先畫後排，再畫前排，主唱最後
    faces = [None] * len(images)
    order = [2, 0, 1, 3, 4, 7, 6, 8, 5]
    slot_of = {s[0]: s for s in SLOTS}
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    for idx in order:
        _, x, h, base_y = slot_of[idx]
        shd.ellipse((x - h * 0.16, base_y - 26, x + h * 0.16, base_y + 14), fill=(40, 70, 140, 70))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(16)))

    for idx in order:
        _, x, h, base_y = slot_of[idx]
        img, head = images[idx], heads[idx]
        scale = h / img.height
        dw, dh = int(round(img.width * scale)), h
        dx = int(round(x - dw / 2))
        dy = int(round(base_y - dh))
        sprite = img.resize((dw, dh), Image.LANCZOS)
        canvas.alpha_composite(sprite, (dx, dy))
        faces[idx] = [int(round(dx + head[0] * scale)), int(round(dy + head[1] * scale))]

    # 前景：星芒、五角星與彩帶紙屑
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    decd = ImageDraw.Draw(deco)
    for _ in range(40):
        x, y = rnd.uniform(30, W - 30), rnd.uniform(140, 1040)
        if 240 < x < 1680 and y > 330:
            continue
        if rnd.random() < 0.5:
            sparkle(decd, x, y, rnd.uniform(10, 24), rnd.choice([(255, 255, 255, 220), (255, 246, 170, 230), (255, 150, 190, 220)]))
        else:
            star(decd, x, y, rnd.uniform(9, 18), rnd.choice([(255, 226, 96, 235), (255, 255, 255, 220), (120, 210, 255, 220)]))
    for _ in range(70):
        x, y = rnd.uniform(0, W), rnd.uniform(120, H)
        if 260 < x < 1660 and y > 350:
            continue
        s = rnd.uniform(5, 11)
        ang = rnd.uniform(0, math.pi)
        dx, dy = math.cos(ang) * s * 1.8, math.sin(ang) * s
        col = rnd.choice([(255, 110, 160, 230), (70, 180, 245, 230), (255, 214, 70, 235), (110, 210, 150, 230), (160, 130, 250, 230)])
        decd.polygon([(x - dx, y - dy), (x + dx, y + dy), (x + dx * 0.4 - dy * 0.5, y + dy * 0.4 + dx * 0.5),
                      (x - dx * 0.4 - dy * 0.5, y - dy * 0.4 + dx * 0.5)], fill=col)
    canvas.alpha_composite(deco)

    # 細白框
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd2 = ImageDraw.Draw(frame)
    fd2.rounded_rectangle((16, 16, W - 16, H - 16), radius=44, outline=(255, 255, 255, 220), width=10)
    fd2.rounded_rectangle((38, 38, W - 38, H - 38), radius=28, outline=(255, 126, 176, 190), width=4)
    canvas.alpha_composite(frame)

    return canvas.convert('RGB'), faces


def build_cover():
    """使用者提供的單曲封面截圖（720×720，上下白邊 50px）置中裁成正方形。"""
    raw = Image.open(os.path.join(REF, 'cover-src.jpg')).convert('RGB')
    art = raw.crop((0, 50, 720, 670))  # 720×620 封面圖
    side = art.height
    left = (art.width - side) // 2
    square = art.crop((left, 0, left + side, side)).resize((720, 720), Image.LANCZOS)
    square.save(os.path.join(REF, 'cover.jpg'), 'JPEG', quality=90, optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(REF, exist_ok=True)
    images, heads = [], []
    for idx, (src, name, color, face) in enumerate(CHARS):
        img, (left, top), head = cut(os.path.join(SRC, src), face)
        out_name = f'muse-{idx}.png'
        img.save(os.path.join(OUT, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        print(f'{out_name}: {img.width}x{img.height} head=({head[0]},{head[1]}) {name}')

    group, faces = build_group(images, heads)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    build_cover()
    print('group.png faces:', faces)


if __name__ == '__main__':
    main()

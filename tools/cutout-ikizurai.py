#!/usr/bin/env python3
"""Dou-Da？ DOING！ / いきづらい部！ 的角色切圖、cast.json 註冊與主視覺。

素材：assets/ref/ikizurai/src/ 的十張官方全身立繪（https://www.lovelive-anime.jp/lovehigh/）：
  01_polka.png   高橋ポルカ
  02_mai.png     麻布麻衣
  03_akira.png   五桐 玲
  04_hanabi.png  駒形花火
  05_miracle.png 金澤奇跡
  06_noriko.png  調布のりこ
  07_yukuri.png  春宮ゆくり
  08_aurora.png  此花輝夜
  09_midori.png  山田真緑
  10_shion.png   佐々木翔音
十張都是已擺好姿勢的完整立繪（intact），順序照官方角色頁 1–10。

輸出：
  assets/ref/cast/ikizurai-0..9.png   透明全身切圖（intact）
  assets/ref/cast/portraits.webp      追加 96×96 頭像（接在圖集末尾）
  assets/ref/cast/cast.json           登錄 ikizurai 群
  assets/ref/dou-da-doing/group.png   1920×1080 主視覺（藍天金框舞台）
  assets/ref/dou-da-doing/cover.jpg   播放器封面（官方 MV 縮圖裁切）

用法：python3 tools/cutout-ikizurai.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/dou-da-doing')
SRC = os.path.join(ROOT, 'assets/ref/ikizurai/src')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
PORTRAITS = os.path.join(OUT, 'portraits.webp')
PORTRAIT_SIZE = 96

# (原圖, 官方日文姓名, 主題色, 頭部錨點在原始 800×1140 圖上的位置)
CHARS = [
    ('01_polka.png', '高橋ポルカ', '#f58b3c', (447, 211)),
    ('02_mai.png', '麻布麻衣', '#3a4f9a', (419, 218)),
    ('03_akira.png', '五桐 玲', '#b8446a', (362, 202)),
    ('04_hanabi.png', '駒形花火', '#2f3b78', (389, 215)),
    ('05_miracle.png', '金澤奇跡', '#f06fa4', (408, 246)),
    ('06_noriko.png', '調布のりこ', '#7a5bb5', (379, 243)),
    ('07_yukuri.png', '春宮ゆくり', '#c98a5a', (410, 198)),
    ('08_aurora.png', '此花輝夜', '#e8b93c', (404, 210)),
    ('09_midori.png', '山田真緑', '#2f9a6e', (378, 180)),
    ('10_shion.png', '佐々木翔音', '#d76a86', (386, 162)),
]

# 主視覺 1920×1080：上下兩排各五人，主唱高橋ポルカ置於下排中央。
# 每格：(角色索引, 中心 x, 身高, 鞋底 y)
SLOTS = [
    (6, 230, 470, 530),   # 上排：春宮ゆくり
    (2, 595, 470, 530),   # 上排：五桐 玲
    (7, 960, 480, 536),   # 上排：此花輝夜
    (9, 1325, 470, 530),  # 上排：佐々木翔音
    (5, 1690, 470, 530),  # 上排：調布のりこ
    (1, 230, 510, 1052),  # 下排：麻布麻衣
    (3, 595, 510, 1052),  # 下排：駒形花火
    (0, 960, 540, 1060),  # 下排中央：高橋ポルカ（主唱）
    (4, 1325, 510, 1052), # 下排：金澤奇跡
    (8, 1690, 510, 1052), # 下排：山田真緑
]

W, H = 1920, 1080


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


def star(d, x, y, r, fill, points=4):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.32
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def cloud(d, bx, by, s, alpha=215):
    for k, (ox, oy, rr) in enumerate([(-95, 14, 42), (-46, -10, 60), (18, -24, 70),
                                      (84, -6, 54), (136, 16, 38), (8, 22, 52),
                                      (-140, 24, 30)]):
        d.ellipse((bx + ox * s - rr * s, by + oy * s - rr * s,
                   bx + ox * s + rr * s, by + oy * s + rr * s),
                  fill=(255, 255, 255, alpha if k < 5 else alpha - 35))


def build_group(images, heads):
    # 明亮藍天：頂部湛藍，往舞台方向轉為淺天藍與暖白
    sky = gradient(W, H, [
        (0.0, (8, 86, 196)),
        (0.30, (36, 142, 232)),
        (0.58, (118, 200, 248)),
        (0.78, (214, 240, 255)),
        (1.0, (255, 247, 228)),
    ])
    canvas = Image.fromarray(sky.astype(np.uint8), 'RGB').convert('RGBA')

    # 中央舞台後方的暖白光暈
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((960 - 620, 470 - 560, 960 + 620, 470 + 560), fill=(255, 250, 214, 120))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(150)))

    # 放射狀光束
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    cx, cy = 960, 430
    for i in range(24):
        a0 = i * math.tau / 24 + 0.05
        a1 = a0 + 0.035
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 1900, cy + math.sin(a0) * 1900),
                    (cx + math.cos(a1) * 1900, cy + math.sin(a1) * 1900)], fill=(255, 252, 222, 26))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(8)))

    # 蓬鬆白雲
    clouds = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(clouds)
    for bx, by, s in [(250, 170, 1.15), (760, 105, 0.8), (1340, 140, 0.95),
                      (1720, 215, 1.1), (520, 330, 0.62), (1480, 350, 0.66)]:
        cloud(cd, bx, by, s)
    canvas.alpha_composite(clouds.filter(ImageFilter.GaussianBlur(2.2)))

    # 金色舞台拱框：雙層圓環、兩側捲草與頂端寶石（呼應 MV 的金色舞台）
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    gold, gold_d, gold_l = (214, 158, 54, 235), (150, 98, 26, 230), (255, 230, 150, 235)
    # 外圈
    for r, col, wd in [(500, gold_d, 26), (500, gold, 16), (486, gold_l, 4)]:
        fd.ellipse((cx - r, cy - r - 30, cx + r, cy + r - 30), outline=col, width=wd)
    # 內圈
    for r, col, wd in [(432, gold_d, 14), (432, gold, 8)]:
        fd.ellipse((cx - r, cy - r - 30, cx + r, cy + r - 30), outline=col, width=wd)
    # 圓環上的刻度裝飾
    for i in range(36):
        a = i * math.tau / 36
        px, py = cx + math.cos(a) * 466, cy - 30 + math.sin(a) * 466
        fd.ellipse((px - 7, py - 7, px + 7, py + 7), fill=gold_l)
    # 頂端寶石
    gx, gy = cx, cy - 30 - 500
    fd.ellipse((gx - 34, gy - 34, gx + 34, gy + 34), fill=(150, 98, 26, 240))
    fd.ellipse((gx - 26, gy - 26, gx + 26, gy + 26), fill=(255, 232, 150, 250))
    fd.ellipse((gx - 13, gy - 13, gx + 13, gy + 13), fill=(88, 214, 236, 250))
    fd.ellipse((gx - 5, gy - 9, gx + 1, gy - 2), fill=(255, 255, 255, 230))
    # 兩側捲草
    for side in (-1, 1):
        bx = cx + side * 500
        for k, (r, oy) in enumerate([(74, -170), (54, -40), (70, 110), (46, 240)]):
            ex = bx + side * 36
            fd.arc((ex - r, cy + oy - r, ex + r, cy + oy + r),
                   0 if side < 0 else 180, 250 if side < 0 else 430, fill=gold, width=16)
            fd.arc((ex - r + 10, cy + oy - r + 10, ex + r - 10, cy + oy + r - 10),
                   20 if side < 0 else 200, 240 if side < 0 else 420, fill=gold_l, width=4)
    # 圓環底部垂飾
    for side in (-1, 1):
        ex = cx + side * 120
        fd.line((ex, cy - 30 + 500, ex, cy - 30 + 548), fill=gold, width=8)
        fd.ellipse((ex - 15, cy - 30 + 544, ex + 15, cy - 30 + 574), fill=gold)
    canvas.alpha_composite(frame.filter(ImageFilter.GaussianBlur(0.6)))

    # 舞台地板：暖白至淡金，帶透視光澤
    floor = gradient(W, H - 860, [
        (0.0, (255, 250, 235)),
        (0.45, (255, 240, 208)),
        (1.0, (242, 214, 164)),
    ])
    floor_img = Image.fromarray(floor.astype(np.uint8), 'RGB').convert('RGBA')
    mask = Image.new('L', (W, H), 0)
    md = ImageDraw.Draw(mask)
    md.rectangle((0, 860, W, H), fill=255)
    canvas.paste(floor_img, (0, 860), mask.crop((0, 860, W, H)))
    shine = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shine)
    sd.ellipse((960 - 760, 900, 960 + 760, 1150), fill=(255, 252, 236, 150))
    canvas.alpha_composite(shine.filter(ImageFilter.GaussianBlur(60)))
    # 地板與天空交界的金色細線
    line = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(line)
    ld.line((0, 860, W, 860), fill=(226, 182, 92, 180), width=4)
    ld.line((0, 872, W, 872), fill=(255, 246, 214, 160), width=2)
    canvas.alpha_composite(line)

    # 飄落的彩紙與閃光
    spark = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    spd = ImageDraw.Draw(spark)
    rnd = random.Random(20260610)
    for _ in range(46):
        x, y = rnd.uniform(40, W - 40), rnd.uniform(30, 840)
        star(spd, x, y, rnd.choice([6, 9, 13]), (255, 255, 255, rnd.randint(120, 220)), 4)
    for _ in range(26):
        x, y = rnd.uniform(40, W - 40), rnd.uniform(40, 800)
        star(spd, x, y, rnd.choice([5, 8, 11]), (255, 240, 170, rnd.randint(120, 210)), 4)
    confetti = [(255, 120, 160), (255, 208, 84), (96, 206, 240), (150, 226, 150), (190, 150, 240)]
    for _ in range(70):
        x, y = rnd.uniform(30, W - 30), rnd.uniform(30, 900)
        w, h = rnd.uniform(6, 13), rnd.uniform(3, 7)
        ang = rnd.uniform(0, math.pi)
        col = rnd.choice(confetti) + (rnd.randint(120, 200),)
        pts = [(x + math.cos(ang) * w - math.sin(ang) * h, y + math.sin(ang) * w + math.cos(ang) * h),
               (x - math.cos(ang) * w - math.sin(ang) * h, y - math.sin(ang) * w + math.cos(ang) * h),
               (x - math.cos(ang) * w + math.sin(ang) * h, y - math.sin(ang) * w - math.cos(ang) * h),
               (x + math.cos(ang) * w + math.sin(ang) * h, y + math.sin(ang) * w - math.cos(ang) * h)]
        spd.polygon(pts, fill=col)
    canvas.alpha_composite(spark)

    # 上排腳下的金色二階舞台，讓兩排人物都站在同一個舞台上
    riser = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rld = ImageDraw.Draw(riser)
    rld.rounded_rectangle((40, 512, W - 40, 610), radius=46, fill=(255, 248, 230, 150))
    rld.rounded_rectangle((40, 512, W - 40, 548), radius=40, fill=(255, 236, 190, 190))
    rld.line((86, 512, W - 86, 512), fill=(255, 246, 214, 235), width=4)
    rld.line((60, 546, W - 60, 546), fill=(224, 178, 90, 170), width=3)
    canvas.alpha_composite(riser.filter(ImageFilter.GaussianBlur(3)))

    # 鞋底柔和陰影（上排落在二階舞台，下排落在主舞台地板）
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shadow)
    for idx, x, h, base in SLOTS:
        tone = (176, 132, 66, 96) if base < 700 else (150, 104, 42, 110)
        shd.ellipse((x - h * 0.2, base - 16, x + h * 0.2, base + 22), fill=tone)
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(12)))

    faces = [None] * len(images)
    for idx, x, h, base in SLOTS:
        img, head = images[idx], heads[idx]
        scale = h / img.height
        dw, dh = int(round(img.width * scale)), h
        dx = int(round(x - dw / 2))
        dy = int(round(base - dh))
        sprite = img.resize((dw, dh), Image.LANCZOS)
        canvas.alpha_composite(sprite, (dx, dy))
        faces[idx] = [int(round(dx + head[0] * scale)), int(round(dy + head[1] * scale))]

    # 舞台最前景的微光薄霧
    mist = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    md2 = ImageDraw.Draw(mist)
    md2.rectangle((0, 1010, W, H), fill=(255, 250, 236, 70))
    canvas.alpha_composite(mist.filter(ImageFilter.GaussianBlur(40)))

    return canvas.convert('RGB'), faces


def append_portraits(images, heads, start_index):
    """把 96×96 頭像接在 portraits.webp 末尾，回傳各角色使用的索引。"""
    atlas = Image.open(PORTRAITS).convert('RGBA')
    cell = PORTRAIT_SIZE
    cols = atlas.width // cell
    old_rows = atlas.height // cell
    total = start_index + len(images)
    rows = max(old_rows, (total + cols - 1) // cols)
    out = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0))
    out.paste(atlas, (0, 0))
    for k, (img, head) in enumerate(zip(images, heads)):
        idx = start_index + k
        cx, cy = head
        size = min(img.width, int(round(img.height * 0.25)))
        left = max(0, min(img.width - size, int(round(cx - size * 0.5))))
        top = max(0, min(img.height - size, int(round(cy - size * 0.42))))
        crop = img.crop((left, top, left + size, top + size)).resize((cell, cell), Image.LANCZOS)
        out.paste(crop, ((idx % cols) * cell, (idx // cols) * cell))
    out.save(PORTRAITS, 'WEBP', quality=92, method=6)
    return list(range(start_index, start_index + len(images)))


def build_cover():
    """官方 MV 縮圖（1280×720）裁去外圍藍框，存成播放器封面。"""
    raw = Image.open(os.path.join(REF, 'cover-raw.jpg')).convert('RGB')
    w, h = raw.size
    pad_x, pad_y = int(w * 0.012), int(h * 0.02)
    cover = raw.crop((pad_x, pad_y, w - pad_x, h - pad_y)).resize((1280, 720), Image.LANCZOS)
    cover.save(os.path.join(REF, 'cover.jpg'), 'JPEG', quality=90, optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    images, heads, entries = [], [], []
    for idx, (src, name, color, face) in enumerate(CHARS):
        img, (left, top), head = cut(os.path.join(SRC, src), face)
        out_name = f'ikizurai-{idx}.png'
        img.save(os.path.join(OUT, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        entries.append({
            'name': name, 'sheet': f'ikizurai/src/{src}', 'file': out_name,
            'intact': True, 'w': img.width, 'h': img.height,
            'headX': head[0], 'headY': head[1], 'source': [left, top],
            'color': color,
        })
        print(f'{out_name}: {img.width}x{img.height} head=({head[0]},{head[1]}) {name}')

    group, faces = build_group(images, heads)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    build_cover()
    print('group.png faces:', faces)

    cast = json.load(open(MANIFEST, encoding='utf-8'))
    existing = cast.get('ikizurai') or []
    if existing and all('portrait' in e for e in existing):
        for e, old in zip(entries, existing):
            e['portrait'] = old['portrait']
    else:
        used = [e.get('portrait', -1) for group_entries in cast.values() for e in group_entries]
        start = max(used) + 1 if used else 0
        idxs = append_portraits(images, heads, start)
        for e, idx in zip(entries, idxs):
            e['portrait'] = idx
        print('portraits appended at', idxs[0], '..', idxs[-1])

    cast['ikizurai'] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('cast.json updated: ikizurai x', len(entries))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""μ's「これからのSomeday」的角色切圖、cast.json 註冊與主視覺。

素材：
  assets/ref/korekara-no-someday/src/{honoka,eli,kotori,umi,rin,maki,nozomi,hanayo,nico}.png
      Love Live! School Idol Festival 官方透明立繪（學生服／これからのSomeday，卡片 430–438，
      依 μ's 官方順序：高坂穂乃果、絢瀬絵里、南ことり、園田海未、星空凛、西木野真姫、
      東條希、小泉花陽、矢澤にこ），已自帶透明背景與姿勢。
  assets/ref/korekara-no-someday/cover-src.jpg
      使用者提供的單曲封面（720×720，μ's 女僕裝九人合圖）。

輸出：
  assets/ref/cast/mus-0..8.png        透明立繪切圖（intact，四周留白）
  assets/ref/cast/portraits.webp      追加 96×96 頭像（接在圖集末尾）
  assets/ref/cast/cast.json           登錄 mus 群（9 人）
  assets/ref/korekara-no-someday/group.png   1920×1080 主視覺（天空藍放射、校園格紋與標題）
  assets/ref/korekara-no-someday/cover.jpg   720×720 封面

用法：python3 tools/build-korekara-no-someday-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/korekara-no-someday')
SRC = os.path.join(REF, 'src')
MANIFEST = os.path.join(CAST, 'cast.json')
PORTRAITS = os.path.join(CAST, 'portraits.webp')
PORTRAIT_SIZE = 96
W, H = 1920, 1080

JP_FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
EN_FONT = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'

GROUP = 'mus'

# (原圖, 官方名義, 成員色, 臉部中心在 src 圖上的位置)
CHARS = [
    ('honoka.png', '高坂穂乃果', '#f08300', (469, 323)),
    ('eli.png', '絢瀬絵里', '#6fc3e8', (532, 334)),
    ('kotori.png', '南ことり', '#a9b0b8', (521, 365)),
    ('umi.png', '園田海未', '#1f4e9c', (518, 348)),
    ('rin.png', '星空凛', '#f5c400', (496, 339)),
    ('maki.png', '西木野真姫', '#d71940', (482, 353)),
    ('nozomi.png', '東條希', '#7e3f9e', (508, 357)),
    ('hanayo.png', '小泉花陽', '#22a35a', (472, 336)),
    ('nico.png', '矢澤にこ', '#f05a9e', (509, 359)),
]

# 主視覺 1920×1080：後排五人、前排四人，中央穂乃果。底部貼齊畫布下緣。
# (角色索引, 中心 x, 身高, 底部 y)
SLOTS = [
    # 後排（先畫）
    (1, 300, 560, 905),    # 絵里
    (6, 640, 560, 880),    # 希
    (5, 960, 580, 862),    # 真姫
    (7, 1280, 560, 885),   # 花陽
    (8, 1620, 560, 905),   # にこ
    # 前排（後畫，遮住後排下半身）
    (2, 345, 700, 1120),   # ことり
    (0, 790, 720, 1130),   # 穂乃果（中央偏左）
    (3, 1130, 700, 1120),  # 海未
    (4, 1560, 700, 1120),  # 凛
]


def trim(path, face):
    """依 alpha 裁掉透明邊界並補留白，回傳 (影像, 來源裁切位置, 頭部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    ys, xs = np.nonzero(arr[:, :, 3] >= 10)
    if not len(ys):
        raise RuntimeError(f'找不到人物：{path}')
    min_x, max_x, min_y, max_y = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    h = max_y - min_y + 1
    pad = max(6, int(math.ceil(h * 0.012)))
    w = max_x - min_x + 1 + 2 * pad
    out_h = h + 2 * pad
    out = np.zeros((out_h, w, 4), dtype=np.uint8)
    out[pad:pad + h, pad:pad + (max_x - min_x + 1)] = arr[min_y:max_y + 1, min_x:max_x + 1]
    head = (face[0] - (min_x - pad), face[1] - (min_y - pad))
    return Image.fromarray(out), (min_x - pad, min_y - pad), head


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


def star4(d, x, y, r, fill, points=4, inner=0.32):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * inner
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def note(d, x, y, s, fill):
    """簡單的音符記號。"""
    d.ellipse((x - s * 0.42, y - s * 0.30, x + s * 0.42, y + s * 0.30), fill=fill)
    d.line((x + s * 0.34, y - s * 0.10, x + s * 0.34, y - s * 1.5), fill=fill, width=max(3, int(s * 0.16)))
    d.polygon([(x + s * 0.34, y - s * 1.5), (x + s * 1.05, y - s * 1.2),
               (x + s * 1.05, y - s * 0.82), (x + s * 0.34, y - s * 1.12)], fill=fill)


def build_group(images, heads):
    # 天空藍到暖白的晴天漸層
    base = gradient(W, H, [
        (0.00, (126, 200, 246)),
        (0.30, (176, 226, 252)),
        (0.58, (228, 245, 255)),
        (0.80, (255, 250, 236)),
        (1.00, (255, 236, 214)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 中央放射狀光芒（白與檸檬黃相間）
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    cx, cy = 960, 420
    for i in range(32):
        a0 = i * math.tau / 32 + 0.02
        a1 = a0 + 0.05
        col = (255, 255, 255, 104) if i % 2 else (255, 232, 140, 72)
        rd.polygon([(cx, cy), (cx + math.cos(a0) * 2200, cy + math.sin(a0) * 2200),
                    (cx + math.cos(a1) * 2200, cy + math.sin(a1) * 2200)], fill=col)
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(4)))

    # 斜向校園格紋（藍白格，呼應制服裙子）
    plaid = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(plaid)
    for k in range(-H, W + H, 64):
        pd.line((k, 0, k + H, H), fill=(255, 255, 255, 46), width=14)
        pd.line((k + 32, 0, k + 32 + H, H), fill=(88, 150, 222, 34), width=6)
    for gy in range(0, H, 96):
        pd.line((0, gy, W, gy), fill=(255, 255, 255, 40), width=8)
        pd.line((0, gy + 48, W, gy + 48), fill=(88, 150, 222, 26), width=4)
    canvas.alpha_composite(plaid)

    # 中央柔白光暈，襯出九人
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd2 = ImageDraw.Draw(glow)
    gd2.ellipse((220, 180, 1700, 1140), fill=(255, 255, 255, 160))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(150)))

    # 標題「これからのSomeday」：白色粗描邊＋深藍字，略為傾斜
    title_layer = Image.new('RGBA', (1560, 300), (0, 0, 0, 0))
    td = ImageDraw.Draw(title_layer)
    title_font = ImageFont.truetype(JP_FONT, 128)
    text = 'これからのSomeday'
    for ox, oy in [(-7, 9), (0, 0)]:
        bbox = td.textbbox((0, 0), text, font=title_font, stroke_width=20)
        tw = bbox[2] - bbox[0]
        x = (1560 - tw) / 2 - bbox[0] + ox
        y = 40 - bbox[1] + oy
        if (ox, oy) == (-7, 9):
            td.text((x, y), text, font=title_font, fill=(64, 128, 208, 150), stroke_width=20, stroke_fill=(64, 128, 208, 150))
        else:
            td.text((x, y), text, font=title_font, fill=(31, 61, 140, 255), stroke_width=20, stroke_fill=(255, 255, 255, 255))
    title_layer = title_layer.rotate(-2.5, resample=Image.BICUBIC, expand=True)
    canvas.alpha_composite(title_layer, (960 - title_layer.width // 2, -6))

    # 副標：μ's 與單曲名
    sub_font = ImageFont.truetype(JP_FONT, 42)
    sub = Image.new('RGBA', (1300, 84), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sub)
    sub_text = "μ's ／ Wonder zone"
    bbox = sd.textbbox((0, 0), sub_text, font=sub_font, stroke_width=6)
    sd.text(((1300 - (bbox[2] - bbox[0])) / 2 - bbox[0], 16 - bbox[1]), sub_text, font=sub_font,
            fill=(214, 62, 108, 255), stroke_width=6, stroke_fill=(255, 255, 255, 255))
    canvas.alpha_composite(sub, (960 - 650, 208))

    # 角色：後排先、前排後；底部貼齊各自的 y，中央人物加柔光
    faces = [None] * len(images)
    for idx, x, height, foot in SLOTS:
        img = images[idx]
        scale = height / img.height
        dw, dh = int(round(img.width * scale)), height
        left = int(round(x - dw / 2))
        top = int(round(foot - dh))
        halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(halo).ellipse((left + dw * 0.10, top + dh * 0.05, left + dw * 0.90, top + dh * 0.95),
                                     fill=(255, 255, 255, 118))
        canvas.alpha_composite(halo.filter(ImageFilter.GaussianBlur(44)))
        canvas.alpha_composite(img.resize((dw, dh), Image.LANCZOS), (left, top))
        faces[idx] = [int(round(left + heads[idx][0] * scale)), int(round(top + heads[idx][1] * scale))]

    # 裝飾：四角星、音符、圓點與彩紙
    rng = random.Random(20261225)
    deco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    for x, y, r, col in [(92, 330, 30, (255, 255, 255)), (1848, 356, 34, (255, 255, 255)),
                         (176, 150, 20, (255, 224, 120)), (1746, 132, 22, (255, 224, 120)),
                         (960, 250, 16, (255, 255, 255))]:
        star4(dd, x, y, r, col + (228,))
    for x, y, s, col in [(132, 560, 42, (31, 61, 140)), (1802, 600, 44, (214, 62, 108)),
                         (486, 250, 30, (255, 255, 255)), (1452, 236, 30, (255, 255, 255))]:
        note(dd, x, y, s, col + (210,))
    for _ in range(54):
        x, y = rng.uniform(40, W - 40), rng.uniform(50, H - 50)
        if 250 < x < 1670 and 300 < y < 1000:
            continue
        kind = rng.random()
        if kind < 0.45:
            star4(dd, x, y, rng.uniform(9, 22), (255, 255, 255, rng.randrange(180, 245)))
        elif kind < 0.75:
            r = rng.uniform(5, 11)
            col = rng.choice([(255, 210, 90), (126, 200, 246), (255, 140, 178), (96, 196, 150)])
            dd.ellipse((x - r, y - r, x + r, y + r), fill=col + (rng.randrange(150, 225),))
        else:
            s = rng.uniform(10, 20)
            col = rng.choice([(255, 214, 120), (150, 214, 246), (255, 170, 200)])
            pts = [(x + math.cos(a) * s, y + math.sin(a) * s) for a in (rng.uniform(0, 2), rng.uniform(2, 4), rng.uniform(4, 6))]
            dd.polygon(pts, outline=col + (210,), width=4)
    canvas.alpha_composite(deco)

    # 深藍圓角外框（呼應制服西裝外套）
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fr = ImageDraw.Draw(frame)
    fr.rounded_rectangle((14, 14, W - 14, H - 14), radius=52, outline=(31, 61, 140, 255), width=26)
    fr.rounded_rectangle((46, 46, W - 46, H - 46), radius=30, outline=(255, 255, 255, 235), width=8)
    canvas.alpha_composite(frame)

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
    """單曲封面置中裁成 720×720。"""
    raw = Image.open(os.path.join(REF, 'cover-src.jpg')).convert('RGB')
    s = min(raw.size)
    left = (raw.width - s) // 2
    top = (raw.height - s) // 2
    raw.crop((left, top, left + s, top + s)).resize((720, 720), Image.LANCZOS).save(
        os.path.join(REF, 'cover.jpg'), 'JPEG', quality=90, optimize=True)


def main():
    os.makedirs(CAST, exist_ok=True)
    images, heads, entries = [], [], []
    for idx, (src, name, color, face) in enumerate(CHARS):
        img, (left, top), head = trim(os.path.join(SRC, src), face)
        out_name = f'{GROUP}-{idx}.png'
        img.save(os.path.join(CAST, out_name), optimize=True)
        images.append(img)
        heads.append(head)
        entries.append({
            'name': name, 'sheet': f'korekara-no-someday/src/{src}', 'file': out_name,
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
    existing = cast.get(GROUP) or []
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

    cast[GROUP] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'cast.json updated: {GROUP} x {len(entries)}')


if __name__ == '__main__':
    main()

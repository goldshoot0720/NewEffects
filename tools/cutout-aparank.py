#!/usr/bin/env python3
"""TVアニメ『Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。』（エパリダ）官方立繪切成角色圖，並登錄進 cast.json。

素材：assets/ref/aparank/<slug>-full.png
  官方角色頁（https://www.arank-party-ridatsu-official.com/character/）的全身立繪，
  原圖自帶 alpha。下載方式見 tools/fetch-aparank.mjs。
  角色頁左上角那張菱形小圖（icon.png）只有半身，不是立繪，一律忽略。
  二十位角色就是 TV 動畫版 OP〈零 L.E.I ⧸ Enter〉的全員。

步驟：
  1. 依 alpha 取最大連通塊（去掉離群的小碎點），再把透明邊界裁掉。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/aparank-0..19.png。
  3. headX／headY 用 recut-cast.cjs 的算法（頭髮區的平均 x、頭頂下 10.5%），
     讓 pv.js 的臉部錨點與其他群一致。
  4. 把二十人排成三排的迷宮合照 assets/ref/aparank/cover.png（1920×1080）當歌詞 PV 的主視覺。
  5. 在 assets/ref/cast/cast.json 登錄 aparank 群。

用法：/usr/bin/python3 tools/cutout-aparank.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/aparank')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

COVER = os.path.join(REF, 'cover.png')
COVER_W, COVER_H = 1920, 1080

# 三排的取角：前排是「クローバー」一行人，中排是雷霆之拳與妖精，後排是公會與王族。
# 依官方 CHARACTER 總覽的收錄順序（cast index）挑出每一排的人。
ROWS = [
    [0, 1, 2, 3, 4, 6],            # ユーク マリナ シルク レイン ネネ ニーベルン
    [5, 7, 8, 9, 17, 18, 12],      # ジェミー サイモン バリー カミラ キャメラット君 セルフィーちゃん サーガ
    [10, 11, 13, 14, 15, 16, 19],  # ベンウッド ママル ロゥゲ マニエラ マストマ ビンセント五世 レディ・ペルセポネ
]
ROW_H = [380, 470, 600]            # 每排角色的最大高度，越前面越高
ROW_BASE = [556, 782, 1050]

# 名牌色：依陣營配色（クローバー=四葉草的綠、雷霆之拳=灰藍、公會=紫、王族=金、妖精=粉）。
FACTION_COLORS = {
    'clover': ['#3f9e6a', '#63c48c', '#256a46', '#7fd6a8', '#1c5237', '#c84456', '#e8b84a'],
    'thunder': ['#4c6070', '#6f8598', '#38434f', '#8fa3b3', '#2a323b'],
    'guild': ['#7f5fa3', '#9d84bd', '#5d4276', '#b9a3d1', '#46315a'],
    'royal': ['#c8963c', '#e0b45f', '#9a6d26', '#f0d08a', '#7a551a'],
    'fairy': ['#e07fa8', '#f2a3c3', '#c05a84', '#ffd0e0', '#8e3e5e'],
    'other': ['#8b5fbf', '#a884d6', '#6a4494', '#c8b0e8'],
}
FACTION = {}
for i in [0, 1, 2, 3, 4, 5, 6]:
    FACTION[i] = 'clover'
for i in [7, 8, 9, 12]:
    FACTION[i] = 'thunder'
for i in [10, 11, 13, 14]:
    FACTION[i] = 'guild'
for i in [15, 16]:
    FACTION[i] = 'royal'
for i in [17, 18]:
    FACTION[i] = 'fairy'
FACTION[19] = 'other'


def components(mask):
    """8 連結的連通成分，回傳 (標記陣列, 成分數量)。"""
    structure = np.ones((3, 3), dtype=bool)      # 8 連結
    labels, count = ndimage.label(mask, structure=structure)
    return labels, count


def cut(path):
    """去雜點、裁邊、補留白，並回傳 (PIL 影像, 裁切位置, 臉部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    alpha = arr[:, :, 3] >= 10
    labels, count = components(alpha)
    sizes = [(int((labels == i).sum()), i) for i in range(1, count + 1)]
    sizes.sort(reverse=True)
    keep = max(4, sizes[0][0] * 0.00002)
    ids = {i for n, i in sizes if n >= keep}
    mask = np.isin(labels, list(ids))

    ys, xs = np.nonzero(mask)
    minX, maxX = int(xs.min()), int(xs.max())
    minY, maxY = int(ys.min()), int(ys.max())
    height = maxY - minY + 1
    pad = max(5, int(np.ceil(height * 0.009)))
    left, top = minX - pad, minY - pad
    w = maxX - minX + 1 + 2 * pad
    h = height + 2 * pad

    out = np.zeros((h, w, 4), dtype=np.uint8)
    width = maxX - minX + 1
    src = arr[minY:maxY + 1, minX:maxX + 1]
    out[pad:pad + height, pad:pad + width] = src

    # 臉部錨點：頭髮區（上方 16%）不透明像素的平均 x，與 recut-cast.cjs 相同。
    band = out[:max(1, int(height * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float(np.nonzero(sel)[1].mean()))) if sel.any() else w // 2
    head_y = int(round(height * 0.105)) + pad
    return Image.fromarray(out, 'RGBA'), (left, top), (head_x, head_y)


def draw_magic_circle(dr, cx, cy, r, color, width):
    """魔法陣：同心圓與刻線，是官方網站與 LOGO 一直使用的紋樣。"""
    for factor, alpha in ((1.0, 255), (0.86, 190), (0.62, 130)):
        rr = r * factor
        dr.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=color + (alpha,), width=width)
    for i in range(24):
        import math
        a = i * math.pi / 12
        x0, y0 = cx + math.cos(a) * r * 0.86, cy + math.sin(a) * r * 0.86
        x1, y1 = cx + math.cos(a) * r, cy + math.sin(a) * r
        dr.line([(x0, y0), (x1, y1)], fill=color + (120,), width=width)


def build_cover(members, images, heads):
    """二十人排成三排的迷宮合照，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 255))
    bg = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 255))
    dr = ImageDraw.Draw(bg)
    # 迷宮深處：黑藍 → 暗紫 → 底部石板的暖灰
    for y in range(COVER_H):
        k = y / COVER_H
        if k < .55:
            u = k / .55
            col = (int(9 + 22 * u), int(14 + 26 * u), int(30 + 46 * u))
        elif k < .84:
            u = (k - .55) / .29
            col = (int(31 + 26 * u), int(40 + 16 * u), int(76 + 20 * u))
        else:
            u = (k - .84) / .16
            col = (int(57 + 36 * u), int(56 + 32 * u), int(96 - 14 * u))
        dr.line([(0, y), (COVER_W, y)], fill=col)
    canvas.alpha_composite(bg)

    # 中央魔法陣：先畫清楚的本體，再疊一層柔光，才不會被角色整片蓋掉。
    circle = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(circle)
    draw_magic_circle(cd, COVER_W / 2, 430, 560, (150, 240, 216), 4)
    # 內圈的六芒星刻線
    import math
    for rot in (0, math.pi / 6):
        pts = []
        for i in range(6):
            a = rot + i * math.pi / 3
            pts.append((COVER_W / 2 + math.cos(a) * 300, 430 + math.sin(a) * 300))
        cd.line(pts + [pts[0]], fill=(150, 240, 216, 90), width=3)
    canvas.alpha_composite(circle)
    glow = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    draw_magic_circle(gd, COVER_W / 2, 430, 560, (126, 226, 206), 6)
    glow = glow.filter(ImageFilter.GaussianBlur(26))
    canvas.alpha_composite(glow)

    # 紅色菱形：官方網站每個角色框都用的紋樣
    dia = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dia)
    for cx, cy, s in ((150, 190, 96), (1780, 232, 80), (300, 900, 64), (1650, 870, 70)):
        dd.polygon([(cx, cy - s), (cx + s, cy), (cx, cy + s), (cx - s, cy)],
                   outline=(214, 44, 58, 210), width=5)
    dia = dia.filter(ImageFilter.GaussianBlur(1.5))
    canvas.alpha_composite(dia)

    # 地板的微光，讓前排的腳不貼著畫面邊緣
    floor = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(floor)
    fd.ellipse([COVER_W * .08, COVER_H * .93, COVER_W * .92, COVER_H * 1.12],
               fill=(120, 150, 190, 60))
    floor = floor.filter(ImageFilter.GaussianBlur(70))
    canvas.alpha_composite(floor)

    # 迷宮的浮塵
    dust = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(dust)
    for i in range(260):
        x = (i * 977) % COVER_W
        y = (i * 613) % COVER_H
        r = 1 + (i % 3)
        sd.ellipse([x - r, y - r, x + r, y + r], fill=(214, 240, 255, 60 + (i % 5) * 26))
    canvas.alpha_composite(dust)

    faces = [None] * len(members)
    # 由後往前畫，前面的人才會擋住後排，像真的站在迷宮裡。
    for ids, hmax, base in zip(ROWS, ROW_H, ROW_BASE):
        cell = COVER_W / len(ids)
        for pos, mi in enumerate(ids):
            img = images[mi]
            scale = min(cell * 1.18 / img.width, hmax / img.height)
            w = max(1, int(img.width * scale))
            h = max(1, int(img.height * scale))
            resized = img.resize((w, h), Image.LANCZOS)
            x = int(pos * cell + (cell - w) / 2)
            y = int(base - h)
            if y < 0 or y + h > COVER_H or x < 0 or x + w > COVER_W:
                print(f'  ! {members[mi]["name"]} 超出畫面：x={x} y={y} w={w} h={h}')
            canvas.alpha_composite(resized, (x, y))
            hx, hy = heads[mi]
            faces[mi] = [x + int(hx * scale), y + int(hy * scale)]
    canvas.convert('RGB').save(COVER)
    return faces


def build_portraits(images, heads, base):
    """把每人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面（不夠就長高）。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
    need = base + len(images)
    rows = max(atlas.height // tile, (need + cols - 1) // cols)
    if rows * tile > atlas.height:
        grown = Image.new('RGBA', (atlas.width, rows * tile), (0, 0, 0, 0))
        grown.alpha_composite(atlas, (0, 0))
        atlas = grown
    for i, img in enumerate(images):
        head_x, head_y = heads[i]
        span = 0.3
        size = min(img.width, int(round(img.height * span)))
        left = max(0, min(img.width - size, int(round(head_x - size * 0.5))))
        top = max(0, min(img.height - size, int(round(head_y - size * 0.4))))
        face = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        index = base + i
        atlas.alpha_composite(face, ((index % cols) * tile, (index // cols) * tile))
    atlas.save(atlas_path, 'WEBP', quality=88)
    return list(range(base, base + len(images)))


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    meta = json.load(open(os.path.join(REF, 'cast-meta.json'), encoding='utf-8'))
    images, heads, members = [], [], []
    for i, m in enumerate(meta):
        src = f"{m['slug']}-full.png"
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src))
        dst = f"aparank-{i}.png"
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': m['name'],
            'sheet': 'aparank/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
            'cv': m['cv'],
        })
        print(f'{dst}  {m["name"]:12} {img.width}x{img.height}  head=({head_x},{head_y})  {m["cv"]}')

    faces = build_cover(members, images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={len(faces)}')
    with open(os.path.join(REF, 'faces.json'), 'w', encoding='utf-8') as f:
        json.dump(faces, f, ensure_ascii=False)
        f.write('\n')

    portraits = build_portraits(images, heads, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['aparank'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 aparank {len(members)} 人')

    # 名牌色一併輸出，供 pv.js 的 cast 陣列使用（同一陣營依序循環該色系）。
    colors = []
    counters = {}
    for i, m in enumerate(meta):
        palette = FACTION_COLORS[FACTION[i]]
        k = counters.get(FACTION[i], 0)
        counters[FACTION[i]] = k + 1
        colors.append(palette[k % len(palette)])
    with open(os.path.join(REF, 'colors.json'), 'w', encoding='utf-8') as f:
        json.dump(colors, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()

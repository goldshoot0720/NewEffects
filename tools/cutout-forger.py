#!/usr/bin/env python3
"""SPY×FAMILY 官方角色立繪（フォージャー家）切成角色圖，並登錄進 cast.json。

素材：assets/ref/forger/{loid,anya,yor,bond}-full.png
  TV 官方網站（https://spy-family.net/tvseries/）角色頁的全身立繪，原始檔已含 alpha。
  四位就是〈喜劇〉（星野源／SPY×FAMILY エンディング）裡的フォージャー家。

步驟：
  1. 依 alpha 取最大連通塊（去掉離群的小碎點），再把透明邊界裁掉。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/forger-0..3.png。
  3. headX／headY 用各角色手調的頭部位置（見 HEAD 對照表），讓 pv.js 的
     臉部錨點與頭像裁切都落在真正的臉上。
  4. 把四人排成 2×2 的合圖 assets/ref/forger/cover.png（720×720）當歌詞 PV 的主視覺。
  5. 在 assets/ref/cast/cast.json 登錄 forger 群，並把頭像接進 portraits.webp。

用法：/usr/bin/python3 tools/cutout-forger.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/forger')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# (來源檔, 切圖檔, 名字, 聲優, 頭部中心 x 比例, 頭部中心 y 比例, 頭像取景比例)
# 比例是相對裁切後那張圖的寬與高。官方立繪姿勢各異（Loid 舉手套、Yor 舉刀、
# Bond 是四腳站立的狗），所以頭部位置用手調，不用通用的「頭頂下 10.5%」。
CHARS = [
    ('loid-full.png', 'forger-0.png', 'ロイド・フォージャー', '江口拓也', 0.354, 0.073, 0.22),
    ('yor-full.png', 'forger-1.png', 'ヨル・フォージャー', '早見沙織', 0.548, 0.172, 0.22),
    ('anya-full.png', 'forger-2.png', 'アーニャ・フォージャー', '種﨑敦美', 0.544, 0.156, 0.30),
    ('bond-full.png', 'forger-3.png', 'ボンド・フォージャー', '松田健一郎', 0.229, 0.160, 0.34),
]

COVER = os.path.join(REF, 'cover.png')
COVER_SIZE = 720


def components(mask):
    """8 連結的連通成分（numpy 實作）。"""
    h, w = mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    current = 0
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or labels[y, x]:
                continue
            current += 1
            stack = [(y, x)]
            labels[y, x] = current
            while stack:
                cy, cx = stack.pop()
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not labels[ny, nx]:
                            labels[ny, nx] = current
                            stack.append((ny, nx))
    return labels, current


def cut(path, head_fx, head_fy):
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

    head_x = int(round(w * head_fx))
    head_y = int(round(h * head_fy))
    return Image.fromarray(out, 'RGBA'), (left, top), (head_x, head_y)


def build_cover(images, heads):
    """四人 2×2 排成 720×720 的合圖，並回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_SIZE, COVER_SIZE), (0, 0, 0, 0))
    cell = COVER_SIZE // 2
    faces = []
    for i, img in enumerate(images):
        ratio = min((cell * 0.92) / img.width, (cell * 0.92) / img.height)
        resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))),
                             Image.LANCZOS)
        cx = (i % 2) * cell + (cell - resized.width) // 2
        cy = (i // 2) * cell + (cell - resized.height) // 2
        canvas.alpha_composite(resized, (cx, cy))
        head_x, head_y = heads[i]
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, spans, base):
    """把四人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
    # 圖集放不下時先加一行，不然 alpha_composite 會把頭像裁掉。
    need_rows = (base + len(images) + cols - 1) // cols
    if need_rows > atlas.height // tile:
        grown = Image.new('RGBA', (atlas.width, need_rows * tile), (0, 0, 0, 0))
        grown.alpha_composite(atlas, (0, 0))
        atlas = grown
    for i, img in enumerate(images):
        head_x, head_y = heads[i]
        span = spans[i]
        size = min(img.width, int(round(img.height * span)))
        left = max(0, min(img.width - size, int(round(head_x - size * 0.5))))
        top = max(0, min(img.height - size, int(round(head_y - size * 0.42))))
        face = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        index = base + i
        atlas.alpha_composite(face, ((index % cols) * tile, (index // cols) * tile))
    atlas.save(atlas_path, 'WEBP', quality=88)
    return list(range(base, base + len(images)))


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    # 重跑時先丟掉舊的登錄，避免頭像索引一直往後加。
    cast.pop('forger', None)
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    images, heads = [], []
    members = []
    spans = []
    for src, dst, name, cv, fx, fy, span in CHARS:
        spans.append(span)
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src), fx, fy)
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'forger/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
            'cv': cv,
        })
        print(f'{dst}  {img.width}x{img.height}  head=({head_x},{head_y})')

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')

    portraits = build_portraits(images, heads, spans, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['forger'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 forger {len(members)} 人')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""「雨上がりのミライ」（百瑠璃せいらん＆夢羽ヒメ＆庭咲ぴよ＆千鳥ひな）的 MV 插畫切圖。

素材：assets/ref/ameagari/kv.png
  MV 官方縮圖（1280×720，插畫：くりもり 様）。四人橫排在藍天網格背景前，
  畫面下方壓著標題「雨上がりのミライ」。四人就是本曲的主唱：
  百瑠璃せいらん（銀藍長髮）／千鳥ひな（金髮挑染、藍眼）／
  庭咲ぴよ（淺金雙馬尾、琥珀眼）／夢羽ヒメ（薰衣草紫髮、紫眼）。

步驟：
  1. 每人切一塊（標題字壓在腰部，切到標題以上就不會帶到字），
     用 tools/vision-cutout.swift（macOS Vision 前景遮罩）去背。
  2. 取最大連通塊、裁掉透明邊界、補上與 tools/recut-cast.cjs 相同的留白，
     輸出 assets/ref/cast/ameagari-0..3.png。
  3. headX／headY 用 recut-cast.cjs 的算法（頭髮區的平均 x、頭頂下 10.5%），
     讓 pv.js 的臉部錨點與其他群一致。
  4. 頭像接進 assets/ref/cast/portraits.webp 圖集的最後面。
  5. 在 assets/ref/cast/cast.json 登錄 ameagari 群。

用法：python3 tools/cutout-ameagari.py
（需要 numpy、Pillow；遮罩步驟需要 swift 與 ffmpeg）
"""
import json
import os
import subprocess

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/ameagari')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
WORK = os.path.join(ROOT, '.zwork/ameagari')
KV = os.path.join(REF, 'kv.png')

# (切圖範圍 x0, x1, 輸出檔, 名字, 群組順序)
CHARS = [
    (0, 372, 'ameagari-0.png', '百瑠璃せいらん'),
    (362, 662, 'ameagari-1.png', '千鳥ひな'),
    (676, 952, 'ameagari-2.png', '庭咲ぴよ'),
    (1006, 1280, 'ameagari-3.png', '夢羽ヒメ'),
]

TOP = 500          # 標題字的上緣在 y≈513，切到 500 就切不到字
VISION = os.path.join(WORK, 'vision-cutout')
SWIFT_SRC = os.path.join(ROOT, 'tools/vision-cutout.swift')
FFMPEG = '/opt/homebrew/bin/ffmpeg'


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


def vision_mask(crop):
    """用 macOS Vision 的前景遮罩去背，輸出透明 PNG。"""
    if not os.path.exists(VISION):
        os.makedirs(WORK, exist_ok=True)
        subprocess.run(['swiftc', '-O', SWIFT_SRC, '-o', VISION], check=True)
    out = os.path.join(WORK, os.path.splitext(os.path.basename(crop))[0] + '-mask')
    subprocess.run([VISION, crop, out], check=True, stdout=subprocess.DEVNULL)
    return out + '.png'


def cut(path, source_x):
    """去雜點、裁邊、補留白，並回傳 (PIL 影像, 來源 x, 臉部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    alpha = arr[:, :, 3] >= 10
    labels, count = components(alpha)
    sizes = [(int((labels == i).sum()), i) for i in range(1, count + 1)]
    sizes.sort(reverse=True)
    keep = max(4, sizes[0][0] * 0.00005)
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

    # 臉部錨點：頭髮區（上方 16%）不透明像素的平均 x。
    band = out[:max(1, int(height * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float((np.nonzero(sel)[1] + pad).mean()))) if sel.any() else w // 2
    head_y = int(round(height * 0.105)) + pad
    return Image.fromarray(out, 'RGBA'), source_x + minX, head_x, head_y


def build_portraits(images, heads, base):
    """把四人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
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
    os.makedirs(WORK, exist_ok=True)
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    if any(m['file'].endswith('-full.png') for m in cast.get('ameagari', [])):
        print('保留現有全身立繪與頭像，略過半身圖切割。')
        return
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    images, heads, members = [], [], []
    for x0, x1, dst, name in CHARS:
        crop = os.path.join(WORK, f'crop-{dst[:-4]}.png')
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', KV, '-vf',
                        f'crop={x1 - x0}:{TOP}:{x0}:0', crop], check=True)
        masked = vision_mask(crop)
        img, source_x, head_x, head_y = cut(masked, x0)
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'ameagari/kv.png',
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [source_x, 0],
        })
        print(f'{dst}  {img.width}x{img.height}  head=({head_x},{head_y})')

    portraits = build_portraits(images, heads, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['ameagari'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 ameagari {len(members)} 人')


if __name__ == '__main__':
    main()

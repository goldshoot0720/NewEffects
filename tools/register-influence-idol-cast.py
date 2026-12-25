#!/usr/bin/env python3
"""從「影響力∞アイドル」封面建立單人立繪，登錄 cast.json 與頭像圖集。

封面是 567×567 的魔女半身插畫（白底，無透明底）。用 macOS Vision 的前景遮罩
（assets/ref/influence-idol/foreground-mask.png）去背，輸出透明立繪
assets/ref/cast/influenceIdol-0.png；頭部錨點沿用 tools/register-drive-heart-cast.py
的算法（上方 16% 不透明像素平均 x、頭頂下 10.5%），頭像接到 portraits.webp 末尾。

角色名取動畫主角「ローナ」。

用法：python3 tools/register-influence-idol-cast.py
（需要 numpy、Pillow）
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/influence-idol')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'influenceIdol'
NAME = 'ローナ'
PADDING = 8


def head_anchor(img):
    """頭髮區（上方 16%）不透明像素的平均 x、頭頂下 10.5%。"""
    alpha = np.array(img)[:, :, 3] >= 10
    rows = np.nonzero(alpha.any(axis=1))[0]
    top, bottom = int(rows.min()), int(rows.max())
    height = bottom - top + 1
    band = alpha[top:top + max(1, int(height * 0.16))]
    sel = np.nonzero(band)
    head_x = int(round(float(sel[1].mean()))) if len(sel[1]) else img.width // 2
    head_y = top + int(round(height * 0.105))
    return head_x, head_y


def build_sprite():
    cover = np.array(Image.open(os.path.join(REF, 'cover.jpg')).convert('RGB'))
    mask = np.array(Image.open(os.path.join(REF, 'foreground-mask.png')).convert('L')) > 128
    ys, xs = np.where(mask)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
    h, w = (y1 - y0) + PADDING * 2, (x1 - x0) + PADDING * 2
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[PADDING:PADDING + (y1 - y0), PADDING:PADDING + (x1 - x0), :3] = cover[y0:y1, x0:x1]
    rgba[PADDING:PADDING + (y1 - y0), PADDING:PADDING + (x1 - x0), 3] = mask[y0:y1, x0:x1] * 255
    img = Image.fromarray(rgba, 'RGBA')
    filename = f'{GROUP}-0.png'
    img.save(os.path.join(OUT, filename))
    return img, filename, [x0 - PADDING, y0 - PADDING]


def build_portraits(images, heads, base):
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
    rows = atlas.height // tile
    need = (base + len(images) + cols - 1) // cols
    if need > rows:
        grown = Image.new('RGBA', (atlas.width, need * tile), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    for i, img in enumerate(images):
        head_x, head_y = heads[i]
        size = min(img.width, int(round(img.height * 0.3)))
        left = max(0, min(img.width - size, int(round(head_x - size * 0.5))))
        top = max(0, min(img.height - size, int(round(head_y - size * 0.4))))
        face = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        atlas.alpha_composite(face, ((base + i) % cols * tile, (base + i) // cols * tile))
    atlas.save(atlas_path, 'WEBP', quality=88)
    return list(range(base, base + len(images)))


def main():
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    if GROUP in cast:
        print(f'cast.json 已有 {GROUP} 群，略過。')
        return
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    img, filename, source = build_sprite()
    head_x, head_y = head_anchor(img)
    print(f'{filename}  {img.width}x{img.height}  head=({head_x},{head_y})  {NAME}')

    portraits = build_portraits([img], [(head_x, head_y)], base)
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast[GROUP] = [{
        'name': NAME,
        'sheet': 'influence-idol/cover.jpg',
        'file': filename,
        'intact': True,
        'w': img.width,
        'h': img.height,
        'headX': head_x,
        'headY': head_y,
        'source': source,
        'portrait': portraits[0],
    }]
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 {GROUP} 1 人')


if __name__ == '__main__':
    main()

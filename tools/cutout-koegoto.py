#!/usr/bin/env python3
"""從「恋の魔法」單曲封面切出兩位角色的透明 PNG。

素材：assets/ref/koegoto/cover.jpg（使用者提供的官方封面）
  封面是粉色漸層＋閃光點的背景，兩位角色站在中間。背景是平滑漸層，
  從邊界做「局部色差」生長就能把背景吃掉，遇到角色的深色線稿就停下來。

步驟：
  1. 從四邊往內生長背景區（RGB 距離小於門檻就視為同一片背景）。
  2. 背景以外的部分用連通區塊標成前景，兩位角色各取一個大區塊。
  3. 裁掉透明邊界、留白，輸出 assets/ref/cast/koegoto-0.png（青柳柑奈）
     與 assets/ref/cast/koegoto-1.png（藁園文花）。
  4. 把頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  5. 在 assets/ref/cast/cast.json 登錄 koegoto 群。

用法：/usr/bin/python3 tools/cutout-koegoto.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/koegoto')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'cover.jpg')
PORTRAITS = os.path.join(OUT, 'portraits.webp')

# (檔名, 名字, 聲優, 在封面左邊還是右邊, 名牌顏色)
CHARS = [
    ('koegoto-0.png', '青柳柑奈', 'MAKO', 'left', '#c76a3f'),
    ('koegoto-1.png', '藁園文花', '石川綾乃', 'right', '#8a4a6d'),
]

TOL = 34          # 生長時的 RGB 距離門檻
MIN_AREA = 20000  # 前景連通區塊最小面積


def grow_background(rgb):
    """從邊界往內生長，把平滑漸層的背景標成 True。"""
    h, w, _ = rgb.shape
    bg = np.zeros((h, w), dtype=bool)
    stack = []
    for x in range(w):
        stack.append((0, x))
        stack.append((h - 1, x))
    for y in range(h):
        stack.append((y, 0))
        stack.append((y, w - 1))
    while stack:
        y, x = stack.pop()
        if bg[y, x]:
            continue
        cy, cx = rgb[y, x][:2].astype(int)
        bg[y, x] = True
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if not (0 <= ny < h and 0 <= nx < w) or bg[ny, nx]:
                continue
            nyc, nxc = rgb[ny, nx][:2].astype(int)
            if ((nyc - cy) ** 2 + (nxc - cx) ** 2) ** 0.5 <= TOL:
                stack.append((ny, nx))
    return bg


def cut_cover():
    with Image.open(COVER) as src:
        rgb = np.array(src.convert('RGB'))
    h, w, _ = rgb.shape
    bg = grow_background(rgb)
    fg = ~bg
    # 去掉散落的小碎塊
    labels, n = ndimage.label(fg)
    sizes = ndimage.sum(fg, labels, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s >= MIN_AREA]
    if len(keep) < 2:
        raise SystemExit(f'只找到 {len(keep)} 個前景區塊，門檻可能太低')
    # 依 x 座標排序：左邊的角色、青柳柑奈；右邊的、藁園文花
    boxes = []
    for k in keep:
        ys, xs = np.where(labels == k)
        boxes.append((xs.min(), xs.max(), ys.min(), ys.max(), k))
    boxes.sort()
    left, right = boxes[0], boxes[-1]
    out = []
    for (x0, x1, y0, y1, k) in (left, right):
        mask = labels == k
        ys, xs = np.where(mask)
        crop = Image.fromarray(rgb[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
        alpha = Image.fromarray((mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1] * 255).astype(np.uint8))
        crop = crop.convert('RGBA')
        crop.putalpha(alpha)
        out.append(crop)
    return out


def trim(sprite, pad=10):
    bbox = sprite.getchannel('A').getbbox()
    if not bbox:
        raise SystemExit('空的切圖')
    sprite = sprite.crop(bbox)
    canvas = Image.new('RGBA', (sprite.width + pad * 2, sprite.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(sprite, (pad, pad))
    return canvas


def head_anchor(sprite):
    """頭頂下 10.5% 當臉部錨點，跟其他群一致。"""
    alpha = sprite.getchannel('A')
    top = alpha.getbbox()[1]
    return round(sprite.height * .10), top


def append_portraits(sprites):
    """把兩張頭像接到 portraits.webp 圖集最後面。"""
    with Image.open(PORTRAITS) as book:
        sheet = book.convert('RGBA')
        cols = sheet.width // 96
        rows = sheet.height // 96
        used = sum(1 for i in range(cols * rows) if sheet.crop(((i % cols) * 96, (i // cols) * 96, (i % cols + 1) * 96, (i // cols + 1) * 96)).getchannel('A').getbbox())
        if used >= cols * rows:
            sheet = sheet.resize((sheet.width, sheet.height + 96))
            rows += 1
    for sprite in sprites:
        alpha = sprite.getchannel('A')
        bbox = alpha.getbbox()
        head = sprite.crop((bbox[0], bbox[1], bbox[0] + sprite.width, bbox[1] + int(sprite.width * .45)))
        head = head.resize((96, 96), Image.LANCZOS)
        canvas = Image.new('RGBA', (96, 96), (0, 0, 0, 0))
        canvas.paste(head, (0, 0), head)
        sheet.paste(canvas, ((used % cols) * 96, (used // cols) * 96))
        used += 1
    sheet.save(PORTRAITS, quality=90)
    return used


def main():
    sprites = cut_cover()
    entries = []
    for (filename, name, cv, _side, _color), sprite in zip(CHARS, sprites):
        sprite = trim(sprite)
        sprite.save(os.path.join(OUT, filename))
        head_x, _ = head_anchor(sprite)
        entries.append({
            'file': filename, 'w': sprite.width, 'h': sprite.height,
            'headX': head_x, 'headY': round(sprite.height * .10),
            'source': [0, 0], 'sheet': 'koegoto/cover.jpg', 'name': name, 'cv': cv,
            'intact': True,
        })
    used = append_portraits([Image.open(os.path.join(OUT, e['file'])) for e in entries])
    for i, e in enumerate(entries):
        e['portrait'] = used - len(entries) + i

    with open(MANIFEST, encoding='utf-8') as fh:
        manifest = json.load(fh)
    manifest['koegoto'] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
    print(f'→ {len(entries)} 張角色圖，頭像接在 portraits.webp 第 {used - len(entries)} 格')


if __name__ == '__main__':
    main()

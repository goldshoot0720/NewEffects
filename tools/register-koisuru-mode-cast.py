#!/usr/bin/env python3
"""從「恋するMODE」單曲封面切出角色立繪，登錄 cast.json 與頭像圖集。

封面是 354×363 的 D.C.4 群像插畫（無透明底）。先用 macOS Vision 的前景實例遮罩
（assets/ref/koisuru-mode/masks/instance-1..3.png；1 含上方粉髮與中央兩位，
2 為左下橘髮，3 為右下黑髮）去掉背景，再以四個軀幹種子做多源 BFS 把
instance-1 拆成兩人，輸出 assets/ref/cast/koisuruMode-0..3.png（左→右：
中央主角、上方粉髮、左下橘髮、右下黑髮）、計算 headX／headY，接上
portraits.webp 圖集末尾並寫入 cast.json。角色名牌未確認，留空由播放器編號顯示。

用法：python3 tools/register-koisuru-mode-cast.py
（需要 numpy、Pillow）
"""
import json
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/koisuru-mode')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'koisuruMode'
SEEDS = [(160, 250), (190, 70), (60, 300), (290, 300)]  # 主角、上方粉髮、左下橘髮、右下黑髮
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


def build_sprites():
    cover = np.array(Image.open(os.path.join(REF, 'cover.jpg')).convert('RGB'))
    height, width = cover.shape[:2]
    mask = np.zeros((height, width), dtype=bool)
    for n in (1, 2, 3):
        m = np.array(Image.open(os.path.join(REF, 'masks', f'instance-{n}.png')).convert('L'))
        mask |= m > 128

    labels = -np.ones((height, width), dtype=np.int16)
    queue = deque()
    for k, (sx, sy) in enumerate(SEEDS):
        if not mask[sy, sx]:
            raise SystemExit(f'種子 ({sx},{sy}) 不在前景內')
        labels[sy, sx] = k
        queue.append((sx, sy))
    while queue:
        x, y = queue.popleft()
        k = labels[y, x]
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height and mask[ny, nx] and labels[ny, nx] < 0:
                labels[ny, nx] = k
                queue.append((nx, ny))

    sprites = []
    for k in range(len(SEEDS)):
        region = labels == k
        ys, xs = np.where(region)
        x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
        h, w = (y1 - y0) + PADDING * 2, (x1 - x0) + PADDING * 2
        rgba = np.zeros((h, w, 4), dtype=np.uint8)
        rgba[PADDING:PADDING + (y1 - y0), PADDING:PADDING + (x1 - x0), :3] = cover[y0:y1, x0:x1]
        rgba[PADDING:PADDING + (y1 - y0), PADDING:PADDING + (x1 - x0), 3] = region[y0:y1, x0:x1] * 255
        img = Image.fromarray(rgba, 'RGBA')
        filename = f'{GROUP}-{k}.png'
        img.save(os.path.join(OUT, filename))
        sprites.append({'img': img, 'file': filename, 'source': [x0 - PADDING, y0 - PADDING]})
    return sprites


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

    sprites = build_sprites()
    images, heads, members = [], [], []
    for k, sprite in enumerate(sprites):
        img = sprite['img']
        head_x, head_y = head_anchor(img)
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': '',
            'sheet': 'koisuru-mode/cover.jpg',
            'file': sprite['file'],
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': sprite['source'],
        })
        print(f"{sprite['file']}  {img.width}x{img.height}  head=({head_x},{head_y})  source={sprite['source']}")

    portraits = build_portraits(images, heads, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast[GROUP] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 {GROUP} {len(members)} 人')


if __name__ == '__main__':
    main()

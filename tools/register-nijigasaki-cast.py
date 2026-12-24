#!/usr/bin/env python3
"""虹ヶ咲学園スクールアイドル同好会 12 人的官方全身立繪登錄腳本。

用途：
  1. 把官方立繪原圖裁成四周留有透明餘白的全身立繪（intact），寫入 assets/ref/cast/nijigasaki-0..11.png。
  2. 把 12 張頭像接到 assets/ref/cast/portraits.webp 末端未使用的新格位（不覆蓋既有頭像）。
  3. 在 assets/ref/cast/cast.json 新增（或重建）nijigasaki 群。

來源原圖放在 assets/ref/nijigasaki/src/（檔名見 SRC_FILES），封面放 assets/ref/nijigasaki/cover.jpg
（どこにいても君は君 專輯封面）與 assets/ref/nijigasaki/kanata-cover.jpg（近江彼方盤封面）。
（需要 numpy、Pillow）
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/nijigasaki')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# 官方日文姓名（無空格；外國人姓名用官方間隔號「・」）、CV、立繪來源檔名、臉部中心與頭像裁切框（原圖像素）。
# (name, cv, source_file, head_x, head_y, portrait_size, portrait_top)
MEMBERS = [
    ('上原歩夢', '大西亜玖璃', 'ayumu.png', 200, 142, 300, 20),
    ('中須かすみ', '相良茉優', 'kasumi.png', 298, 112, 300, 10),
    ('桜坂しずく', '前田佳織里', 'shizuku.png', 220, 165, 340, 5),
    ('朝香果林', '久保田未夢', 'karin.png', 600, 135, 340, 0),
    ('宮下愛', '村上奈津実', 'ai.png', 345, 145, 360, 15),
    ('近江彼方', '鬼頭明里', 'kanata.png', 590, 130, 340, 10),
    ('優木せつ菜', '林鼓子', 'setsuna.png', 310, 205, 310, 95),
    ('エマ・ヴェルデ', '指出毬亜', 'emma.png', 168, 180, 320, 15),
    ('天王寺璃奈', '田中ちえ美', 'rina.png', 380, 220, 360, 50),
    ('三船栞子', '小泉萌香', 'shioriko.png', 496, 158, 420, 10),
    ('鐘嵐珠', '法元明菜', 'lanzhu.png', 448, 142, 400, 5),
    ('ミア・テイラー', '内田秀', 'mia.png', 536, 150, 400, 5),
]


def build_portrait(src_img, size, top, head_x, head_w):
    W, H = src_img.size
    size = min(size, W)
    left = max(0, min(W - size, int(round(head_x - size / 2))))
    top = max(0, min(H - size, int(round(top))))
    face = src_img.crop((left, top, left + size, top + size)).resize((96, 96), Image.LANCZOS)
    return face


def main():
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)

    # 可重複執行：先移除舊的 nijigasaki 群，沿用原本分配到的頭像格位重寫。
    cast.pop('nijigasaki', None)
    used = [m['portrait'] for g, ms in cast.items() if isinstance(ms, list)
            for m in ms if isinstance(m, dict) and 'portrait' in m]
    base = max(used) + 1

    members = []
    tiles = []
    for i, (name, cv, fn, head_x, head_y, psize, ptop) in enumerate(MEMBERS):
        src_path = os.path.join(REF, 'src', fn)
        src = Image.open(src_path).convert('RGBA')
        arr = np.array(src)
        # 確認原圖確實自帶透明背景
        assert arr[0, 0, 3] < 10 and arr[0, -1, 3] < 10, f'非透明背景：{fn}'
        alpha = arr[:, :, 3] > 0
        ys, xs = np.nonzero(alpha)
        pad = 8
        # 原圖若在邊緣仍有淡淡像素，改用外擴透明畫布，確保四邊至少留 8px 透明餘白。
        top, bottom = int(ys.min()), int(ys.max()) + 1
        left, right = int(xs.min()), int(xs.max()) + 1
        body = src.crop((left, top, right, bottom))
        cut = Image.new('RGBA', (body.width + pad * 2, body.height + pad * 2), (0, 0, 0, 0))
        cut.paste(body, (pad, pad))
        file = f'nijigasaki-{i}.png'
        cut.save(os.path.join(OUT, file))

        hx = head_x - left + pad
        hy = head_y - top + pad
        assert 0 <= hx < cut.width and 0 <= hy < cut.height, (name, hx, hy, cut.size)
        # 裁切框相對切圖的位移不影響 portrait 圖集（直接用原圖裁切），但檢查頭像框落在立繪範圍內
        tile = build_portrait(src, psize, ptop, head_x, cut.width)
        tiles.append(tile)

        members.append({
            'file': file,
            'name': name,
            'cv': cv,
            'w': cut.width,
            'h': cut.height,
            'headX': hx,
            'headY': hy,
            'source': [0, 0],
            'sheet': f'live/redrawn-{file}',
            'intact': True,
            'portrait': base + i,
        })
        print(f'{file}  {cut.width}x{cut.height}  head=({hx},{hy})  portrait={base + i}  {name}')

    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    cols = atlas.width // 96
    last_idx = base + len(tiles) - 1
    need_rows = last_idx // cols + 1
    need_h = need_rows * 96
    if atlas.height < need_h:
        grown = Image.new('RGBA', (atlas.width, need_h), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    for i, tile in enumerate(tiles):
        idx = base + i
        x = (idx % cols) * 96
        y = (idx // cols) * 96
        atlas.alpha_composite(tile, (x, y))

    tmp = os.path.join(OUT, '.portraits-nijigasaki.webp')
    atlas.save(tmp, 'WEBP', quality=88)
    os.replace(tmp, atlas_path)
    print(f'→ portraits.webp: {atlas.size}, 新頭像格位 {base}–{last_idx}')

    cast['nijigasaki'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 nijigasaki {len(members)} 人')


if __name__ == '__main__':
    main()

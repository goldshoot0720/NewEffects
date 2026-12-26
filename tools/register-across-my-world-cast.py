#!/usr/bin/env python3
"""從「Across my world」（銀河へキックオフ!! 3 完結編）封面建立 cast 立繪，登錄 cast.json 與頭像圖集。

封面是 354×565 的九人插畫（無透明底，角色互相重疊），因此把九位角色各自裁成
圓角卡片立繪（intact），輸出 assets/ref/cast/galaxyKickoff-0..8.png。
角色姓名未逐一確認，留空由播放器編號顯示；頭部錨點取卡片內臉部座標，
接上 portraits.webp 圖集末尾並寫入 cast.json。

用法：python3 tools/register-across-my-world-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/across-my-world')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'galaxyKickoff'
NAMES = ['', '', '', '', '', '', '', '', '']
# 在 354×565 封面座標上的裁切框（左, 上, 右, 下）與卡片內臉部錨點
CARDS = [
    ((18, 122, 96, 260),   (38, 36)),   # 上排左：黑髮
    ((88, 162, 168, 300),  (37, 38)),   # 上排中左：棕髮
    ((188, 165, 268, 300), (37, 38)),   # 上排中右：棕髮
    ((272, 125, 352, 275), (43, 43)),   # 上排右：黃衣
    ((0, 222, 82, 365),    (32, 36)),   # 中排左：藍髮
    ((262, 222, 348, 365), (38, 33)),   # 中排右：黑短髮
    ((38, 282, 158, 500),  (54, 48)),   # 前排左：棕髮女生
    ((108, 215, 262, 555), (72, 60)),   # 前排中：主角太田翔
    ((232, 282, 352, 505), (56, 48)),   # 前排右：金髮
]
RADIUS = 18


def build_sprite(box):
    art = Image.open(os.path.join(REF, 'cover.jpg')).convert('RGBA')
    card = art.crop(box)
    w, h = card.size
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS, fill=255)
    card.putalpha(mask)
    return card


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

    images, heads, members = [], [], []
    for k, ((box, head), name) in enumerate(zip(CARDS, NAMES)):
        img = build_sprite(box)
        filename = f'{GROUP}-{k}.png'
        img.save(os.path.join(OUT, filename))
        images.append(img)
        heads.append(head)
        members.append({
            'name': name,
            'sheet': 'across-my-world/cover.jpg',
            'file': filename,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head[0],
            'headY': head[1],
            'source': [box[0], box[1]],
        })
        print(f'{filename}  {img.width}x{img.height}  head={head}  source={[box[0], box[1]]}')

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

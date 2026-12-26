#!/usr/bin/env python3
"""從「雨ときどき晴れのち虹」封面（イナズマイレブン 雷門中 8 人）建立 cast 立繪，
登錄 cast.json 與頭像圖集。

封面是 354×445 的八人插畫（角色互相重疊），因此把八位角色各自裁成圓角
卡片立繪（intact），輸出 assets/ref/cast/ameNiji-0..7.png。頭部錨點取
卡片內臉部座標，接上 portraits.webp 圖集末尾並寫入 cast.json。

用法：python3 tools/register-ame-nochi-niji-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/ame-nochi-niji')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'ameNiji'
NAMES = [''] * 8
# 在 354×445 封面座標上的裁切框（左, 上, 右, 下）與卡片內臉部錨點
# 0 GK 黃衣、1 紫髮、2 右上茶髮、3 中左茶髮、4 中右茶髮、5 金髮、6 長髮、7 前中
CARDS = [
    ((125, 5, 225, 165), (45, 40)),
    ((38, 65, 138, 205), (49, 35)),
    ((205, 68, 325, 220), (45, 27)),
    ((100, 105, 195, 245), (40, 40)),
    ((172, 130, 265, 275), (40, 45)),
    ((235, 195, 354, 340), (50, 40)),
    ((35, 210, 145, 365), (50, 45)),
    ((110, 240, 240, 445), (60, 45)),
]
RADIUS = 22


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
        size = min(img.width, int(round(img.height * 0.35)))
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
            'sheet': 'ame-nochi-niji/cover.jpg',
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

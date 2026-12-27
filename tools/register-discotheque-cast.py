#!/usr/bin/env python3
"""從「DISCOTHEQUE」七瀬すず菜 翻唱官方封面（1280×720）建立單人圓角卡片立繪，
登錄 cast.json 與 portraits.webp 頭像圖集。

封面下方 y≥510 有 DISCOTHEQUE 標題字，因此裁取上方半身 (280, 0, 880, 510)
（600×510，不含標題字），加上圓角透明遮罩輸出 assets/ref/cast/discotheque-0.png；
角色名牌依官方寫法不加空格：「七瀬すず菜」。

用法：python3 tools/register-discotheque-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/discotheque')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'discotheque'
NAME = '七瀬すず菜'
CROP = (280, 0, 880, 510)
HEAD = (265, 220)
RADIUS = 48


def build_sprite():
    art = Image.open(os.path.join(REF, 'cover.jpg')).convert('RGBA')
    card = art.crop(CROP)
    w, h = card.size
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS, fill=255)
    card.putalpha(mask)
    filename = f'{GROUP}-0.png'
    card.save(os.path.join(OUT, filename))
    return card, filename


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
        size = min(img.width, int(round(img.height * 0.8)))
        left = max(0, min(img.width - size, int(round(head_x - size * 0.5))))
        top = max(0, min(img.height - size, int(round(head_y - size * 0.42))))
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

    img, filename = build_sprite()
    portraits = build_portraits([img], [HEAD], base)
    member = {
        'name': NAME,
        'sheet': 'discotheque/cover.jpg',
        'file': filename,
        'intact': True,
        'w': img.width,
        'h': img.height,
        'headX': HEAD[0],
        'headY': HEAD[1],
        'source': [CROP[0], CROP[1]],
        'portrait': portraits[0],
    }
    print(f'{filename}  {img.width}x{img.height}  head={HEAD}')
    print(f'→ portraits.webp：頭像 {portraits[0]}')

    cast[GROUP] = [member]
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 {GROUP} 1 人')


if __name__ == '__main__':
    main()

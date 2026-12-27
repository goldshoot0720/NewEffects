#!/usr/bin/env python3
"""從『鏡の中から』（TVアニメ「ゲゲゲの鬼太郎」第6期 ED）354×513 主視覺建立
9 位主要角色的圓角卡片立繪（intact），登錄 cast.json 與 portraits.webp 頭像圖集。

順序：鬼太郎、目玉おやじ、ねこ娘、ねずみ男、犬山まな、砂かけばばあ、子泣きじじい、一反もめん、ぬりかべ。
名牌皆依官方日文寫法不加空格。

用法：python3 tools/register-kagami-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/kagami-no-naka-kara')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'gegegeKitaro'
CARDS = [
    ('鬼太郎',       (108, 222, 246, 468), (67, 82)),
    ('目玉おやじ',   (136, 40,  212, 108), (38, 30)),
    ('ねこ娘',       (214, 152, 354, 342), (88, 52)),
    ('ねずみ男',     (20,  188, 134, 412), (62, 62)),
    ('犬山まな',     (128, 100, 222, 232), (44, 42)),
    ('砂かけばばあ', (32,  104, 146, 208), (60, 44)),
    ('子泣きじじい', (200, 96,  324, 198), (52, 46)),
    ('一反もめん',   (194, 18,  296, 114), (56, 38)),
    ('ぬりかべ',     (24,  10,  136, 132), (58, 52)),
]
RADIUS = 18


def build_sprites():
    art = Image.open(os.path.join(REF, 'cover.jpg')).convert('RGBA')
    sprites = []
    for k, (name, box, head) in enumerate(CARDS):
        card = art.crop(box)
        w, h = card.size
        mask = Image.new('L', (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=min(RADIUS, w // 4, h // 4), fill=255)
        card.putalpha(mask)
        filename = f'{GROUP}-{k}.png'
        card.save(os.path.join(OUT, filename))
        sprites.append({'name': name, 'img': card, 'file': filename, 'head': head, 'source': [box[0], box[1]]})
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
        size = min(img.width, img.height)
        left = max(0, min(img.width - size, int(round(head_x - size * 0.5))))
        top = max(0, min(img.height - size, int(round(head_y - size * 0.45))))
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
    portraits = build_portraits([s['img'] for s in sprites], [s['head'] for s in sprites], base)
    members = []
    for s, portrait in zip(sprites, portraits):
        img = s['img']
        members.append({
            'name': s['name'],
            'sheet': 'kagami-no-naka-kara/cover.jpg',
            'file': s['file'],
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': s['head'][0],
            'headY': s['head'][1],
            'source': s['source'],
            'portrait': portrait,
        })
        print(f"{s['file']}  {img.width}x{img.height}  head={s['head']}  {s['name']}")
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast[GROUP] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 {GROUP} {len(members)} 人')


if __name__ == '__main__':
    main()

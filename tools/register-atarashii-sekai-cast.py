#!/usr/bin/env python3
"""從「D.C.4 ～新しい世界～」官方 OP 主視覺建立 cast 立繪，登錄 cast.json 與頭像圖集。

主視覺是 1264×711 的五人插畫（無透明底，角色斜躺漂浮），沒有可去背的全身立繪，
因此把五位角色各自裁成圓角卡片立繪（intact），輸出 assets/ref/cast/atarashii-0..4.png
（順序：左上白髮、上方粉髮、中央銀紫雙馬尾、左下橘髮、右側黑髮），頭部錨點取卡片內
臉部座標，接上 portraits.webp 圖集末尾並寫入 cast.json。角色名牌未確認，留空由播放器編號顯示。

用法：python3 tools/register-atarashii-sekai-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/atarashii-sekai')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'atarashii'
# 在 1264×711 封面座標上的裁切框（左, 上, 右, 下）與臉部錨點
CARDS = [
    ((28, 32, 364, 318), (60, 78)),
    ((328, 0, 638, 254), (98, 64)),
    ((348, 188, 696, 582), (92, 104)),
    ((160, 390, 478, 656), (158, 180)),
    ((676, 220, 1008, 602), (172, 130)),
]
RADIUS = 36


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
    for k, (box, head) in enumerate(CARDS):
        img = build_sprite(box)
        filename = f'{GROUP}-{k}.png'
        img.save(os.path.join(OUT, filename))
        images.append(img)
        heads.append(head)
        members.append({
            'name': '',
            'sheet': 'atarashii-sekai/cover.jpg',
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

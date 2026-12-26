#!/usr/bin/env python3
"""從「Winners」（新世紀GPXサイバーフォーミュラ11 ED）封面建立 cast 立繪，登錄 cast.json 與頭像圖集。

封面是 354×513 的賽車群像（無透明底，角色互相重疊），因此把九位主要角色各自裁成
圓角卡片立繪（intact），輸出 assets/ref/cast/cyberFormula-0..8.png。
角色姓名未逐一確認，留空由播放器編號顯示；頭部錨點取卡片內臉部座標，
接上 portraits.webp 圖集末尾並寫入 cast.json。

用法：python3 tools/register-winners-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/winners')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'cyberFormula'
NAMES = [''] * 9
# 在 354×513 封面座標上的裁切框（左, 上, 右, 下）與卡片內臉部錨點
CARDS = [
    ((135, 18, 282, 300),  (67, 92)),   # 0 中央綠髮主角（風見ハヤト）
    ((100, 278, 228, 448), (55, 42)),   # 1 前排中央白帽少女（菅生あすか）
    ((8, 32, 116, 200),    (67, 76)),   # 2 左上金髮
    ((248, 50, 354, 270),  (40, 75)),   # 3 右上黑髮紅手套
    ((0, 262, 106, 418),   (35, 38)),   # 4 左下紅頭帶
    ((212, 285, 354, 455), (63, 45)),   # 5 右下黑髮賽車服
    ((0, 160, 80, 288),    (28, 27)),   # 6 左中棕髮綠白外套
    ((24, 205, 106, 298),  (38, 33)),   # 7 中左護目鏡
    ((82, 225, 158, 322),  (34, 37)),   # 8 中央護目鏡
]
RADIUS = 16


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
            'sheet': 'winners/cover.jpg',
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

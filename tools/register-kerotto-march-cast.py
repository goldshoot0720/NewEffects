#!/usr/bin/env python3
"""從「ケロッ!とマーチ」SynthV 翻唱封面建立 cast 立繪，登錄 cast.json 與頭像圖集。

封面是 750×376 的雙人插畫（使用者提供的 MV 縮圖，已去掉 YouTube 時長標籤），
沒有可去背的全身立繪，因此把左右兩位歌者做成圓角卡片立繪（intact）：
  kerotto-0.png  左側 るる（x 0–250）
  kerotto-1.png  右側 フリモメン（x 500–750）
接上 portraits.webp 圖集末尾並寫入 cast.json。

用法：python3 tools/register-kerotto-march-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/kerotto-march')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'kerotto'
NAMES = ['るる', 'フリモメン']
CARDS = [((0, 0, 250, 376), (100, 110)), ((500, 0, 750, 376), (140, 110))]
RADIUS = 36


def build_sprites():
    art = Image.open(os.path.join(REF, 'art.jpg')).convert('RGBA')
    sprites = []
    for k, (box, head) in enumerate(CARDS):
        card = art.crop(box)
        w, h = card.size
        mask = Image.new('L', (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS, fill=255)
        card.putalpha(mask)
        filename = f'{GROUP}-{k}.png'
        card.save(os.path.join(OUT, filename))
        sprites.append({'img': card, 'file': filename, 'head': head, 'source': [box[0], box[1]]})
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
        size = min(img.width, int(round(img.height * 0.5)))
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
    images = [s['img'] for s in sprites]
    heads = [s['head'] for s in sprites]
    portraits = build_portraits(images, heads, base)
    members = []
    for k, (s, portrait) in enumerate(zip(sprites, portraits)):
        img = s['img']
        members.append({
            'name': NAMES[k],
            'sheet': 'kerotto-march/art.jpg',
            'file': s['file'],
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': s['head'][0],
            'headY': s['head'][1],
            'source': s['source'],
            'portrait': portrait,
        })
        print(f"{s['file']}  {img.width}x{img.height}  head={s['head']}  {NAMES[k]}")
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast[GROUP] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 {GROUP} {len(members)} 人')


if __name__ == '__main__':
    main()

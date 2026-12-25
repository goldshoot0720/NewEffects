#!/usr/bin/env python3
"""從「ダ・カーポ5 〜メグリメグル世界〜」封面建立 cast 立繪，登錄 cast.json 與頭像圖集。

封面是 720×720 的單人特寫插畫（無透明底），沒有可去背的全身立繪，因此把封面
做成圓角卡片立繪（intact），輸出 assets/ref/cast/meguri-0.png，頭部錨點取封面
左側臉部（110, 240），接上 portraits.webp 圖集末尾並寫入 cast.json。
角色名牌未確認，留空由播放器編號顯示。

用法：python3 tools/register-megurimeguru-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/megurimeguru')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'meguri'
HEAD = (110, 240)
RADIUS = 56


def build_sprite():
    cover = Image.open(os.path.join(REF, 'cover.jpg')).convert('RGBA')
    w, h = cover.size
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS, fill=255)
    cover.putalpha(mask)
    filename = f'{GROUP}-0.png'
    cover.save(os.path.join(OUT, filename))
    return cover, filename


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

    img, filename = build_sprite()
    portraits = build_portraits([img], [HEAD], base)
    member = {
        'name': '',
        'sheet': 'megurimeguru/cover.jpg',
        'file': filename,
        'intact': True,
        'w': img.width,
        'h': img.height,
        'headX': HEAD[0],
        'headY': HEAD[1],
        'source': [0, 0],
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

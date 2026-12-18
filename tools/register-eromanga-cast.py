#!/usr/bin/env python3
"""把「エロマンガ先生」官方角色立繪切圖登錄進 cast.json 與頭像圖集。

官方原圖在 assets/ref/eromanga/chara_0X.png（自帶 alpha，400×917 直立全身像），
本檔只負責：

  1. 裁掉四周透明留白，輸出 assets/ref/cast/eromanga-0..5.png（intact 站姿全身像）。
  2. 依 tools/cutout-ameagari.py 的算法算 headX／headY（頭髮區的平均 x、頭頂下 10.5%）。
  3. 把六張頭像接到 assets/ref/cast/portraits.webp 圖集的最後面。
  4. 在 assets/ref/cast/cast.json 登錄 eromanga 群。

用法：.zwork/venv/bin/python tools/register-eromanga-cast.py
（需要 Pillow）
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/eromanga')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

# 官方角色頁（https://eromanga-sensei.com/character/）的順序與配音（Staff&Cast）。
ORDER = [
    ('chara_01.png', '和泉正宗', '松岡禎丞'),
    ('chara_02.png', '和泉紗霧', '藤田 茜'),
    ('chara_03.png', '山田エルフ', '高橋未奈美'),
    ('chara_04.png', '千寿ムラマサ', '大西沙織'),
    ('chara_05.png', '神野めぐみ', '木戸衣吹'),
    ('chara_06.png', '高砂智恵', '石川由依'),
]


def alpha_of(path):
    img = Image.open(path).convert('RGBA')
    return img


def head_anchor(img):
    """頭髮區（上方 16%）不透明像素的平均 x、頭頂下 10.5%。"""
    alpha = img.getchannel('A').point(lambda v: 1 if v >= 10 else 0)
    box = alpha.getbbox()
    if box is None:
        raise ValueError('整張都是透明的')
    top, bottom = box[1], box[3] - 1
    height = bottom - top + 1
    band = alpha.crop((0, top, img.width, top + max(1, int(height * 0.16))))
    band_box = band.getbbox()
    if band_box is None:
        head_x = img.width // 2
    else:
        pixels = band.load()
        xs = [x for x in range(img.width) for y in range(band.height) if pixels[x, y]]
        head_x = int(round(sum(xs) / len(xs))) if xs else img.width // 2
    head_y = top + int(round(height * 0.105))
    return head_x, head_y


def build_portraits(images, heads, base):
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
    need_rows = (base + len(images) + cols - 1) // cols
    if need_rows * tile > atlas.height:
        grown = Image.new('RGBA', (atlas.width, need_rows * tile), (0, 0, 0, 0))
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
    if 'eromanga' in cast:
        print('cast.json 已有 eromanga 群，略過。')
        return

    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    images, heads, members = [], [], []
    for i, (src_name, name, cv) in enumerate(ORDER):
        src = os.path.join(REF, src_name)
        img = alpha_of(src)
        box = img.getchannel('A').point(lambda v: 1 if v >= 10 else 0).getbbox()
        # 四周留一點餘白，避免切到衣服邊緣。
        pad = 4
        top = max(0, box[1] - pad)
        bottom = min(img.height - 1, box[3] - 1 + pad)
        left = max(0, box[0] - pad)
        right = min(img.width - 1, box[2] - 1 + pad)
        img = img.crop((left, top, right + 1, bottom + 1))
        head_x, head_y = head_anchor(img)
        file = f'eromanga-{i}.png'
        img.save(os.path.join(OUT, file))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'cv': cv,
            'sheet': f'eromanga/{src_name}',
            'file': file,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
        })
        print(f'{file}  {img.width}x{img.height}  head=({head_x},{head_y})  {name}')

    portraits = build_portraits(images, heads, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['eromanga'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 eromanga {len(members)} 人')


if __name__ == '__main__':
    main()

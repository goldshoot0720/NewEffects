#!/usr/bin/env python3
"""從 TVアニメ『ブサメンガチファイター』官方角色頁的 16 張透明立繪建立 cast 素材，
登錄 cast.json 與 portraits.webp 頭像圖集。

角色頁的 12 個選項包含 4 組變身前後（しげる／ジーク、聖華／エルカローネ、
誠司／アルディーン、リーズ／悪魔っ子さん），合計 16 張官方立繪，全部收錄。
原始 PNG（920×1520，透明底）放在 assets/ref/tempest-myway/source/，
裁掉透明留白後輸出 assets/ref/cast/busamenGachi-0..15.png。

用法：python3 tools/register-tempest-myway-cast.py
（需要 Pillow、numpy）
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/tempest-myway')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

GROUP = 'busamenGachi'
# (官方立繪檔名, 角色名牌, 原始座標的頭部中心)
CAST = [
    ('shigeru',         'しげる',                       (365, 260)),
    ('zi-kusyunaida',   'さまよえる月影 ジーク・シュナイダー', (415, 300)),
    ('seika',           '聖華',                         (425, 385)),
    ('tenshi',          '太陽の聖女 エルカローネ',       (460, 455)),
    ('seizi',           '誠司',                         (445, 110)),
    ('arudelin',        '不屈の勇者 アルディーン',       (330, 290)),
    ('rizu',            'リーズ',                       (470, 480)),
    ('akumakko',        '悪魔っ子さん',                 (470, 460)),
    ('kyoshiro',        '恭志郎',                       (350, 280)),
    ('reia',            '伶亜',                         (385, 330)),
    ('kazita',          '梶田',                         (500, 200)),
    ('kato',            '加藤',                         (490, 185)),
    ('karina',          'カリナ',                       (375, 330)),
    ('sakurai',         '桜井平蔵',                     (495, 490)),
    ('kai',             '甲斐よしお',                   (495, 480)),
    ('ria',             '菊名リア',                     (505, 375)),
]
PAD = 12


def build_sprite(name, head):
    art = Image.open(os.path.join(REF, 'source', f'character_{name}.png')).convert('RGBA')
    alpha = np.array(art)[:, :, 3]
    ys, xs = np.where(alpha > 10)
    x0, x1 = max(0, int(xs.min()) - PAD), min(art.width, int(xs.max()) + 1 + PAD)
    y0, y1 = max(0, int(ys.min()) - PAD), min(art.height, int(ys.max()) + 1 + PAD)
    sprite = art.crop((x0, y0, x1, y1))
    return sprite, (int(x0), int(y0)), (int(head[0] - x0), int(head[1] - y0))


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
        size = min(img.width, int(round(img.height * 0.26)))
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

    images, heads, members = [], [], []
    for k, (name, label, head) in enumerate(CAST):
        img, origin, rel_head = build_sprite(name, head)
        filename = f'{GROUP}-{k}.png'
        img.save(os.path.join(OUT, filename))
        images.append(img)
        heads.append(rel_head)
        members.append({
            'name': label,
            'sheet': 'tempest-myway/cover.jpg',
            'file': filename,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': rel_head[0],
            'headY': rel_head[1],
            'source': [origin[0], origin[1]],
        })
        print(f'{filename}  {img.width}x{img.height}  head={rel_head}  {label}')
    portraits = build_portraits(images, heads, base)
    for m, p in zip(members, portraits):
        m['portrait'] = p
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast[GROUP] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 {GROUP} {len(members)} 人')


if __name__ == '__main__':
    main()

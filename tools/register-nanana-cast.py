#!/usr/bin/env python3
"""把「龍ヶ嬢七々々の埋蔵金」的十五張角色切圖登錄進 cast.json 與頭像圖集。

切圖本身在 assets/ref/cast/nanana-0..14.png（官方角色頁的站姿全身像），
本檔只負責：

  1. 依 tools/cutout-ameagari.py 的算法算 headX／headY（頭髮區的平均 x、頭頂下 10.5%）。
  2. 從官方原圖 assets/ref/nanana/charaNN.png 算出每張切圖在原圖中的位置（source）。
  3. 把十五人的頭像接到 assets/ref/cast/portraits.webp 圖集的最後面。
  4. 在 assets/ref/cast/cast.json 登錄 nanana 群。

角色與官方原圖的對應（官方角色頁 img/main/charaNN.png 的順序）：
  0 八真重護／1 龍ヶ嬢七々々／2 壱級天災／3 星埜ダルク／4 唯我一心／
  5 茨夕／6 徒然影虎／7 不義雪姫／8 椴松鷲／9 真幌肆季／10 夢路百合香／
  11 黒須参差／12 辻深鉄之進／13 吉野咲希／14 戦場緋夜

用法：python3 tools/register-nanana-cast.py
（需要 numpy、Pillow）
"""
import json
import os
import subprocess

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/nanana')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')

NAMES = ['八真重護', '龍ヶ嬢七々々', '壱級天災', '星埜ダルク', '唯我一心',
         '茨夕', '徒然影虎', '不義雪姫', '椴松鷲', '真幌肆季', '夢路百合香',
         '黒須参差', '辻深鉄之進', '吉野咲希', '戦場緋夜']

COLORS = ['#4c60ae', '#e04a6a', '#dd5375', '#307183', '#b8822c', '#9250b4', '#47755d']


def alpha_of(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo',
                          '-pix_fmt', 'rgba', '-'], capture_output=True, check=True).stdout
    size = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height',
                           '-of', 'csv=p=0', path], capture_output=True, check=True).stdout
    w, h = [int(x) for x in size.decode().strip().split(',')]
    return np.frombuffer(raw, np.uint8).reshape(h, w, 4)


def head_anchor(arr):
    """頭髮區（上方 16%）不透明像素的平均 x、頭頂下 10.5%。"""
    alpha = arr[:, :, 3] >= 10
    rows = np.nonzero(alpha.any(axis=1))[0]
    top, bottom = int(rows.min()), int(rows.max())
    height = bottom - top + 1
    band = alpha[top:top + max(1, int(height * 0.16))]
    sel = np.nonzero(band)
    head_x = int(round(float(sel[1].mean()))) if len(sel[1]) else arr.shape[1] // 2
    head_y = top + int(round(height * 0.105))
    return head_x, head_y


def source_offset(sheet_path, name):
    """在官方原圖裡找出這位角色的不透明區塊起點。"""
    arr = alpha_of(sheet_path)
    alpha = arr[:, :, 3] >= 10
    ys, xs = np.nonzero(alpha)
    # 站姿全身像在右半邊：取 x > 480 且頂端在圖上半部的連通範圍
    mask = alpha.copy()
    mask[:, :480] = False
    mask[int(arr.shape[0] * 0.4):] = False
    ys2, xs2 = np.nonzero(mask)
    if not len(xs2):
        return [0, 0]
    return [int(xs2.min()), int(ys2.min())]


def build_portraits(images, heads, base):
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile = 96
    cols = atlas.width // tile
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
    if 'nanana' in cast:
        print('cast.json 已有 nanana 群，略過。')
        return
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0

    images, heads, members = [], [], []
    for i, name in enumerate(NAMES):
        file = f'nanana-{i}.png'
        path = os.path.join(OUT, file)
        if not os.path.exists(path):
            raise SystemExit(f'缺少切圖 {path}')
        img = Image.open(path).convert('RGBA')
        arr = alpha_of(path)
        head_x, head_y = head_anchor(arr)
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': f'nanana/chara{i + 1:02d}.png',
            'file': file,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': source_offset(os.path.join(REF, f'chara{i + 1:02d}.png'), name),
        })
        print(f'{file}  {img.width}x{img.height}  head=({head_x},{head_y})  {name}')

    portraits = build_portraits(images, heads, base)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['nanana'] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ cast.json：登錄 nanana {len(members)} 人')


if __name__ == '__main__':
    main()

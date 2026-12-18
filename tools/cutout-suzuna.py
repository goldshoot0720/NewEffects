#!/usr/bin/env python3
"""RIOT MUSIC 凪原涼菜：官方全身立繪去背，存成透明 PNG 供歌詞 PV 使用。

來源是 RIOT MUSIC 官方網站「ARTIST｜凪原涼菜」頁面的角色立繪
（/_assets/images/pages/artist/detail/suzuna_pc.png）。原圖就帶透明背景，
所以這裡只做裁切（去掉四周空白）、量出頭部位置，再併入 assets/ref/cast/cast.json
的 riot 群組。

用法：python3 tools/cutout-suzuna.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/riot/suzuna')
MANIFEST = os.path.join(OUT, 'cast.json')

NAME = '凪原涼菜'
FILE = 'suzuna.png'
PAD = 6


def main():
    im = Image.open(os.path.join(REF, FILE)).convert('RGBA')
    arr = np.array(im)
    alpha = arr[:, :, 3]
    ys, xs = np.where(alpha > 16)
    x0, y0 = max(0, int(xs.min()) - PAD), max(0, int(ys.min()) - PAD)
    x1, y1 = min(im.width, int(xs.max()) + 1 + PAD), min(im.height, int(ys.max()) + 1 + PAD)
    out = im.crop((x0, y0, x1, y1))

    a = np.array(out)[:, :, 3]
    rows = np.where((a > 128).any(axis=1))[0]
    top = rows[0]
    top_xs = np.where(a[top] > 128)[0]
    head_x = int(round((top_xs.min() + top_xs.max()) / 2))
    head_y = int(round(out.height * 0.10))

    name_out = 'riot-11.png'
    out.save(os.path.join(OUT, name_out))

    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    group = manifest['riot']
    group = [m for m in group if m['name'] != NAME]
    portrait = max((m.get('portrait', -1) for members in manifest.values() for m in members), default=-1) + 1
    group.append({
        'file': name_out, 'sheet': 'riot/suzuna', 'name': NAME, 'intact': True,
        'w': out.width, 'h': out.height, 'headX': head_x, 'headY': head_y,
        'source': [x0, y0], 'portrait': portrait,
    })
    manifest['riot'] = group
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(f'{name_out}: {out.width}x{out.height} head=({head_x},{head_y}) portrait={portrait}')


main()

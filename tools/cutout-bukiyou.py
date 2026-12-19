#!/usr/bin/env python3
"""不器用な先輩。五位官方角色立繪：裁掉透明邊、算頭部座標、寫進 cast.json。

官方角色頁（https://bukiyouna-senpai.asmik-ace.co.jp/character/）的立繪
（assets/img/character/charaN_stand.png，555×1200）本身已經是去背好的透明 PNG，
所以這裡只做三件事：
  1. 依 alpha 裁掉透明邊，留 6px 邊距。
  2. 算頭部座標：頭頂往下 9% 當髮際線，水平取頭髮區域的中線。
  3. 輸出 assets/ref/cast/bukiyou-0..4.png，並更新 cast.json 的 bukiyou 群組。

官方立繪是畫好擺好姿勢的，所以整組都標 intact（整張畫，不拆手腳）。
用法：/usr/bin/python3 tools/cutout-bukiyou.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/bukiyou')
MANIFEST = os.path.join(OUT, 'cast.json')

# 索引順序＝PV 卡司順序；鉄輪梓是這首的主唱
CHARS = [
    ('chara1_stand.png', '鉄輪梓'),
    ('chara2_stand.png', '亀川侑'),
    ('chara3_stand.png', '堀田美緒'),
    ('chara4_stand.png', '観海寺律'),
    ('chara5_stand.png', '亀川有希'),
]

PAD = 6       # 透明邊裁掉後留的邊距
HEAD_RATIO = 0.09   # 頭頂往下 9% 的位置當髮際線
BAND = 0.16    # 頭部判斷用的高度比例（肩膀以下不算）


def main():
    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    group = []
    for index, (file, name) in enumerate(CHARS):
        im = Image.open(os.path.join(REF, file)).convert('RGBA')
        arr = np.array(im)
        ys, xs = np.where(arr[:, :, 3] > 16)
        x0 = max(0, int(xs.min()) - PAD); y0 = max(0, int(ys.min()) - PAD)
        x1 = min(im.width, int(xs.max()) + 1 + PAD); y1 = min(im.height, int(ys.max()) + 1 + PAD)
        out = im.crop((x0, y0, x1, y1))
        a = np.array(out)[:, :, 3]
        ys, xs = np.where(a > 128)
        top, bottom = int(ys.min()), int(ys.max())
        span = bottom - top
        # 頭部水平範圍：只取頭頂往下 BAND 的高度內的透明像素，避開張開的手臂
        band_end = min(bottom, top + int(span * BAND))
        band = a[top:band_end + 1] > 128
        col = np.where(band.any(axis=0))[0]
        head_x = int((col.min() + col.max()) / 2)
        head_y = int(top + span * HEAD_RATIO)
        name_out = f'bukiyou-{index}.png'
        out.save(os.path.join(OUT, name_out))
        group.append({
            'file': name_out, 'sheet': 'bukiyou/character', 'name': name, 'intact': True,
            'w': out.width, 'h': out.height, 'headX': head_x, 'headY': head_y,
            'source': [x0, y0],
        })
        print(f'{name_out}: {out.width}x{out.height}  head=({head_x},{head_y})  {name}')
    manifest['bukiyou'] = group
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print('→ cast.json 的 bukiyou 群組已更新')


main()

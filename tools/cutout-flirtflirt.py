#!/usr/bin/env python3
"""FLIRTFLIRT：官方角色立繪去邊存檔。

官方網站（lastboss-anime.com）的角色頁給的是 440×550 的透明 PNG 站姿立繪，
每個角色一張（core_sys/images/main/cont/chara/<key>-stand.png）。這裡做的是：
  1. 裁到角色的實際外框（留 4 像素緩衝），去掉四周空白。
  2. 算出頭部位置（跟 recut-cast.cjs 同一套算法），供縮圖圖集取臉。
  3. 輸出 assets/ref/cast/flirtflirt-N.png，並更新 cast.json。

角色對照表取自官網 charaData（名稱依官方日文，姓名之間不空格）。
輸出 assets/ref/cast/flirtflirt-0..24.png，並更新 assets/ref/cast/cast.json。
用法：python3 tools/cutout-flirtflirt.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/flirtflirt')
MANIFEST = os.path.join(OUT, 'cast.json')

# 官網 charaData 的順序（chara01 是ルファス，其餘照官網出現順序）
CHARS = [
    ('chara01', 'ルファス・マファール'),
    ('chara02', 'ディーナ'),
    ('chara03', 'アリエス'),
    ('chara04', 'リーブラ'),
    ('chara05', 'アイゴケロス'),
    ('chara06', 'パルテノス'),
    ('chara07', 'ウィルゴ'),
    ('chara16', 'カルキノス'),
    ('chara17', 'スコルピウス'),
    ('chara18', 'カストール'),
    ('chara23', 'サジタリウス'),
    ('chara24', 'レオン'),
    ('chara08', '剣王・アリオト'),
    ('chara09', '賢王・メグレズ'),
    ('chara10', '天空王・メラク'),
    ('chara11', '吸血姫・ベネトナシュ'),
    ('chara19', 'ミザール'),
    ('chara20', '量産型リーブラ'),
    ('chara15', '南十字瀬衣'),
    ('chara12', '魔神王オルム'),
    ('chara13', 'マルス'),
    ('chara14', 'ユピテル'),
    ('chara21', 'テラ'),
    ('chara22', 'ルーナ'),
    ('chara25', 'メルクリウス'),
]


def main():
    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    group = []
    for index, (key, name) in enumerate(CHARS):
        im = Image.open(os.path.join(REF, f'{key}-stand.png')).convert('RGBA')
        arr = np.array(im)
        a = arr[:, :, 3]
        ys, xs = np.where(a > 16)
        pad = 4
        x0 = max(0, int(xs.min()) - pad); y0 = max(0, int(ys.min()) - pad)
        x1 = min(im.width, int(xs.max()) + 1 + pad); y1 = min(im.height, int(ys.max()) + 1 + pad)
        out = im.crop((x0, y0, x1, y1))
        name_out = f'flirtflirt-{index}.png'
        out.save(os.path.join(OUT, name_out))

        arr2 = np.array(out)[:, :, 3]
        ys, xs = np.where(arr2 > 128)
        height = ys.max() - ys.min() + 1
        band = ys < ys.min() + height * 0.16
        head_x = int(round(xs[band].mean())) if band.any() else int((xs.min() + xs.max()) / 2)
        head_y = int(round(height * 0.105))
        group.append({
            'file': name_out, 'sheet': 'flirtflirt', 'name': name, 'intact': True,
            'w': out.width, 'h': out.height, 'headX': head_x, 'headY': head_y,
            'source': [x0, y0],
        })
        print(f'{name_out}: {out.width}x{out.height}  head=({head_x},{head_y})  {name}')
    manifest['flirtflirt'] = group
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print('→ cast.json 的 flirtflirt 群組已更新')


main()

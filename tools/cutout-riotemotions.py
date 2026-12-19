#!/usr/bin/env python3
"""RIOT OF EMOTIONS「One for Everything」五位主唱：官方角色視覺去背、裁切、定位頭部。

素材來源：RIOT MUSIC 官方網站每位藝人的 detail 圖（/_assets/images/pages/artist/detail/*.png，
本來就帶透明背景，角色是整張已擺好姿勢的立繪）。

做法：
  1. 依 alpha 通道裁掉多餘留白，保留整張立繪（cast.json 的 intact）。
  2. 用膚色找出臉的位置（頭部在整張立繪的上半段），當 Ken Burns 鏡頭的目標點。
  3. 輸出 assets/ref/cast/riotem-0..4.png，並把卡司寫進 assets/ref/cast/cast.json。

用法：python3 tools/cutout-riotemotions.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/riot/riot-of-emotions')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
SHEET = 'riotemotions'

# 索引順序＝PV 卡司順序＝專輯署名順序；道明寺ここあ是這首的主唱
CHARS = [
    ('cocoa.png', '道明寺ここあ'),
    ('saki.png', '芦澤サキ'),
    ('iori.png', '松永依織'),
    ('yuka.png', '長瀬有花'),
    ('suzuna.png', '凪原涼菜'),
]

# 膚色（動漫臉部的常見色階），用來定位五官
SKIN = ((np.array([248, 196, 186]), np.array([255, 232, 226])),
        (np.array([228, 178, 166]), np.array([248, 216, 210])))


def face_box(rgba):
    """在立繪上半段找膚色像素的最大群集，回傳臉的方框"""
    h, w = rgba.shape[:2]
    rgb = rgba[:, :, :3].astype(np.int16)
    mask = np.zeros((h, w), bool)
    for lo, hi in SKIN:
        mask |= np.all(rgb >= lo, axis=2) & np.all(rgb <= hi, axis=2)
    # 膚色只取頭部區域：立繪上緣往下 28% 之内
    mask[int(h * 0.28):] = False
    if not mask.any():
        return None
    ys, xs = np.nonzero(mask)
    # 只留最上方的膚色團（額頭與臉），忽略手背等
    top = ys.min()
    keep = ys < top + max(12, (ys.max() - top) * 0.45)
    ys, xs = ys[keep], xs[keep]
    return xs.min(), ys.min(), xs.max(), ys.max()


def main():
    os.makedirs(OUT, exist_ok=True)
    entries = []
    for idx, (src, name) in enumerate(CHARS):
        im = Image.open(os.path.join(REF, src)).convert('RGBA')
        alpha = im.getchannel('A')
        bbox = alpha.getbbox()
        im = im.crop(bbox)
        w, h = im.size
        rgba = np.array(im)
        fb = face_box(rgba)
        if fb:
            fx0, fy0, fx1, fy1 = fb
            head_x = int((fx0 + fx1) / 2)
            head_y = int((fy0 + fy1) / 2)
        else:
            head_x, head_y = w // 2, int(h * 0.11)
        file = f'riotem-{idx}.png'
        im.save(os.path.join(OUT, file), optimize=True)
        entries.append({
            'file': file,
            'sheet': f'riot/riot-of-emotions/{src}',
            'name': name,
            'intact': True,
            'w': w,
            'h': h,
            'headX': head_x,
            'headY': head_y,
            'source': [bbox[0], bbox[1]],
        })
        print(f'{file}  {name}  {w}x{h}  head=({head_x},{head_y})')

    with open(MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    manifest[SHEET] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(f'→ cast.json[{SHEET}] = {len(entries)} 人')


if __name__ == '__main__':
    main()

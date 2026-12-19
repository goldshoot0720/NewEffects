#!/usr/bin/env python3
"""TVアニメ「友達の妹が俺にだけウザい」五人の公式キャラクタービジュアルを
立ち絵として切り出し、cast.json に登録する。

素材：assets/ref/imouza/*.png
  アニメ公式サイト（https://www.imouza-animation.com/character/）の公式キャラクタービジュアル。
  背景は元から透過済みで、人物は整ったポーズの立ち絵（cast.json の intact）。

做法：
  1. alpha 通道で余白をトリミングし、立ち絵全体をそのまま残す（intact）。
  2. 肤色のPixelsで顔の位置を出し、Ken Burns 鏡頭のアンカーにする。
  3. assets/ref/cast/imouza-0..4.png を出力し、cast.json に imouza 群を登録する。

用法：python3 tools/cutout-imouza.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/imouza')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
SHEET = 'imouza'

# 索引順序＝PV 卡司順序：先是小日向彩羽（主角），再來是明照、真白、乙馬、菫。
CHARS = [
    ('iroha-kohinata.png', '小日向彩羽'),
    ('akiteru-oboshi.png', '大星明照'),
    ('mashiro-tsukinomori.png', '月ノ森真白'),
    ('ozuma-kohinata.png', '小日向乙馬'),
    ('sumire-kageishi.png', '影石菫'),
]

# 肤色（動漫臉部的常見色階），用來定位五官
SKIN = ((np.array([248, 196, 186]), np.array([255, 232, 226])),
        (np.array([228, 178, 166]), np.array([248, 216, 210])))


def face_box(rgba):
    """在立繪上半段找肤色像素的最大群集，回傳臉的方框"""
    h, w = rgba.shape[:2]
    rgb = rgba[:, :, :3].astype(np.int16)
    mask = np.zeros((h, w), bool)
    for lo, hi in SKIN:
        mask |= np.all(rgb >= lo, axis=2) & np.all(rgb <= hi, axis=2)
    # 肤色只取头部区域：立繪上緣往下 30% 之內
    mask[int(h * 0.30):] = False
    if not mask.any():
        return None
    ys, xs = np.nonzero(mask)
    # 只留最上方的肤色团（額頭與臉），忽略手背等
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
        file = f'imouza-{idx}.png'
        im.save(os.path.join(OUT, file), optimize=True)
        entries.append({
            'file': file,
            'sheet': f'imouza/{src}',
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
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json[{SHEET}] = {len(entries)} 人')


if __name__ == '__main__':
    main()

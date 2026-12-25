#!/usr/bin/env python3
"""根羽清ココロ（ロート製薬公式Vtuber）的官方全身立繪切圖、cast 註冊與頭像。

素材：assets/ref/kiratto-eyes/src/raw-kokoro.png（ロート製薬官方角色頁的立繪，存自 Wayback Machine
的 kv 圖；角色設計藤ちょこ，官方頁 https://www.rohto.co.jp/company/vision/0610day/nebaseicocoro/）。
原圖背景是粉藍六角光暈與橘色窗框、不是透明底，所以用 rembg 的兩個模型各跑一次遮罩再取交集：
  isnet-anime          正確排除右側六角光暈與白色漸層，但把左上的橘色窗框誤判成前景；
  birefnet-general-lite 正確排除窗框與長條，但把抬起的右手與身體之間的白色光暈留成前景。
交集（alpha ≥ 200 且 ≥ 200）後補小洞、去小碎塊、羽化 0.6px，得到乾淨的透明全身切圖。
全身照原比例縮到高 1700px（intact，已擺好姿勢的整張立繪）。

輸出：
  assets/ref/cast/nebasei-0.png    透明全身切圖（intact）
  assets/ref/cast/cast.json        登錄 nebasei 群
  assets/ref/cast/portraits.webp   追加 96×96 頭像（接在圖集末尾，不重跑 recut-cast）

用法：python3 tools/cutout-kokoro.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets/ref/kiratto-eyes/src/raw-kokoro.png')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
PORTRAITS = os.path.join(OUT, 'portraits.webp')
PORTRAIT_SIZE = 96

NAME = '根羽清ココロ'
COLOR = '#2f7fd8'
FACE = (840, 258)          # 原圖中雙眼之間（頭部錨點）
TARGET_H = 1700            # 全身切圖高度
PAD_RATIO = 0.009


def masks(img):
    """回傳兩模型遮罩的交集（bool）。"""
    from rembg import new_session, remove
    rgb = img.convert('RGB')
    a = np.array(remove(rgb, session=new_session('isnet-anime'), alpha_matting=False))[..., 3]
    b = np.array(remove(rgb, session=new_session('birefnet-general-lite'), alpha_matting=False))[..., 3]
    fg = (a >= 200) & (b >= 200)
    fg = ndimage.binary_closing(fg, iterations=1)
    lab, n = ndimage.label(fg)
    sizes = ndimage.sum(fg, lab, range(1, n + 1))
    for i, s in enumerate(sizes, start=1):
        if s < 800:
            fg[lab == i] = False
    inv = ~fg
    lab2, n2 = ndimage.label(inv)
    sizes2 = ndimage.sum(inv, lab2, range(1, n2 + 1))
    for i, s in enumerate(sizes2, start=1):
        if s < 300:
            fg[lab2 == i] = True
    return fg


def cut(img, fg, face):
    """裁掉透明邊界並補留白，回傳 (影像, 原圖裁切位置, 頭部錨點)。"""
    ys, xs = np.nonzero(fg)
    min_x, max_x = int(xs.min()), int(xs.max())
    min_y, max_y = int(ys.min()), int(ys.max())
    h = max_y - min_y + 1
    pad = max(5, int(np.ceil(h * PAD_RATIO)))
    w = max_x - min_x + 1 + 2 * pad
    out_h = h + 2 * pad
    arr = np.array(img.convert('RGBA'))
    alpha = ndimage.gaussian_filter((fg * 255).astype(np.float32), 0.6)
    alpha = np.clip(alpha, 0, 255).astype(np.uint8)
    out = np.zeros((out_h, w, 4), dtype=np.uint8)
    out[pad:pad + h, pad:pad + (max_x - min_x + 1)] = arr[min_y:max_y + 1, min_x:max_x + 1]
    out[pad:pad + h, pad:pad + (max_x - min_x + 1), 3] = alpha[min_y:max_y + 1, min_x:max_x + 1]
    sprite = Image.fromarray(out, 'RGBA')
    scale = TARGET_H / sprite.height
    size = (int(round(sprite.width * scale)), TARGET_H)
    sprite = sprite.resize(size, Image.LANCZOS)
    head = (int(round((face[0] - min_x + pad) * scale)), int(round((face[1] - min_y + pad) * scale)))
    return sprite, (min_x - pad, min_y - pad), head


def append_portraits(images, heads, start_index):
    """把 96×96 頭像接在 portraits.webp 末尾，回傳各角色使用的索引。"""
    atlas = Image.open(PORTRAITS).convert('RGBA')
    cell = PORTRAIT_SIZE
    cols = atlas.width // cell
    old_rows = atlas.height // cell
    total = start_index + len(images)
    rows = max(old_rows, (total + cols - 1) // cols)
    out = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0))
    out.paste(atlas, (0, 0))
    for k, (img, head) in enumerate(zip(images, heads)):
        idx = start_index + k
        cx, cy = head
        size = min(img.width, int(round(img.height * 0.3)))
        left = max(0, min(img.width - size, int(round(cx - size * 0.5))))
        top = max(0, min(img.height - size, int(round(cy - size * 0.4))))
        crop = img.crop((left, top, left + size, top + size)).resize((cell, cell), Image.LANCZOS)
        out.paste(crop, ((idx % cols) * cell, (idx // cols) * cell))
    out.save(PORTRAITS, 'WEBP', quality=92, method=6)
    return list(range(start_index, start_index + len(images)))


def main():
    os.makedirs(OUT, exist_ok=True)
    img = Image.open(SRC)
    fg = masks(img)
    sprite, (left, top), head = cut(img, fg, FACE)
    out_name = 'nebasei-0.png'
    sprite.save(os.path.join(OUT, out_name), optimize=True)
    entry = {
        'name': NAME, 'sheet': 'kiratto-eyes/src/raw-kokoro.png', 'file': out_name,
        'intact': True, 'w': sprite.width, 'h': sprite.height,
        'headX': head[0], 'headY': head[1], 'source': [left, top], 'color': COLOR,
    }
    print(f'{out_name}: {sprite.width}x{sprite.height} head=({head[0]},{head[1]}) {NAME}')

    cast = json.load(open(MANIFEST, encoding='utf-8'))
    existing = cast.get('nebasei') or []
    if existing and all('portrait' in e for e in existing):
        entry['portrait'] = existing[0]['portrait']
    else:
        used = [e.get('portrait', -1) for group_entries in cast.values() for e in group_entries]
        start = max(used) + 1 if used else 0
        idxs = append_portraits([sprite], [head], start)
        entry['portrait'] = idxs[0]
        print('portraits appended at', idxs[0])

    cast['nebasei'] = [entry]
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('cast.json updated: nebasei x 1')


if __name__ == '__main__':
    main()

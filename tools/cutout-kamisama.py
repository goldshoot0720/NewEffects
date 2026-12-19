#!/usr/bin/env python3
"""神様ドォルズ：官方三面図切出透明立繪。

官方網站（kamisama-anime.jp／現由 Wayback 保存）的角色頁給的是一張 620×485 的
透明 PNG：左邊正面全身、中間背面全身、右邊正面與側���的臉。這裡要的是 PV 用的
正面全身立繪，所以：

  1. 用 alpha 連通區塊把正面全身挑出來（最高、且最靠左的那一塊）。
  2. 官方圖在角色後面有一層淡藍色的投影（和角色相接，所以會被判成同一塊），
     把顏色接近投影色、而且本身半透明的部分清掉，免得上了舞台變成藍色幽靈。
  3. 裁到角色外框，輸出 assets/ref/cast/kamisama-N.png，並更新 cast.json。

輸出 assets/ref/cast/kamisama-0..7.png，並更新 assets/ref/cast/cast.json。
用法：python3 tools/cutout-kamisama.py
"""
import json
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/kamisama')
MANIFEST = os.path.join(OUT, 'cast.json')

# 索引順序＝PV 卡司順序（＝電視東京角色頁的順序）
CHARS = [
    ('1-kyohei.png', '枸雅匡平'),
    ('2-utao.png', '枸雅詩緒'),
    ('3-hibino.png', '史場日々乃'),
    ('4-aki.png', '枸雅阿幾'),
    ('5-koshiro.png', '日向勾司朗'),
    ('6-kirio.png', '桐生'),
    ('7-kuuko.png', '空張久羽子'),
    ('8-mahiru.png', '日向まひる'),
]

MIN_BODY_H = 380     # 正面全身至少要這麼高（臉的圓形視窗只有 180 左右）
SHADOW_TOL = 46      # 投影色誤差
SHADOW_ALPHA = 120  # 投影是半透明的，角色本體不透明


def components(mask):
    """回傳每個 alpha 連通區塊的 (像素數, left, top, right, bottom)"""
    h, w = mask.shape
    seen = np.zeros((h, w), dtype=bool)
    out = []
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or seen[y, x]:
                continue
            q = deque([(y, x)])
            seen[y, x] = True
            n = 0
            lo, hi, top, bot = x, x, y, y
            while q:
                cy, cx = q.popleft()
                n += 1
                lo = min(lo, cx); hi = max(hi, cx)
                top = min(top, cy); bot = max(bot, cy)
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            q.append((ny, nx))
            out.append((n, lo, top, hi, bot))
    return out


def shadow_color(rgb, alpha):
    """找出投影色：半透明像素裡最常見的顏色"""
    low = (alpha > 5) & (alpha < 120)
    if low.sum() < 50:
        return None
    cols = rgb[:, :, :3][low].reshape(-1, 3).astype(np.int32)
    key = (cols[:, 0] << 16) | (cols[:, 1] << 8) | cols[:, 2]
    vals, counts = np.unique(key, return_counts=True)
    best = int(vals[int(np.argmax(counts))])
    return np.array([(best >> 16) & 255, (best >> 8) & 255, best & 255], dtype=np.float32)


def cut(rgb):
    """回傳 (alpha, 角色在原圖的外框)"""
    alpha = rgb[:, :, 3].astype(np.float32)
    mask = alpha > 10
    bodies = [c for c in components(mask) if (c[4] - c[2]) >= MIN_BODY_H]
    if not bodies:
        raise RuntimeError('找不到正面全身')
    # 正面全身＝最高且最靠左的那一塊
    body = sorted(bodies, key=lambda c: (c[1], -(c[4] - c[2])))[0]

    out_alpha = alpha.copy()
    sh = shadow_color(rgb, alpha)
    if sh is not None:
        d = np.sqrt(((rgb[:, :, :3].astype(np.float32) - sh) ** 2).sum(axis=2))
        drop = (d < SHADOW_TOL) & (alpha < SHADOW_ALPHA)
        out_alpha[drop] = 0.0

    # 只留下角色那一塊，其他區塊（背面、臉）不要
    keep = np.zeros_like(mask)
    h, w = mask.shape
    for y in range(max(0, body[2]), min(h, body[4] + 1)):
        for x in range(max(0, body[1]), min(w, body[3] + 1)):
            keep[y, x] = True
    out_alpha[~keep] = 0.0

    ys, xs = np.where(out_alpha > 16)
    return out_alpha, (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))


def main():
    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    group = []
    for index, (file, name) in enumerate(CHARS):
        im = Image.open(os.path.join(REF, file)).convert('RGBA')
        rgb = np.array(im)
        alpha, (x0, y0, x1, y1) = cut(rgb)
        pad = 4
        x0 = max(0, x0 - pad); y0 = max(0, y0 - pad)
        x1 = min(im.width, x1 + 1 + pad); y1 = min(im.height, y1 + 1 + pad)
        crop = rgb[y0:y1, x0:x1].copy()
        crop[:, :, 3] = alpha[y0:y1, x0:x1].astype(np.uint8)
        out = Image.fromarray(crop, 'RGBA')
        name_out = f'kamisama-{index}.png'
        out.save(os.path.join(OUT, name_out))

        # 頭部位置：跟 recut-cast.cjs 一樣，取上緣 16% 裡不透明像素的平均 x
        a = np.array(out)[:, :, 3]
        ys, xs = np.where(a > 128)
        height = ys.max() - ys.min() + 1
        band = ys < ys.min() + height * 0.16
        head_x = int(round(xs[band].mean())) if band.any() else int((xs.min() + xs.max()) / 2)
        head_y = int(round(height * 0.105))
        group.append({
            'file': name_out, 'sheet': 'kamisama', 'name': name, 'intact': True,
            'w': out.width, 'h': out.height, 'headX': head_x, 'headY': head_y,
            'source': [x0, y0],
        })
        print(f'{name_out}: {out.width}x{out.height}  head=({head_x},{head_y})  {name}')
    manifest['kamisama'] = group
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print('→ cast.json 的 kamisama 群組已更新')


main()

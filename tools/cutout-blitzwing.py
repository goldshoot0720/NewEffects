#!/usr/bin/env python3
"""RIOT MUSIC Blitz Wing／化ケドル 六人：官方角色卡去背，切成透明立繪。

官方角色卡（/_assets/images/pages/artist/thumb/*.png，720×888）的背景是單一平塗色，
角色本身有線稿描邊。所以做法是：
  1. 取角落的背景色（整張圖只有一種平塗底色）。
  2. 從四邊往內填背景色（顏色要非常接近底色才填），遇到線稿就停下來。
  3. 被角色圍住、顏色又跟底色一樣的封閉區塊算角色，不然衣服會破洞。
  4. 邊界做色彩距離羽化，去掉反鋸齒殘留的底色邊。

顏色容差抓得很緊（8），是因為同色系的衣服（例如なる子的黃色毛衣）離底色只有
三十上下，容差一放大就會把衣服一起吃掉。

輸出 assets/ref/cast/blitzwing-0..5.png，並更新 assets/ref/cast/cast.json。
用法：python3 tools/cutout-blitzwing.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/riot/blitzwing')
MANIFEST = os.path.join(OUT, 'cast.json')

# 索引順序＝PV 卡司順序；松永依織是這首的主唱
CHARS = [
    ('iori.png', '松永依織'),
    ('jill.png', '蜜乃木ジル'),
    ('cocoa.png', '道明寺ここあ'),
    ('tenisu.png', '髑髏てにす'),
    ('noburi.png', '山ン本のぶり'),
    ('nasuko.png', '玉藻なすこ'),
]

TOL = 8         # 底色容差：只吃「幾乎一模一樣」的像素
EDGE_T = 16     # 線稿的梯度門檻：角色有描邊，背景填充碰到描邊就停
HOLE_MIN = 400  # 被角色圍住的背景洞最小面積
FEATHER_LO = 4  # 羽化：距離底色 4 內算全透明
FEATHER_HI = 20 # 距離底色 20 算全不透明


def flat_bg(rgb):
    """背景是單一平塗色：取四角的中位數"""
    h, w, _ = rgb.shape
    corners = np.concatenate([
        rgb[0, :w], rgb[h - 1, :w], rgb[:h, 0], rgb[:h, w - 1],
    ]).astype(np.float32)
    return np.median(corners, axis=0)


def edges(rgb):
    """灰階的梯度幅值：角色的描邊會形成一道牆"""
    gray = rgb.astype(np.float32) @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    gx = np.zeros_like(gray)
    gy = np.zeros_like(gray)
    gx[:, 1:-1] = gray[:, 2:] - gray[:, :-2]
    gy[1:-1, :] = gray[2:, :] - gray[:-2, :]
    return np.sqrt(gx * gx + gy * gy)


def flood(free, h, w):
    """從四邊往內擴散，只能走 free=True 的像素"""
    reach = np.zeros((h, w), dtype=bool)
    stack = []
    for x in range(w):
        stack += [(0, x), (h - 1, x)]
    for y in range(h):
        stack += [(y, 0), (y, w - 1)]
    for (y, x) in stack:
        if free[y, x] and not reach[y, x]:
            reach[y, x] = True
    while stack:
        y, x = stack.pop()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and free[ny, nx] and not reach[ny, nx]:
                reach[ny, nx] = True
                stack.append((ny, nx))
    return reach


def cut(rgb):
    """回傳 alpha 遮罩：0 是背景，255 是角色"""
    h, w, _ = rgb.shape
    bg = flat_bg(rgb)
    diff = rgb.astype(np.float32) - bg
    d = np.sqrt((diff ** 2).sum(axis=2))
    # 背景填充只能在「顏色幾乎就是底色」且「不是線稿」的地方走
    free = (d < TOL) & (edges(rgb) < EDGE_T)
    reach = flood(free, h, w)
    # 被角色圍住、顏色又跟底色一樣的封閉區塊算角色，不然衣服會破洞
    seen = np.zeros((h, w), dtype=bool)
    holes = np.zeros((h, w), dtype=bool)
    for sy in range(h):
        for sx in range(w):
            if reach[sy, sx] or seen[sy, sx]:
                continue
            comp = [(sy, sx)]
            seen[sy, sx] = True
            while comp:
                y, x = comp.pop()
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and free[ny, nx]:
                        seen[ny, nx] = True
                        comp.append((ny, nx))
            if len(comp) >= HOLE_MIN:
                holes[sy, sx] = True
    bgmask = reach & ~holes
    alpha = np.where(bgmask, 0.0, 255.0).astype(np.float32)
    # 邊界羽化：貼著底色的地方依色彩距離淡出，消掉反鋸齒殘留的底色邊
    edge = np.zeros((h, w), dtype=bool)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        edge |= np.roll(bgmask, dy, axis=0) | np.roll(bgmask, dx, axis=1)
    band = edge & (alpha > 0)
    alpha[band] = np.clip((d[band] - FEATHER_LO) / (FEATHER_HI - FEATHER_LO), 0, 1) * 255
    return alpha


def main():
    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    if any(m['file'].endswith('-full.png') for m in manifest.get('blitzwing', [])):
        print('保留現有全身立繪，略過半身圖切割。')
        return
    group = []
    for index, (file, name) in enumerate(CHARS):
        im = Image.open(os.path.join(REF, file)).convert('RGB')
        rgb = np.array(im)
        alpha = cut(rgb)
        out = Image.fromarray(np.dstack([rgb, alpha.astype(np.uint8)]), 'RGBA')
        arr = np.array(out)
        ys, xs = np.where(arr[:, :, 3] > 16)
        pad = 6
        x0 = max(0, int(xs.min()) - pad); y0 = max(0, int(ys.min()) - pad)
        x1 = min(out.width, int(xs.max()) + 1 + pad); y1 = min(out.height, int(ys.max()) + 1 + pad)
        out = out.crop((x0, y0, x1, y1))
        name_out = f'blitzwing-{index}.png'
        out.save(os.path.join(OUT, name_out))
        # 頭部位置：取上半部最寬的一段（臉在頭髮上緣附近），用眼睛高度的估算
        a = np.array(out)[:, :, 3]
        ys, xs = np.where(a > 128)
        head_y = int(ys.min() + (ys.max() - ys.min()) * 0.10)
        head_x = int((xs.min() + xs.max()) / 2)
        group.append({
            'file': name_out, 'sheet': 'riot/blitzwing', 'name': name, 'intact': True,
            'w': out.width, 'h': out.height, 'headX': head_x, 'headY': head_y,
            'source': [x0, y0],
        })
        print(f'{name_out}: {out.width}x{out.height}  head=({head_x},{head_y})')
    manifest['blitzwing'] = group
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print('→ cast.json 的 blitzwing 群組已更新')


main()

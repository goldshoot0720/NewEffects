#!/usr/bin/env python3
"""長瀬有花：從 RIOT MUSIC 官方框架卡切出透明全身立繪，並寫進 cast.json。

素材來源：RIOT MUSIC 官方「フレームムカード」A 版
（https://d1tmgdzc7n7noy.cloudfront.net/wp-content/uploads/2023/08/フレームムカード_A.jpg）
存成 assets/ref/riot/nagase.jpg。

A 版是乾淨的平塗底色（米白＋淺黃的斜切三角），跟其他 RIOT MUSIC 角色卡一樣，
所以沿用 tools/cutout-blitzwing.py 的做法：
  1. 去掉卡片上下黑色的 UI 條
  2. 取兩個出現最多的顏色當背景色
  3. 從四邊往內填背景色（容差內才填），遇到角色就停下來
  4. 被角色圍住、顏色又跟背景一樣的封閉區塊也挖掉
  5. 邊界做一點羽化，避免鋸齒殘留的底色邊

輸出 assets/ref/cast/nagase-0.png，並更新 assets/ref/cast/cast.json 的 nagase 群組。
用法：python3 tools/cutout-nagase.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/riot')
MANIFEST = os.path.join(OUT, 'cast.json')
SOURCE = os.path.join(REF, 'nagase.jpg')
NAME = '長瀬有花'
FILE = 'nagase-0.png'

TOL = 60        # 背景色的鬆散容差（真正的界線交給線稿擋）
EDGE_T = 16     # 線稿的梯度門檻：角色有描邊，背景填充碰到描邊就停
HOLE_MIN = 400  # 被角色圍住的背景洞最小面積
FEATHER_LO = 6
FEATHER_HI = 34
DARK = 90       # 卡片上下 UI 條的亮度上限
INSET = 16     # 卡面往內縮，避免卡框的細邊留進去


def palette(rgb):
    """取兩個出現最多的顏色當背景（兩個平塗三角形）"""
    flat = rgb.reshape(-1, 3).astype(np.int32)
    key = (flat[:, 0] << 16) | (flat[:, 1] << 8) | flat[:, 2]
    vals, counts = np.unique(key, return_counts=True)
    order = np.argsort(-counts)
    cols = []
    for i in order:
        c = np.array([(int(vals[i]) >> 16) & 255, (int(vals[i]) >> 8) & 255, int(vals[i]) & 255])
        if all(np.abs(c - o).sum() > 24 for o in cols):
            cols.append(c)
        if len(cols) == 2:
            break
    return np.array(cols, dtype=np.float32)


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
            ny, nx = y + dx, x + dy
            if 0 <= ny < h and 0 <= nx < w and free[ny, nx] and not reach[ny, nx]:
                reach[ny, nx] = True
                stack.append((ny, nx))
    return reach


def card_interior(rgb):
    """去掉上下黑色的 UI 條與卡片外的白邊，回傳裁切框 (x0, y0, x1, y1)。

    卡片是斜擺的，所以逐欄找深色橫條：上下兩條 UI 條之間就是卡面。
    """
    h, w, _ = rgb.shape
    dark = rgb.astype(np.int32).sum(axis=2) < DARK * 3
    tops, bottoms, cols = [], [], []
    for x in range(w):
        rows = np.where(dark[:, x])[0]
        if not len(rows):
            continue
        runs = []
        start = prev = rows[0]
        for r in rows[1:]:
            if r > prev + 1:
                runs.append((start, prev))
                start = r
            prev = r
        runs.append((start, prev))
        if len(runs) >= 2:
            top, bottom = runs[0][1] + 1, runs[-1][0]
            # 只留下「上條在畫面上半、下條在下半」的欄位（卡片外框的陰影會誤判）
            if top < h // 2 and bottom > h // 2:
                tops.append(top)
                bottoms.append(bottom)
                cols.append(x)
    if not cols:
        return 0, 0, w, h
    y0 = int(max(tops)) + INSET
    y1 = int(min(bottoms)) - INSET
    x0 = int(min(cols)) + INSET
    x1 = int(max(cols)) + 1 - INSET
    return x0, y0, x1, y1


def cut(rgb):
    """回傳 alpha 遮罩：0 是背景，255 是角色"""
    h, w, _ = rgb.shape
    bg = palette(rgb)
    diff = rgb.astype(np.float32)[:, :, None, :] - bg[None, None, :, :]
    d = np.sqrt((diff ** 2).sum(axis=3)).min(axis=2)
    free = (d < TOL) & (edges(rgb) < EDGE_T)
    reach = flood(free, h, w)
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
    edge = np.zeros((h, w), dtype=bool)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        edge |= np.roll(bgmask, dy, axis=0) | np.roll(bgmask, dx, axis=1)
    band = edge & (alpha > 0)
    alpha[band] = np.clip((d[band] - FEATHER_LO) / (FEATHER_HI - FEATHER_LO), 0, 1) * 255
    return alpha


def main():
    im = Image.open(SOURCE).convert('RGB')
    rgb = np.array(im)
    x0, y0, x1, y1 = card_interior(rgb)
    print(f'卡面：{x1 - x0}x{y1 - y0} @ ({x0},{y0})')
    inner = rgb[y0:y1, x0:x1]
    alpha = cut(inner)
    out = Image.fromarray(np.dstack([inner, alpha.astype(np.uint8)]), 'RGBA')
    arr = np.array(out)
    ys, xs = np.where(arr[:, :, 3] > 16)
    pad = 6
    bx0 = max(0, int(xs.min()) - pad)
    by0 = max(0, int(ys.min()) - pad)
    bx1 = min(out.width, int(xs.max()) + 1 + pad)
    by1 = min(out.height, int(ys.max()) + 1 + pad)
    out = out.crop((bx0, by0, bx1, by1))
    out.save(os.path.join(OUT, FILE))

    a = np.array(out)[:, :, 3]
    ys, xs = np.where(a > 128)
    head_y = int(ys.min() + (ys.max() - ys.min()) * 0.10)
    head_x = int((xs.min() + xs.max()) / 2)

    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    manifest['nagase'] = [{
        'file': FILE, 'sheet': 'riot/nagase', 'name': NAME, 'intact': True,
        'w': out.width, 'h': out.height, 'headX': head_x, 'headY': head_y,
        'source': [int(x0 + bx0), int(y0 + by0)],
    }]
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(f'{FILE}: {out.width}x{out.height}  head=({head_x},{head_y})')
    print('→ cast.json 的 nagase 群組已更新')


if __name__ == '__main__':
    main()

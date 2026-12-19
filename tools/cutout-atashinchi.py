#!/usr/bin/env python3
"""あたしンち（けらえいこ／シンエイ）タチバナ家四人の公式KVから立ち絵を切り出す。

素材：assets/ref/atashinchi/kv.png
  シンエイ動画「あたしンち30周年特設サイト」のキービジュアル（背景は透過済み）。
  左から 母・みかん・ユズヒコ・父 が横一列に立っており、旗飾りは上端だけにある。

手順：
  1. キャラごとの横位置（KV上の座標）で切り出す。
  2. 連結成分を取り、最大の成分だけを残す（母の頭上の旗飾りや、
     父の足元の著作権表記のように、キャラと無関係な小块を落とす）。
  3. 透明な余白をトリミングして assets/ref/cast/atashinchi-0..3.png へ書き出す。
  4. cast.json に atashinchi 群（名前・切圖檔名・headX/headY）を登録する。

headX/headY は pv.js が顔を画面内に保つアンカー。
この手は頭身が小さいちびキャラなので、既有の立ち絵（頭頂から 9%）ではなく
「目の位置」を目視で決めて比率として写在している。

用法：python3 tools/cutout-atashinchi.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/atashinchi')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
KV = os.path.join(REF, 'kv.png')

# (檔名, 名前, KV 上の x 範圍, 頭頂から目までの比率)
CHARS = [
    ('haha', '母', 40, 470, 0.385),
    ('mikan', 'みかん', 470, 790, 0.360),
    ('yuzuhiko', 'ユズヒコ', 795, 1130, 0.360),
    ('chichi', '父', 1140, 1440, 0.310),
]


def components(mask):
    """8 連結の連結成分（numpy だけで実装）"""
    h, w = mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    current = 0
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or labels[y, x]:
                continue
            current += 1
            stack = [(y, x)]
            labels[y, x] = current
            while stack:
                cy, cx = stack.pop()
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not labels[ny, nx]:
                            labels[ny, nx] = current
                            stack.append((ny, nx))
    return labels, current


def erode(mask, r=2):
    """r ピクセルの十字形で膨張（收縮）"""
    out = mask.copy()
    for _ in range(r):
        nxt = out.copy()
        nxt[1:, :] &= out[:-1, :]
        nxt[:-1, :] &= out[1:, :]
        nxt[:, 1:] &= out[:, :-1]
        nxt[:, :-1] &= out[:, 1:]
        out = nxt
    return out


def dilate(mask, r=2):
    out = mask.copy()
    for _ in range(r):
        nxt = out.copy()
        nxt[1:, :] |= out[:-1, :]
        nxt[:-1, :] |= out[1:, :]
        nxt[:, 1:] |= out[:, :-1]
        nxt[:, :-1] |= out[:, 1:]
        out = nxt
    return out


def strip_bunting(im):
    """頭上の旗飾りを色相で見分けて落とす。

    旗は 黄(約50度)・緑(約76度)・青緑(約180度)・桃(約351度)。
    キャラの髪と肌は色相 15〜20 度に偏るので混ざらない。
    対象は上端 22% の帯だけで、みかんの桃色のほっぺや母の口は下にあるので残す。
    """
    rgba = np.array(im).astype(np.float32)
    h, w = rgba.shape[:2]
    band = max(1, int(h * 0.22))
    mx = rgba[:, :, :3].max(axis=2)
    mn = rgba[:, :, :3].min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    r, g, b = rgba[:, :, 0], rgba[:, :, 1], rgba[:, :, 2]
    hue = np.zeros_like(r)
    d = mx - mn
    nz = d > 0
    rm = (mx == r) & nz
    gm = (mx == g) & nz
    bm = (mx == b) & nz
    hue[rm] = (60 * ((g[rm] - b[rm]) / d[rm])) % 360
    hue[gm] = 60 * ((b[gm] - r[gm]) / d[gm] + 2)
    hue[bm] = 60 * ((r[bm] - g[bm]) / d[bm] + 4)
    flag = ((hue >= 40) & (hue <= 115)) | ((hue >= 160) & (hue <= 215)) | (hue >= 320)
    drop = flag & (sat > 0.18)
    drop[band:] = False
    alpha = rgba[:, :, 3]
    alpha[drop] = 0
    return Image.fromarray(rgba.astype(np.uint8), 'RGBA')


def cut(im, x0, x1):
    """x 範囲だけ切って、キャラだけを残した RGBA

    旗飾りの紐（3px くらい）は母・父の髪に接触している。-components だけでは
    キャラと旗飾りが一つの塊になってしまうので、いったん縮絵してから連結成分を取り、
    最大の成分（＝キャラ）だけを残す。最後に元の輪郭へ戻す。
    """
    rgba = np.array(im)
    sub = rgba[:, x0:x1 + 1].copy()
    alpha = sub[:, :, 3]
    mask = alpha > 16
    core = erode(mask, 2)
    labels, count = components(core)
    if not count:
        raise SystemExit(f'x {x0}-{x1} にキャラが見つかりません')
    sizes = [(int((labels == i).sum()), i) for i in range(1, count + 1)]
    keep = max(sizes)[1]
    body = dilate(labels == keep, 2)
    sub[:, :, 3] = np.where(body & mask, alpha, 0).astype(np.uint8)
    return Image.fromarray(sub, 'RGBA')


def trim(im, pad=6):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 16)
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(im.width, int(xs.max()) + 1 + pad)
    y1 = min(im.height, int(ys.max()) + 1 + pad)
    return im.crop((x0, y0, x1, y1)), (x0, y0)


def main():
    im = Image.open(KV).convert('RGBA')
    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    group = []
    for index, (key, name, x0, x1, eye_ratio) in enumerate(CHARS):
        piece, (sx, sy) = trim(cut(im, x0, x1))
        piece, (dx, dy) = trim(strip_bunting(piece))
        sx = x0 + sx + dx
        sy = sy + dy
        file = f'atashinchi-{index}.png'
        piece.save(os.path.join(OUT, file))
        # 頭頂の上端 12% に含まれる像素の重心が頭部の中心
        arr = np.array(piece)
        alpha = arr[:, :, 3]
        top = max(1, int(piece.height * 0.12))
        ys, xs = np.where(alpha[:top] > 128)
        head_x = int(xs.mean()) if len(xs) else piece.width // 2
        head_y = int(piece.height * eye_ratio)
        group.append({
            'file': file, 'sheet': 'atashinchi/kv.png', 'name': name, 'intact': True,
            'w': piece.width, 'h': piece.height, 'headX': head_x, 'headY': head_y,
            'source': [sx, sy],
        })
        print(f'{file}: {piece.width}x{piece.height} head=({head_x},{head_y}) {name}')
    manifest['atashinchi'] = group
    # cast.json 是共用的檔案（別的工作階段也會改），先寫暫存檔再置換，
    # 避免寫到一半被中斷而留下壞掉的 JSON。
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    os.replace(tmp, MANIFEST)
    print('→ cast.json の atashinchi 群組已更新')


main()

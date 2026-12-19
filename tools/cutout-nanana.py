#!/usr/bin/env python3
"""TVアニメ『龍ヶ嬢七々々の埋蔵金』官方角色頁的十五人立繪切成角色圖，並登錄 cast.json。

素材：assets/ref/nanana/chara01.png ～ chara15.png
  官方角色頁（https://www.nanana.tv/character/）的每張角色卡，原圖已含 alpha。
  卡片版面固定：左上角是姓名／假名／聲優／介紹，右側是全身立繪，
  左下是三張表情差分，右下是背面圖。立繪是單一連通塊，可以直接切出來。

步驟：
  1. 依 alpha 取最大的「高瘦」連通塊（立繪），裁掉透明邊界。
  2. 補上與 tools/recut-cast.cjs 相同的留白，輸出 assets/ref/cast/nanana-0..14.png。
  3. headX／headY 用 recut-cast.cjs 的算法（髮區的平均 x、頭頂下 10.5%）。
  4. 十五人排成 1920×1080 的合圖 assets/ref/nanana/group.png 當歌詞 PV 的主視覺。
  5. 把十五人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  6. 在 assets/ref/cast/cast.json 登錄 nanana 群。

用法：/usr/bin/python3 tools/cutout-nanana.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/nanana')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'group.png')

# (編號, 名字, 聲優)　名字用官方角色頁的寫法，姓名之間不空格。
CHARS = [
    (1, '八真重護', '小野友樹'),
    (2, '龍ヶ嬢七々々', '田辺留依'),
    (3, '壱級天災', '阿澄佳奈'),
    (4, '星埜ダルク', '花澤香菜'),
    (5, '唯我一心', '興津和幸'),
    (6, '茨夕', '鈴木絵理'),
    (7, '徒然影虎', '早志勇紀'),
    (8, '不義雪姫', '能登麻美子'),
    (9, '椴松鷲', '鳥海浩輔'),
    (10, '真幌肆季', '内山夕実'),
    (11, '夢路百合香', '伊藤かな恵'),
    (12, '黒須参差', '櫻井浩美'),
    (13, '辻深鉄之進', '細谷佳正'),
    (14, '吉野咲希', '久野美咲'),
    (15, '戰場緋夜', '杉田智和'),
]

COVER_W, COVER_H = 1920, 1080
# 十五人分兩排：後排八人站得高一些，前排七人靠畫面下緣。
BACK_ROW, FRONT_ROW = 8, 7
BACK_H, FRONT_H = 500, 660
BACK_BASE, FRONT_BASE = 560, 1035


# 有些卡片右下角的小背面圖會跟立繪黏在一起（黒須参差的大衣尾端正好蓋到背面圖），
# 這種要手動切掉背面圖所在的區塊，座標是原圖座標。
EXCLUDE = {
    12: (812, 418, 980, 700),   # chara12 黒須参差：背面圖在右下角
}


def cut(path, exclude=None):
    """取出卡片右側的全身立繪，回傳 (影像, 裁切位置, 臉部錨點)。"""
    img = Image.open(path).convert('RGBA')
    arr = np.array(img)
    mask = arr[:, :, 3] >= 10
    if exclude:
        # 先把背面圖所在區塊從遮罩裡拿掉，再算連通塊，裁切框才不會留下空白。
        ex0, ey0, ex1, ey1 = exclude
        mask[ey0:ey1, ex0:ex1] = False
    labels, count = ndimage.label(mask, structure=np.ones((3, 3), int))
    objs = ndimage.find_objects(labels)
    height, width = mask.shape
    best = None
    for i, sl in enumerate(objs):
        ys, xs = sl
        h = ys.stop - ys.start
        w = xs.stop - xs.start
        area = int((labels[sl] == i + 1).sum())
        # 立繪：靠右、高瘦、面積大。表情差分靠左，背面圖靠右但矮。
        if xs.start < width * 0.48 or h < height * 0.78 or area < 20000:
            continue
        if best is None or area > best[0]:
            best = (area, i + 1, sl)
    if best is None:
        raise RuntimeError(f'找不到全身立繪：{path}')
    _, label, (ys, xs) = best
    min_x, min_y, max_x, max_y = xs.start, ys.start, xs.stop, ys.stop
    h = max_y - min_y
    pad = max(5, int(np.ceil(h * 0.009)))
    left, top = min_x - pad, min_y - pad
    w = max_x - min_x + 1 + 2 * pad
    out_h = h + 2 * pad

    # 只留這一位的像素：背面圖與立繪的頭髮常常在同一個裁切框裡，
    # 直接把整框搬過去會帶進別人的碎片。
    # 有些卡片（黒須参差）背面圖和大衣黏在一起，先把細橋腐蝕掉再取最大塊。
    comp = labels[min_y:max_y + 1, min_x:max_x + 1] == label
    bridge = np.ones((2, 2), bool)
    eroded = ndimage.binary_erosion(comp, structure=bridge, border_value=0)
    if eroded.any():
        sub, sub_count = ndimage.label(eroded, structure=np.ones((3, 3), int))
        sizes = ndimage.sum(eroded, sub, range(1, sub_count + 1))
        keep = int(np.argmax(sizes)) + 1
        region = ndimage.binary_dilation(sub == keep, structure=bridge)
        comp = comp & region
    src = arr[min_y:max_y + 1, min_x:max_x + 1].copy()
    src[~comp] = 0
    out = np.zeros((out_h, w, 4), dtype=np.uint8)
    out[pad:pad + src.shape[0], pad:pad + src.shape[1]] = src

    # 臉部錨點：髮區（上方 16%）不透明像素的平均 x，頭頂下 10.5%。
    band = out[:max(1, int(h * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float((np.nonzero(sel)[1] + pad).mean()))) if sel.any() else w // 2
    head_y = int(round(h * 0.105)) + pad
    return Image.fromarray(out), (left, top), (head_x, head_y)


def build_cover(images, heads):
    """十五人排成兩排合圖，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    # 夜空：上方深藍，往下轉成帶橘的舞台光。
    sky = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        t = y / (COVER_H - 1)
        if t < .62:
            u = t / .62
            top = np.array([10, 16, 38])
            mid = np.array([34, 44, 86])
            col = top + (mid - top) * u
        else:
            u = (t - .62) / .38
            mid = np.array([34, 44, 86])
            warm = np.array([92, 62, 74])
            col = mid + (warm - mid) * u
        sky[y, :, :3] = col.astype(np.uint8)
        sky[y, :, 3] = 255
    canvas.alpha_composite(Image.fromarray(sky, 'RGBA'))

    faces = []
    rows = [(BACK_ROW, BACK_H, BACK_BASE, 0), (FRONT_ROW, FRONT_H, FRONT_BASE, BACK_ROW)]
    for count, max_h, base, offset in rows:
        cell = COVER_W / count
        for i in range(count):
            index = offset + i
            img, (head_x, head_y) = images[index], heads[index]
            ratio = min(cell * .92 / img.width, max_h / img.height)
            w = max(1, int(img.width * ratio))
            h = max(1, int(img.height * ratio))
            resized = img.resize((w, h), Image.LANCZOS)
            cx = int(i * cell + (cell - w) / 2)
            cy = int(base - h)
            canvas.alpha_composite(resized, (cx, cy))
            faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, indices):
    """把十五人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。"""
    atlas_path = os.path.join(OUT, 'portraits.webp')
    atlas = Image.open(atlas_path).convert('RGBA')
    tile, cols = 96, 16
    need = (max(indices) // cols + 1) * tile
    if need > atlas.height:
        grown = Image.new('RGBA', (atlas.width, need), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    for img, (head_x, head_y), index in zip(images, heads, indices):
        size = min(img.width, int(round(img.height * .3)))
        left = max(0, min(img.width - size, int(round(head_x - size * .5))))
        top = max(0, min(img.height - size, int(round(head_y - size * .4))))
        face = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        atlas.paste(face, ((index % cols) * tile, (index // cols) * tile))
    atlas.save(atlas_path, 'WEBP', quality=88)
    return list(indices)


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    existing = [m['portrait'] for group in cast.values() if isinstance(group, list)
                for m in group if 'portrait' in m]
    base = max(existing) + 1 if existing else 0
    # 已經登錄過 nanana 群時沿用原來的頭像編號，只重畫那一格。
    old = {m['file']: m.get('portrait') for m in (cast.get('nanana') or [])}
    slots = [old.get(f'nanana-{i}.png') for i in range(len(CHARS))]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for index, name, cv in CHARS:
        src = f'chara{index:02d}.png'
        img, (left, top), (head_x, head_y) = cut(os.path.join(REF, src), EXCLUDE.get(index))
        dst = f'nanana-{index - 1}.png'
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'sheet': 'nanana/' + src,
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
            'cv': cv,
        })
        print(f'{dst}  {img.width}x{img.height}  head=({head_x},{head_y})  {name}')

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')

    portraits = build_portraits(images, heads, slots)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['nanana'] = members
    tmp = MANIFEST + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, MANIFEST)
    print(f'→ cast.json：登錄 nanana {len(members)} 人')


if __name__ == '__main__':
    main()

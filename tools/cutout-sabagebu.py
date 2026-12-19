#!/usr/bin/env python3
"""TVアニメ「さばげぶっ！」官方角色頁的十二張角色卡，切成角色圖並登錄進 cast.json。

素材：assets/ref/sabagebu/chara_01.png ～ chara_12.png
  TV 官方網站（http://sabagebu.com/character.html）角色頁的圖片，原本就帶 alpha。
  十二位就是〈YES!!〉（大橋彩香／さばげぶっ！OP）PV 要用的全員：
  園川モモカ、鳳美煌、春日野うらら、経堂麻耶、豪徳寺かよ、カモ、
  園川かず江、佐倉江那、羽黒露世理亜、石動やよい、からあげ☆レモン、ヤミー。

步驟：
  1. 每張卡取最左邊那個「全身立繪」連通塊（角色卡左側的站姿全身像），
     去掉離群小碎點，裁掉透明邊界後輸出 assets/ref/cast/sabagebu-0..11.png。
     角色卡上的立繪是整張畫好站著的姿勢，所以全部標 intact（不拆手腳）。
  2. headX 取頭部那 16% 像素的平均 x，headY 用「頭頂下 10.5%」的通用規則，
     讓 pv.js 的臉部錨點與頭像裁切都落在真正的臉上。
  3. 把十二人排成 1920×1080 的合圖 assets/ref/sabagebu/group.png 當歌詞 PV 的主視覺，
     並印出 ARTS.sabagebu 要用的臉部座標。
  4. 在 assets/ref/cast/cast.json 登錄 sabagebu 群，並把頭像接進 portraits.webp。

用法：/Users/feng33/Documents/NewEffects/.zwork/venv/bin/python tools/cutout-sabagebu.py
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/sabagebu')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
PORTRAITS = os.path.join(OUT, 'portraits.webp')

# (角色卡, 切圖檔, 名字, 聲優)
CHARS = [
    ('chara_01.png', 'sabagebu-0.png', '園川モモカ', '大橋彩香'),
    ('chara_02.png', 'sabagebu-1.png', '鳳美煌', '内山夕実'),
    ('chara_03.png', 'sabagebu-2.png', '春日野うらら', '大久保瑠美'),
    ('chara_04.png', 'sabagebu-3.png', '経堂麻耶', 'Lynn'),
    ('chara_05.png', 'sabagebu-4.png', '豪徳寺かよ', '東山奈央'),
    ('chara_06.png', 'sabagebu-5.png', 'カモ', '？？？'),
    ('chara_07.png', 'sabagebu-6.png', '園川かず江', '井上喜久子'),
    ('chara_08.png', 'sabagebu-7.png', '佐倉江那', '堀江由衣'),
    ('chara_09.png', 'sabagebu-8.png', '羽黒露世理亜', 'かないみか'),
    ('chara_10.png', 'sabagebu-9.png', '石動やよい', '松井恵理子'),
    ('chara_11.png', 'sabagebu-10.png', 'からあげ☆レモン', '荒井聡太'),
    ('chara_12.png', 'sabagebu-11.png', 'ヤミー', '悠木碧'),
]

GROUP = 'sabagebu'
GROUP_SIZE = (1920, 1080)
TILE = 96
COLS = 16
# 合圖：後排六人（上排、小）、前排六人（下排、大）
BACK_ROW = [1, 2, 4, 5, 8, 9]
FRONT_ROW = [0, 3, 6, 7, 10, 11]
# 主題色（與 pv.js 的 THEMES.sabagebu 相同）
SKY_TOP = (14, 52, 104)
SKY_MID = (52, 138, 216)
SKY_BOTTOM = (255, 233, 168)


def components(mask):
    """8 連結的連通成分（numpy 實作）。"""
    h, w = mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    current = 0
    boxes = []
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or labels[y, x]:
                continue
            current += 1
            stack = [(y, x)]
            labels[y, x] = current
            x0 = x1 = x
            y0 = y1 = y
            n = 0
            while stack:
                cy, cx = stack.pop()
                n += 1
                x0 = min(x0, cx); x1 = max(x1, cx)
                y0 = min(y0, cy); y1 = max(y1, cy)
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not labels[ny, nx]:
                            labels[ny, nx] = current
                            stack.append((ny, nx))
            boxes.append({'x0': x0, 'y0': y0, 'x1': x1, 'y1': y1, 'n': n, 'id': current})
    return labels, boxes


def cut(card):
    """取角色卡最左邊的全身立繪，回傳切好的圖與在卡上的座標。"""
    src = Image.open(card).convert('RGBA')
    arr = np.array(src)
    alpha = arr[:, :, 3]
    labels, boxes = components(alpha > 8)
    tall = [b for b in boxes if (b['y1'] - b['y0']) >= 200 and b['n'] > 4000]
    if not tall:
        raise RuntimeError(f'找不到全身立繪：{card}')
    fig = min(tall, key=lambda b: b['x0'])
    keep = {fig['id']}
    # 附著在立繪上的小配件（例如手裡的道具）一起留下，但別把旁邊的表情圖算進來。
    for b in boxes:
        if b['id'] in keep:
            continue
        if b['n'] < 400:
            continue
        if b['x0'] >= fig['x0'] - 6 and b['x1'] <= fig['x1'] + 6 \
                and b['y0'] >= fig['y0'] - 6 and b['y1'] <= fig['y1'] + 6:
            keep.add(b['id'])
    mask = np.isin(labels, list(keep))
    ys, xs = np.nonzero(mask)
    y0, y1 = int(ys.min()), int(ys.max())
    x0, x1 = int(xs.min()), int(xs.max())
    height = y1 - y0 + 1
    pad = max(5, int(np.ceil(height * 0.009)))
    left, top = x0 - pad, y0 - pad
    w = (x1 - x0 + 1) + 2 * pad
    h = height + 2 * pad
    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[pad:pad + height, pad:pad + (x1 - x0 + 1)] = arr[y0:y1 + 1, x0:x1 + 1]
    cropped = np.pad(mask[y0:y1 + 1, x0:x1 + 1], ((pad, pad), (pad, pad)))
    out[~cropped] = 0
    # 頭部：上方 16% 像素的平均 x（與 tools/recut-cast.cjs 同一套規則）
    band = max(1, int(height * 0.16))
    head_band = mask[y0:y0 + band, x0:x1 + 1]
    head_x = int(round(np.nonzero(head_band)[1].mean())) + pad
    head_y = int(round(height * 0.105)) + pad
    return Image.fromarray(out, 'RGBA'), (left, top), (head_x, head_y)


def gradient(size):
    w, h = size
    img = Image.new('RGB', size)
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        if t < 0.55:
            u = t / 0.55
            col = tuple(int(SKY_TOP[i] + (SKY_MID[i] - SKY_TOP[i]) * u) for i in range(3))
        else:
            u = (t - 0.55) / 0.45
            col = tuple(int(SKY_MID[i] + (SKY_BOTTOM[i] - SKY_MID[i]) * u) for i in range(3))
        for x in range(w):
            px[x, y] = col
    return img


def build_group(images, heads):
    """把十二人排成 1920×1080 的合圖，回傳圖與每個人的頭部座標。"""
    w, h = GROUP_SIZE
    canvas = gradient(GROUP_SIZE)
    faces = [None] * len(images)

    def place(order, top, bottom, target_h):
        count = len(order)
        cell = w / count
        for slot, idx in enumerate(order):
            img = images[idx]
            scale = target_h / img.height
            nh = int(round(img.height * scale))
            nw = int(round(img.width * scale))
            resized = img.resize((nw, nh), Image.LANCZOS)
            cx = int(cell * (slot + 0.5))
            x = cx - nw // 2
            y = bottom - nh
            canvas.paste(resized, (x, y), resized)
            hx, hy = heads[idx]
            faces[idx] = [int(cx - nw / 2 + hx * scale), int(y + hy * scale)]

    place(BACK_ROW, 0, 700, 430)
    place(FRONT_ROW, 0, 1030, 560)
    path = os.path.join(REF, 'group.png')
    canvas.save(path)
    return path, faces


def build_portraits(entries, manifest):
    """把新角色的頭像接進 portraits.webp（既有格子保持不動）。"""
    atlas = Image.open(PORTRAITS).convert('RGBA')
    tile = TILE
    cols = COLS
    existing = max((m.get('portrait', -1) for key, items in manifest.items()
                     if key not in (GROUP, 'mirai') and isinstance(items, list) for m in items
                     if isinstance(m, dict) and 'portrait' in m), default=-1)
    base = existing + 1
    rows_needed = (base + len(entries) + cols - 1) // cols
    if atlas.height < rows_needed * tile:
        grown = Image.new('RGBA', (atlas.width, rows_needed * tile), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    # 清掉上一次重跑留下的舊格子（base 之後本來就沒有別人用）
    slots = (atlas.width // tile) * (atlas.height // tile)
    for idx in range(base, slots):
        atlas.paste(Image.new('RGBA', (tile, tile), (0, 0, 0, 0)),
                    ((idx % cols) * tile, (idx // cols) * tile))
    for i, (entry, path) in enumerate(zip(entries, [e['path'] for e in entries])):
        img = Image.open(path).convert('RGBA')
        span = 0.3
        size = min(img.width, int(round(img.height * span)))
        left = max(0, min(img.width - size, int(round(entry['headX'] - size * 0.5))))
        top = max(0, min(img.height - size, int(round(entry['headY'] - size * 0.4))))
        tile_img = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        idx = base + i
        entry['portrait'] = idx
        atlas.paste(tile_img, ((idx % cols) * tile, (idx // cols) * tile))
    atlas.save(PORTRAITS, format='WEBP', quality=88, method=6)
    return base


def main():
    manifest = json.load(open(MANIFEST))
    manifest.pop(GROUP, None)   # 重跑時先清掉舊的一組，頭像索引才不會一直往後累
    entries = []
    images = []
    heads = []
    for card, out_name, name, cv in CHARS:
        card_path = os.path.join(REF, card)
        img, (left, top), (head_x, head_y) = cut(card_path)
        dst = os.path.join(OUT, out_name)
        img.save(dst)
        entries.append({
            'name': name, 'cv': cv, 'sheet': 'sabagebu/' + card, 'file': out_name,
            'intact': True, 'w': img.width, 'h': img.height,
            'headX': head_x, 'headY': head_y, 'source': [left, top],
            'path': dst,
        })
        images.append(img)
        heads.append((head_x, head_y))
        print(f'{out_name}  {img.width}x{img.height}  head=({head_x},{head_y})  {name}（{cv}）')

    base = build_portraits(entries, manifest)

    manifest[GROUP] = [{
        'name': e['name'], 'cv': e['cv'], 'sheet': e['sheet'], 'file': e['file'],
        'intact': True, 'w': e['w'], 'h': e['h'], 'headX': e['headX'], 'headY': e['headY'],
        'source': e['source'], 'portrait': e['portrait'],
    } for e in entries]
    with open(MANIFEST, 'w') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
        fh.write('\n')

    group_path, faces = build_group(images, heads)
    print(f'合圖：{os.path.relpath(group_path, ROOT)}')
    print(f'頭像索引：portraits.webp 從 {base} 起算')
    print('ARTS.sabagebu faces:', json.dumps(faces, ensure_ascii=False))


if __name__ == '__main__':
    main()

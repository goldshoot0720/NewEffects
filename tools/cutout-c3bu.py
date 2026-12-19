#!/usr/bin/env python3
"""TVアニメ『ステラ女学院高等科C3部』官方角色立繪切成角色圖，並登錄 cast.json。

素材：assets/ref/c3bu/chara_img01..07.jpg（官方角色頁 https://www.tbs.co.jp/anime/stella/chara/）
  每張 800×600 的角色卡裡面有：左下的大頭半身像、右側的全身立繪、左上的武器插畫。
  立繪畫在格線紙上，背景是接近白的紙張（含格線與網點），人物本身有深色描邊，
  所以用「先算紙張色、再從邊界往內填」的��法把人物抠出來：
    ・紙張候選＝夠亮而且是中性灰白（膚色偏暖，用 R-B 排除）
    ・從卡片邊界往紙張區域填，填不到的地方（被描邊包住的臉、白裙、白襪）算人物
    ・右上角的武器插畫是中性灰，在角落區塊一併當成紙張
    ・切邊做白底去污染，避免人物四周留一圈白邊

步驟：
  1. 抠出六位部員的全身立繪，補上與 tools/recut-cast.cjs 相同的留白，
     輸出 assets/ref/cast/c3bu-0..5.png（整張畫，intact）。
  2. headX／headY 用同樣的算法（髮區的平均 x、頭頂下 10.5%）。
  3. 立繪放大兩倍存成 assets/ref/c3bu/<key>.png（角色圖鑑用）。
  4. 六人排成 1920×1080 的合圖 assets/ref/c3bu/group.png 當歌詞 PV 的主視覺。
  5. 把六人的頭部裁成 96×96 頭像，接到 cast/portraits.webp 圖集的最後面。
  6. 在 assets/ref/cast/cast.json 登錄 c3bu 群。

用法：/usr/bin/python3 tools/cutout-c3bu.py
"""
import json
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/c3bu')
OUT = os.path.join(ROOT, 'assets/ref/cast')
MANIFEST = os.path.join(OUT, 'cast.json')
COVER = os.path.join(REF, 'group.png')

# (key, 卡片, 名字, 聲優, 立繪裁切框 (x0,x1,y0,y1), 武器插畫區塊 (x起, y迄))
# 名字用官方角色頁的寫法，姓名之間不空格。
CHARS = [
    ('karira',  3, '初瀬カリラ', '茅野愛衣', (606, 762, 54, 583), (700, 150)),
    ('honoka',  4, '陸奥ほのか', '斎藤千和', (620, 768, 44, 583), (710, 150)),
    ('rento',   5, '霧島れんと', '西崎莉麻', (588, 748, 44, 583), (715, 130)),
    ('sonora',  2, '鹿島そのら', '沢城みゆき', (548, 800, 58, 583), (700, 140)),
    ('yura',    1, '大和ゆら',   '牧野由依', (596, 735, 56, 583), (690, 150)),
    ('yachiyo', 6, '日向八千代', '米澤円',   (538, 792, 28, 583), (745, 125)),
]

COVER_W, COVER_H = 1920, 1080
# 六人站一排（ED 的「全員、配置につけ！」）：中間兩人略高，兩端退半步。
SLOTS = [
    {'x': 250, 'height': 780, 'base': 1010},
    {'x': 570, 'height': 840, 'base': 1030},
    {'x': 900, 'height': 860, 'base': 1040},
    {'x': 1230, 'height': 840, 'base': 1030},
    {'x': 1550, 'height': 800, 'base': 1020},
    {'x': 1800, 'height': 760, 'base': 1000},
]


def paper_mask(reg):
    """紙張候選：夠亮、中性灰白；膚色偏暖所以用 R-B 排除。"""
    mx = reg.max(axis=2).astype(int)
    mn = reg.min(axis=2).astype(int)
    rb = reg[:, :, 0].astype(int) - reg[:, :, 2].astype(int)
    return (mn >= 186) & ((mx - mn) <= 24) & (rb <= 10)


def gun_mask(reg, zone, x_offset=0):
    """武器插畫與卡片上方的姓名條都是中性灰，連同紙張一起當成背景。zone 用的是卡片座標。"""
    if not zone:
        return np.zeros(reg.shape[:2], dtype=bool)
    h, w = reg.shape[:2]
    x0, y1 = zone
    m = np.zeros((h, w), dtype=bool)
    m[:min(y1, h), max(0, x0 - x_offset):] = True
    mx = reg.max(axis=2).astype(int)
    diff = mx - reg.min(axis=2).astype(int)
    return m & (diff < 16) & (mx < 180)


def header_mask(reg, x_offset=0):
    """卡片上方的姓名條（深灰底白字）與右下角的小圓點裝飾。"""
    h, w = reg.shape[:2]
    m = np.zeros((h, w), dtype=bool)
    m[:min(56, h), :] = True
    m[max(0, h - 42):, max(0, w - 34):] = True
    mx = reg.max(axis=2).astype(int)
    diff = mx - reg.min(axis=2).astype(int)
    return m & (diff < 16) & (mx < 200)


def flood(cand):
    """從邊界往紙張區域填；回傳真正連到外界的紙張像素。"""
    h, w = cand.shape
    reach = np.zeros_like(cand)
    dq = deque()

    def push(y, x):
        if cand[y, x] and not reach[y, x]:
            reach[y, x] = True
            dq.append((y, x))

    for x in range(w):
        push(0, x)
        push(h - 1, x)
    for y in range(h):
        push(y, 0)
        push(y, w - 1)
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and cand[ny, nx] and not reach[ny, nx]:
                reach[ny, nx] = True
                dq.append((ny, nx))
    return reach


def extract(card, box, gun):
    """從角色卡裡抠出全身立繪，回傳 (影像, 遮罩)。box = (x0, x1, y0, y1)。"""
    img = Image.open(os.path.join(REF, f'chara_img{card:02d}.jpg')).convert('RGB')
    reg = np.array(img).astype(int)[box[2]:box[3], box[0]:box[1]]
    cand = paper_mask(reg) | gun_mask(reg, gun, box[0]) | header_mask(reg, box[0])
    reach = flood(cand)
    fg = ~reach
    # 只留下有份量的元件，丟掉格線與網點的碎片
    h, w = fg.shape
    lab = np.zeros((h, w), dtype=int)
    cur = 0
    keep = np.zeros_like(fg)
    for y in range(h):
        for x in range(w):
            if fg[y, x] and not lab[y, x]:
                cur += 1
                stack = [(y, x)]
                lab[y, x] = cur
                n = 0
                while stack:
                    cy, cx = stack.pop()
                    n += 1
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = cur
                            stack.append((ny, nx))
                if n >= 200:
                    keep |= (lab == cur)
    return reg, keep


def cutout(reg, keep):
    """裁掉多餘留白並補留白，回傳 (影像, 裁切位置, 臉部錨點)。"""
    ys, xs = np.nonzero(keep)
    min_x, max_x = int(xs.min()), int(xs.max())
    min_y, max_y = int(ys.min()), int(ys.max())
    h = max_y - min_y
    pad = max(5, int(np.ceil(h * 0.009)))
    left, top = min_x - pad, min_y - pad
    w = max_x - min_x + 1 + 2 * pad
    out_h = h + 2 * pad

    src = reg[min_y:max_y + 1, min_x:max_x + 1]
    msk = keep[min_y:max_y + 1, min_x:max_x + 1]

    out = np.zeros((out_h, w, 4), dtype=np.uint8)
    out[pad:pad + src.shape[0], pad:pad + src.shape[1], :3] = np.clip(src, 0, 255).astype(np.uint8)
    out[pad:pad + src.shape[0], pad:pad + src.shape[1], 3] = np.where(msk, 255, 0).astype(np.uint8)

    # 切邊去白污染：靠邊的半透明像素把白底扣掉，避免四周留白邊。
    edge = np.zeros_like(msk)
    edge[1:, :] |= msk[:-1, :] != msk[1:, :]
    edge[:-1, :] |= msk[1:, :] != msk[:-1, :]
    edge[:, 1:] |= msk[:, :-1] != msk[:, 1:]
    edge[:, :-1] |= msk[:, 1:] != msk[:, :-1]
    edge &= msk
    for y, x in zip(*np.nonzero(edge)):
        rgb = out[y + pad, x + pad, :3].astype(float)
        cover = 1.0 - float(rgb.min()) / 255.0
        cover = min(1.0, max(0.0, cover))
        if cover > 0.02:
            fixed = (rgb - 255.0 * (1.0 - cover)) / cover
            out[y + pad, x + pad, :3] = np.clip(fixed, 0, 255).astype(np.uint8)
            out[y + pad, x + pad, 3] = int(round(cover * 255))

    # 臉部錨點：髮區（上方 16%）不透明像素的平均 x，頭頂下 10.5%。
    band = out[:max(1, int(h * 0.16))]
    sel = band[:, :, 3] > 128
    head_x = int(round(float((np.nonzero(sel)[1] + pad).mean()))) if sel.any() else w // 2
    head_y = int(round(h * 0.105)) + pad
    return Image.fromarray(out), (left, top), (head_x, head_y)


def build_cover(images, heads):
    """六人站成一排，回傳每人的臉部座標。"""
    canvas = Image.new('RGBA', (COVER_W, COVER_H), (0, 0, 0, 0))
    # 白天青空往下轉成草地的綠，底端留一條深色收邊。
    sky = np.zeros((COVER_H, COVER_W, 4), dtype=np.uint8)
    for y in range(COVER_H):
        t = y / (COVER_H - 1)
        if t < .62:
            u = t / .62
            top = np.array([92, 176, 236])
            mid = np.array([214, 238, 252])
            col = top + (mid - top) * u
        else:
            u = (t - .62) / .38
            mid = np.array([214, 238, 252])
            warm = np.array([124, 186, 96])
            col = mid + (warm - mid) * u
        sky[y, :, :3] = col.astype(np.uint8)
        sky[y, :, 3] = 255
    canvas.alpha_composite(Image.fromarray(sky))

    faces = []
    for index, slot in enumerate(SLOTS):
        img, (head_x, head_y) = images[index], heads[index]
        ratio = slot['height'] / img.height
        w = max(1, int(img.width * ratio))
        h = max(1, int(img.height * ratio))
        resized = img.resize((w, h), Image.LANCZOS)
        cx = int(slot['x'] - w / 2)
        cy = int(slot['base'] - h)
        canvas.alpha_composite(resized, (cx, cy))
        faces.append([cx + int(head_x * ratio), cy + int(head_y * ratio)])
    canvas.save(COVER)
    return faces


def build_portraits(images, heads, indices):
    """把六人的頭部裁成 96×96 頭像，寫進 cast/portraits.webp 圖集裡指定的那幾格。"""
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
    old = {m['file']: m.get('portrait') for m in (cast.get('c3bu') or [])}
    slots = [old.get(f'c3bu-{i}.png') for i in range(len(CHARS))]
    if any(s is None for s in slots):
        slots = [base + i for i in range(len(CHARS))]

    images, heads, members = [], [], []
    for i, (key, card, name, cv, box, gun) in enumerate(CHARS):
        reg, keep = extract(card, box, gun)
        img, (left, top), (head_x, head_y) = cutout(reg, keep)
        dst = f'c3bu-{i}.png'
        img.save(os.path.join(OUT, dst))
        images.append(img)
        heads.append((head_x, head_y))
        members.append({
            'name': name,
            'cv': cv,
            'sheet': 'c3bu/' + key + '.png',
            'file': dst,
            'intact': True,
            'w': img.width,
            'h': img.height,
            'headX': head_x,
            'headY': head_y,
            'source': [left, top],
        })
        print(f'{dst}  {img.width}x{img.height}  head=({head_x},{head_y})  {name}（{cv}）')
        # 角色圖鑑用的立繪：官方原圖放大兩倍
        sheet = img.resize((img.width * 2, img.height * 2), Image.LANCZOS)
        sheet.save(os.path.join(REF, f'{key}.png'))

    faces = build_cover(images, heads)
    print(f'→ {os.path.relpath(COVER, ROOT)}  faces={faces}')

    portraits = build_portraits(images, heads, slots)
    for member, index in zip(members, portraits):
        member['portrait'] = index
    print(f'→ portraits.webp：頭像 {portraits[0]}–{portraits[-1]}')

    cast['c3bu'] = members
    tmp_manifest = MANIFEST + '.tmp'
    with open(tmp_manifest, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp_manifest, MANIFEST)
    print(f'→ cast.json：登錄 c3bu {len(members)} 人')


if __name__ == '__main__':
    main()

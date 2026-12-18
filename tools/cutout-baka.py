#!/usr/bin/env python3
"""バカとテストと召喚獣：官方角色立繪去背，切成透明 PNG。

官方角色頁（https://bakatest.com/chara/index.html）的每張角色圖是一張 695×480 的
profile 圖：左邊是全身立繪（白底），右邊是 SD 版召喚獣，中間是文字。
做法是：
  1. 只裁左邊的立繪區（x 15–240、y 63–475），把右邊的 SD 圖與文字切掉。
  2. 從四邊往內填白色（容差內才填），遇到角色就停下來，變成透明 alpha。
  3. 依 alpha 裁掉多餘的白邊，邊界做一點羽化，避免鋸齒。

輸出 assets/ref/cast/baka-0..9.png，並更新 assets/ref/cast/cast.json。
用法：python3 tools/cutout-baka.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'ref', 'cast')
REF = os.path.join(ROOT, 'assets', 'ref', 'baka')
MANIFEST = os.path.join(OUT, 'cast.json')

# 索引順序＝PV 卡司順序；明久是主角，瑞希是女主
CHARS = [
    ('akihisa', '吉井明久'),
    ('mizuki', '姫路瑞希'),
    ('minami', '島田美波'),
    ('yuji', '坂本雄二'),
    ('hideyoshi', '木下秀吉'),
    ('kouta', '土屋康太'),
    ('shoko', '霧島翔子'),
    ('miharu', '清水美春'),
    ('yuko', '木下優子'),
    ('hazuki', '島田葉月'),
]

CROP = (15, 63, 220, 475)   # profile 圖裡立繪的範圍（x 230 之後是「声：…」的文字欄）
TOL = 26                    # 白底的容差（JPEG 壓縮會讓純白有點髒）


def tone(rgb, x0, x1, y0, y1):
    return np.median(rgb[y0:y1, x0:x1].reshape(-1, 3), axis=0)


def key_white(im):
    rgb = np.asarray(im.convert('RGB')).astype(np.int16)
    h, w = rgb.shape[:2]
    tones = [tone(rgb, 0, min(60, w), 0, min(60, h)),
             tone(rgb, max(0, w - 60), w, 0, min(60, h)),
             tone(rgb, 0, min(60, w), max(0, h - 60), h),
             tone(rgb, max(0, w - 60), w, max(0, h - 60), h)]
    cand = np.zeros((h, w), bool)
    for t in tones:
        cand |= (np.abs(rgb - t).max(axis=2) <= TOL)

    # 從邊界往內填，只走「像底色」的像素
    bg = np.zeros((h, w), bool)
    stack = []
    for x in range(w):
        for y in (0, h - 1):
            if cand[y, x] and not bg[y, x]:
                bg[y, x] = True
                stack.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if cand[y, x] and not bg[y, x]:
                bg[y, x] = True
                stack.append((y, x))
    while stack:
        y, x = stack.pop()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and cand[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                stack.append((ny, nx))

    alpha = np.where(bg, 0, 255).astype(np.uint8)
    a = Image.fromarray(alpha, 'L').filter(ImageFilter.GaussianBlur(0.7))
    arr = np.clip((np.asarray(a).astype(np.float32) - 40) / 200 * 255, 0, 255)
    return Image.fromarray(np.dstack([np.asarray(im.convert('RGB')), arr.astype(np.uint8)]), 'RGBA')


def head_of(im):
    """頭部大約在整張立繪的最上面 12%：取那個帶狀區域的重心當頭的位置。"""
    a = np.asarray(im)
    ys, xs = np.where(a[:, :, 3] > 40)
    if not len(ys):
        return None
    top, bottom = ys.min(), ys.max()
    band = ys <= top + (bottom - top) * 0.12
    return int(xs[band].mean()), int(ys[band].mean())


def main():
    entries = []
    for idx, (key, name) in enumerate(CHARS):
        src = os.path.join(REF, f'{key}-prof.jpg')
        im = Image.open(src).convert('RGB').crop(CROP)
        out = key_white(im)
        bbox = out.getbbox()
        if bbox:
            out = out.crop(bbox)
        dst = os.path.join(OUT, f'baka-{idx}.png')
        out.save(dst)
        head = head_of(out)
        entries.append({
            'name': name,
            'sheet': f'baka/{key}-prof.jpg',
            'file': f'baka-{idx}.png',
            'intact': True,
            'w': out.width,
            'h': out.height,
            'headX': head[0] if head else out.width // 2,
            'headY': head[1] if head else int(out.height * 0.08),
            'source': list(CROP[:2]),
        })
        print(f'baka-{idx}.png {out.width}×{out.height} {name}')

    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    for old, new in zip(manifest['baka'], entries):
        new['portrait'] = old['portrait']
        if old['file'].endswith('-full.png'):
            new.update(old)
    manifest['baka'] = entries
    with open(MANIFEST, 'w', encoding='utf-8') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
    print('→', os.path.relpath(MANIFEST, ROOT))


if __name__ == '__main__':
    main()

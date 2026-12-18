#!/usr/bin/env python3
"""《PARTY☆NIGHT (D-POP version)》三人立繪：デ・ジ・キャラット（でじこ）、ラ・ビ・アン・ローズ（うさだ）、プチ・キャラット（ぷちこ）。

素材來源是官方入口網站「でじこのへや」的三張角色立繪（GIF）：
  assets/ref/dgc-remade/classic-digiko.gif   でじこ（綠髮、鈴鐺貓耳）
  assets/ref/dgc-remade/classic-usada.gif    うさだ（粉髮雙辮、紅蝴蝶結）
  assets/ref/dgc-remade/classic-petit.gif    ぷちこ（虎斑貓耳帽）

原圖只有 170～232 像素寬，先以 3 倍 Lanczos 放大，再用內建 enhance_image（2× 超解析）
產出 enhanced-*.png，最後以 tools/key-white-bg.py 從邊界連通填色去掉白底，
得到完整全身的透明立繪（沒有被裁掉的手腳）。

這支工具把透明原圖做成可用的切圖：
  - assets/ref/cast/dgc-0..2.png（裁透明邊、加 8px 邊距、等比縮至最高 1100 像素）
  - cast.json 的 dgc 群組（w/h/headX/headY/source/name/intact）
  - 1920×1080 群像 assets/ref/dgc-group.png（派對霓虹風格）

用法：/usr/bin/python3 tools/build-dgc.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets', 'ref')
SRC = os.path.join(REF, 'dgc-remade')
OUT = os.path.join(REF, 'cast')
MANIFEST = os.path.join(OUT, 'cast.json')
GROUP = 'dgc'

# 索引 0 是主唱：でじこ（令和のデ・ジ・キャラット主角，也是封面中央）
CHARS = [
    ('transparent-digiko.png', 'でじこ'),
    ('transparent-usada.png', 'うさだ'),
    ('transparent-petit.png', 'ぷちこ'),
]

MAX_H = 1100
PAD = 8


def cut_one(path, name, index):
    im = Image.open(path).convert('RGBA')
    a = np.array(im)
    alpha = a[:, :, 3].astype(np.float32) / 255.0
    alpha = np.clip((alpha - 0.06) / 0.94, 0, 1) ** 0.9
    a[:, :, 3] = (alpha * 255).astype(np.uint8)
    ys, xs = np.where(a[:, :, 3] > 16)
    if len(xs) < 3000:
        raise RuntimeError(f'{name}: 前景太小')
    x0, y0 = max(0, int(xs.min()) - PAD), max(0, int(ys.min()) - PAD)
    x1, y1 = min(im.width, int(xs.max()) + 1 + PAD), min(im.height, int(ys.max()) + 1 + PAD)
    cut = Image.fromarray(a).crop((x0, y0, x1, y1))
    if cut.height > MAX_H:
        w = max(1, int(round(cut.width * MAX_H / cut.height)))
        cut = cut.resize((w, MAX_H), Image.LANCZOS)
    file = f'dgc-{index}.png'
    cut.save(os.path.join(OUT, file))
    arr = np.array(cut)
    top = arr[:max(1, int(cut.height * .14))]
    ty, tx = np.where(top[:, :, 3] > 128)
    head_x = int(tx.mean()) if len(tx) else cut.width // 2
    head_y = int(cut.height * .1)
    return {
        'file': file, 'w': cut.width, 'h': cut.height,
        'headX': head_x, 'headY': head_y,
        'source': [int(x0), int(y0)], 'sheet': 'dgc-remade', 'name': name,
        # 三張都是已經擺好姿勢的完整立繪，整張畫
        'intact': True,
    }, cut


def build_group(sprites):
    W, H = 1920, 1080
    bg = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(bg)
    top = np.array([26, 12, 58], dtype=np.float32)
    mid = np.array([120, 36, 116], dtype=np.float32)
    bot = np.array([236, 92, 120], dtype=np.float32)
    for y in range(H):
        u = y / (H - 1)
        c = top + (mid - top) * (u / .58) if u < .58 else mid + (bot - mid) * ((u - .58) / .42)
        d.line([(0, y), (W, y)], fill=tuple(int(v) for v in c))

    # 霓虹燈光束
    beams = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(beams)
    for cx, top_w, bot_w, col in [(300, 40, 320, (120, 240, 255, 40)),
                                  (760, 30, 260, (255, 150, 230, 38)),
                                  (1240, 36, 300, (180, 200, 255, 36)),
                                  (1700, 44, 340, (255, 200, 140, 40))]:
        bd.polygon([(cx - top_w, 0), (cx + top_w, 0),
                    (cx + bot_w, H), (cx - bot_w, H)], fill=col)
    bg = Image.alpha_composite(bg.convert('RGBA'), beams.filter(ImageFilter.GaussianBlur(26)))

    # 舞台光點與星星
    spark = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(spark)
    rng = np.random.default_rng(20230103)
    for _ in range(220):
        x, y = rng.integers(0, W), rng.integers(0, H)
        r = int(rng.integers(2, 7))
        col = (255, 255, 255, int(rng.integers(60, 190)))
        sd.ellipse([x - r, y - r, x + r, y + r], fill=col)
    for _ in range(26):
        x, y = int(rng.integers(40, W - 40)), int(rng.integers(40, H - 200))
        s = int(rng.integers(10, 26))
        col = (255, int(rng.integers(210, 255)), int(rng.integers(120, 255)), 190)
        sd.polygon([(x, y - s), (x + s // 3, y - s // 3), (x + s, y),
                    (x + s // 3, y + s // 3), (x, y + s), (x - s // 3, y + s // 3),
                    (x - s, y), (x - s // 3, y - s // 3)], fill=col)
    bg = Image.alpha_composite(bg, spark.filter(ImageFilter.GaussianBlur(0.6)))

    # うさだ 左、ぷちこ 右、でじこ 站前排中央
    order = [1, 2, 0]
    slots = [(430, 1010, 660), (1490, 1010, 640), (960, 1050, 880)]
    canvas = bg
    faces = {}
    for k, idx in enumerate(order):
        sp = sprites[idx]
        x, base, hgt = slots[k]
        scale = hgt / sp.height
        w = int(sp.width * scale)
        sp2 = sp.resize((w, int(sp.height * scale)), Image.LANCZOS)
        shadow = Image.new('RGBA', (w, sp2.height), (0, 0, 0, 0))
        shadow.paste((28, 6, 40, 90), (0, 0), sp2.split()[3])
        canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)),
                               (x - w // 2 + 14, base - sp2.height + 18))
        canvas.alpha_composite(sp2, (x - w // 2, base - sp2.height))
        faces[idx] = [x - w // 2 + int(sp.width * scale * .5), base - hgt + int(hgt * .12)]

    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh = ImageDraw.Draw(shade)
    for y in range(H - 320, H):
        a = int(150 * ((y - (H - 320)) / 320) ** 1.4)
        sh.line([(0, y), (W, y)], fill=(14, 4, 30, a))
    canvas.alpha_composite(shade)

    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    vig = np.clip((r - .55) / .75, 0, 1) ** 1.6 * 150
    arr = np.array(canvas.convert('RGB'), dtype=np.float32)
    arr *= (1 - vig[..., None] / 255)
    Image.fromarray(arr.clip(0, 255).astype(np.uint8)).save(
        os.path.join(REF, 'dgc-group.png'), quality=92)
    print('  -> assets/ref/dgc-group.png (1920x1080)')
    print('  faces: [' + ', '.join(f'[{faces[i][0]}, {faces[i][1]}]' for i in range(len(sprites))) + ']')


def main():
    manifest = json.load(open(MANIFEST))
    entries, sprites = [], []
    for i, (fn, name) in enumerate(CHARS):
        path = os.path.join(SRC, fn)
        if not os.path.exists(path):
            raise SystemExit('缺少 ' + path)
        meta, cut = cut_one(path, name, i)
        entries.append(meta)
        sprites.append(cut)
        print(f'  {meta["file"]} {meta["w"]}x{meta["h"]}  {name}')
    manifest[GROUP] = entries
    json.dump(manifest, open(MANIFEST, 'w'), ensure_ascii=False, indent=1)
    print('cast.json: dgc ->', len(entries))
    build_group(sprites)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""月ノ美兎「それゆけ！学級委員長」的角色切圖、cast.json 註冊與主視覺。

素材：
  .zwork/gakkyu-iinchou/src/full-body.webp  にじさんじ官方全身立繪（800×2675，透明去背）
  .zwork/gakkyu-iinchou/thumb-max.jpg       官方 MV 縮圖（1280×720）

輸出：
  assets/ref/cast/tsukino-0.png      透明全身立繪（intact，800×2675）
  assets/ref/cast/portraits.webp     追加 96×96 頭像
  assets/ref/cast/cast.json          登錄 tsukino 群
  assets/ref/gakkyu-iinchou/group.png  1920×1080 主視覺（黑板與粉筆字）
  assets/ref/gakkyu-iinchou/cover.jpg  720×720 播放器封面（官方 MV 縮圖裁切）

用法：python3 tools/build-gakkyu-iinchou-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/gakkyu-iinchou')
SRC = os.path.join(ROOT, '.zwork/gakkyu-iinchou')
W, H = 1920, 1080
PORTRAIT_SIZE = 96

JP_FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
CHALK_EN = '/System/Library/Fonts/Supplemental/ChalkboardSE.ttc'

# 官方全身立繪的頭部錨點（原圖 800×2675，雙眼中心）
FACE = (400, 320)


def load_jp(size, bold=False):
    for idx in ((1, 0) if bold else (0, 1)):
        try:
            return ImageFont.truetype(JP_FONT, size, index=idx)
        except Exception:
            continue
    return ImageFont.truetype(JP_FONT, size)


def gradient(w, h, stops):
    canvas = np.zeros((h, w, 3), dtype=np.float32)
    ys = np.linspace(0, 1, h)
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]
        p1, c1 = stops[i + 1]
        seg = (ys >= p0) & (ys <= p1)
        u = np.zeros_like(ys)
        u[seg] = (ys[seg] - p0) / max(1e-6, p1 - p0)
        for k in range(3):
            canvas[seg, :, k] = (c0[k] + (c1[k] - c0[k]) * u[seg])[:, None]
    return canvas


def chalk_layer(size, draw_fn, seed=7):
    """把文字或線條畫在透明圖層，再用雜訊遮罩做出粉筆的顆粒感。"""
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    draw_fn(d)
    arr = np.array(layer)
    rng = np.random.default_rng(seed)
    noise = rng.random(arr.shape[:2])
    grain = np.where(noise < 0.80, 1.0, rng.uniform(0.25, 0.85, arr.shape[:2]))
    arr[:, :, 3] = (arr[:, :, 3].astype(np.float32) * grain).astype(np.uint8)
    return Image.fromarray(arr, 'RGBA').filter(ImageFilter.GaussianBlur(0.4))


def star(d, x, y, r, fill, points=4):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.32
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    d.polygon(pts, fill=fill)


def music_note(d, x, y, s, fill, double=True):
    """粉筆音符：橢圓符頭＋符幹＋旗。"""
    d.ellipse((x - s * 0.55, y - s * 0.38, x + s * 0.55, y + s * 0.38), fill=fill)
    d.line((x + s * 0.48, y - s * 0.2, x + s * 0.48, y - s * 2.1), fill=fill, width=max(3, int(s * 0.16)))
    d.polygon([(x + s * 0.48, y - s * 2.1), (x + s * 1.25, y - s * 1.55), (x + s * 1.05, y - s * 1.15),
               (x + s * 0.48, y - s * 1.55)], fill=fill)
    if double:
        d.ellipse((x + s * 1.55, y - s * 0.72, x + s * 2.65, y + s * 0.04), fill=fill)
        d.line((x + s * 2.58, y - s * 0.5, x + s * 2.58, y - s * 2.45), fill=fill, width=max(3, int(s * 0.16)))
        d.polygon([(x + s * 0.48, y - s * 2.1), (x + s * 2.58, y - s * 2.45), (x + s * 2.58, y - s * 1.95),
                   (x + s * 0.48, y - s * 1.6)], fill=fill)


def build_group(mito):
    # 黑板：墨綠底色，中央偏亮，四角壓暗
    board = gradient(W, H, [
        (0.0, (24, 66, 52)),
        (0.35, (36, 92, 72)),
        (0.68, (31, 82, 64)),
        (1.0, (20, 55, 44)),
    ])
    canvas = Image.fromarray(board.astype(np.uint8), 'RGB').convert('RGBA')

    # 粉筆擦拭的雲霧痕
    smudge = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(smudge)
    rnd = random.Random(20201007)
    for _ in range(26):
        cx, cy = rnd.uniform(0, W), rnd.uniform(0, H)
        rx, ry = rnd.uniform(140, 420), rnd.uniform(50, 160)
        sd.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(190, 225, 205, rnd.randint(8, 22)))
    canvas.alpha_composite(smudge.filter(ImageFilter.GaussianBlur(55)))

    # 木框：外框深木色、內緣高光
    frame = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    fd.rectangle((0, 0, W, 30), fill=(122, 78, 44, 255))
    fd.rectangle((0, H - 30, W, H), fill=(122, 78, 44, 255))
    fd.rectangle((0, 0, 30, H), fill=(122, 78, 44, 255))
    fd.rectangle((W - 30, 0, W, H), fill=(122, 78, 44, 255))
    fd.rectangle((30, 30, W - 30, 44), fill=(74, 44, 22, 200))
    fd.rectangle((30, 30, 44, H - 30), fill=(74, 44, 22, 200))
    fd.line((0, 30, W, 30), fill=(196, 140, 88, 255), width=4)
    fd.line((30, 0, 30, H), fill=(196, 140, 88, 255), width=4)
    canvas.alpha_composite(frame)

    # 黑板上的粉筆細框（雙線、略手繪）
    border = chalk_layer((W, H), lambda d: (
        d.rounded_rectangle((74, 74, W - 74, H - 74), radius=22, outline=(244, 248, 238, 205), width=5),
        d.rounded_rectangle((90, 90, W - 90, H - 90), radius=14, outline=(244, 248, 238, 105), width=2),
    ), seed=11)
    canvas.alpha_composite(border)

    # 左側粉筆文字
    white = (248, 250, 242, 240)
    cream = (255, 238, 170, 235)
    pink = (255, 168, 200, 235)
    mint = (166, 238, 214, 225)

    f_kicker = load_jp(58, bold=True)
    f_title = load_jp(156, bold=True)
    f_sub = load_jp(70, bold=True)
    f_mid = load_jp(54)
    f_small = load_jp(42)
    f_en = ImageFont.truetype(CHALK_EN, 78)
    f_en_s = ImageFont.truetype(CHALK_EN, 46)

    def text_block(d):
        d.text((150, 132), 'それゆけ！', font=f_kicker, fill=cream)
        d.text((146, 200), '学級委員長', font=f_title, fill=white)
        # 標題下的粉紅粉筆波浪底線
        pts = [(150 + i * 22, 398 + (10 if i % 2 else -8)) for i in range(29)]
        d.line(pts, fill=pink, width=10, joint='curve')
        d.text((152, 432), '月ノ美兎', font=f_sub, fill=mint)
        d.text((470, 446), '／ にじさんじ', font=f_small, fill=(236, 244, 236, 215))

    canvas.alpha_composite(chalk_layer((W, H), text_block, seed=3))

    # 「起立！ きをつけ！」粉筆字
    def salute_block(d):
        d.text((150, 560), '起立！', font=f_sub, fill=cream)
        d.text((330, 560), 'きをつけ！', font=f_sub, fill=white)
        d.line((150, 652, 640, 646), fill=(255, 238, 170, 190), width=6)
        d.text((150, 682), '放課後は　わたくしの元へ集合よ', font=f_mid, fill=(244, 248, 240, 230))
        d.text((150, 766), 'しゃららん　しゃらららん', font=f_mid, fill=pink)

    canvas.alpha_composite(chalk_layer((W, H), salute_block, seed=5))

    # 英文粉筆字
    def en_block(d):
        d.text((150, 846), 'Here comes the', font=f_en_s, fill=(236, 244, 236, 210))
        d.text((150, 898), 'GAKKYU-IINCHOU', font=f_en, fill=cream)

    canvas.alpha_composite(chalk_layer((W, H), en_block, seed=9))

    # 粉筆塗鴉：音符、星星、愛心、笑臉
    def doodle(d):
        music_note(d, 810, 160, 30, cream, double=True)
        music_note(d, 760, 512, 22, mint, double=False)
        music_note(d, 1060, 760, 24, pink, double=False)
        for x, y, r, col in [(700, 250, 22, cream), (860, 420, 16, pink), (1010, 200, 19, mint),
                             (660, 800, 18, pink), (1000, 760, 15, cream)]:
            star(d, x, y, r, col, 4)
        # 愛心
        hx, hy, hs = 840, 640, 46
        d.ellipse((hx - hs, hy - hs * 0.7, hx, hy + hs * 0.35), fill=(255, 150, 190, 220))
        d.ellipse((hx, hy - hs * 0.7, hx + hs, hy + hs * 0.35), fill=(255, 150, 190, 220))
        d.polygon([(hx - hs * 0.94, hy + hs * 0.05), (hx + hs * 0.94, hy + hs * 0.05), (hx, hy + hs * 1.15)],
                  fill=(255, 150, 190, 220))
        # 花朵印章（委員長認證）
        cx, cy, r = 930, 930, 96
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(255, 168, 200, 220), width=8)
        d.ellipse((cx - r + 18, cy - r + 18, cx + r - 18, cy + r - 18), outline=(255, 168, 200, 150), width=3)
        for k in range(5):
            a = k * math.tau / 5 - math.pi / 2
            px, py = cx + math.cos(a) * 30, cy + math.sin(a) * 30
            d.ellipse((px - 14, py - 14, px + 14, py + 14), fill=(255, 168, 200, 190))
        d.ellipse((cx - 12, cy - 12, cx + 12, cy + 12), fill=(255, 238, 170, 240))

    canvas.alpha_composite(chalk_layer((W, H), doodle, seed=13))

    # 角色：右側全身立繪，腳底站在黑板下緣
    height = 1010
    scale = height / mito.height
    mw = max(1, int(round(mito.width * scale)))
    mh = max(1, int(round(mito.height * scale)))
    sprite = mito.resize((mw, mh), Image.LANCZOS)
    foot_x, foot_y = 1400, 1046
    left = int(round(foot_x - mw / 2))
    top = int(round(foot_y - mh))

    # 粉筆光暈與腳下陰影
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((left - 120, top + 40, left + mw + 120, foot_y), fill=(255, 250, 220, 70))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(80)))
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((foot_x - mw * 0.44, foot_y - 34, foot_x + mw * 0.44, foot_y + 14),
                                   fill=(10, 30, 22, 110))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))
    canvas.alpha_composite(sprite, (left, top))

    # 角色周圍的粉筆星芒
    def around(d):
        rnd2 = random.Random(1007)
        for _ in range(26):
            x = rnd2.uniform(left - 90, left + mw + 110)
            y = rnd2.uniform(top + 10, foot_y - 120)
            if left + 10 < x < left + mw - 10 and top + 10 < y < foot_y - 20:
                continue
            r = rnd2.uniform(5, 13)
            col = rnd2.choice([(255, 238, 170, 210), (255, 168, 200, 210), (244, 248, 240, 200)])
            star(d, x, y, r, col, 4)

    canvas.alpha_composite(chalk_layer((W, H), around, seed=17))

    # 底部粉筆槽：粉筆與板擦
    tray = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(tray)
    td.rectangle((30, H - 58, W - 30, H - 30), fill=(150, 98, 56, 255))
    td.rectangle((30, H - 62, W - 30, H - 52), fill=(202, 148, 94, 255))
    for x, col, ln in [(1060, (250, 248, 240), 78), (1150, (255, 168, 200), 62), (1224, (255, 236, 150), 70),
                       (1590, (166, 238, 214), 66), (1668, (250, 248, 240), 58)]:
        td.rounded_rectangle((x, H - 76, x + ln, H - 62), radius=6, fill=col + (255,))
    # 板擦
    td.rounded_rectangle((596, H - 86, 712, H - 58), radius=8, fill=(238, 214, 170, 255))
    td.rectangle((596, H - 68, 712, H - 58), fill=(92, 108, 140, 255))
    canvas.alpha_composite(tray)

    # 四角暗角
    vig = Image.new('L', (W, H), 0)
    vd = ImageDraw.Draw(vig)
    vd.ellipse((-260, -220, W + 260, H + 260), fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(120))
    dark = Image.new('RGBA', (W, H), (6, 20, 14, 120))
    canvas = Image.composite(canvas, Image.alpha_composite(canvas, dark), vig)

    face = [int(round(left + FACE[0] * scale)), int(round(top + FACE[1] * scale))]
    return canvas.convert('RGB'), face


def append_portrait(img, head, start_index):
    atlas = Image.open(os.path.join(CAST, 'portraits.webp')).convert('RGBA')
    cell = PORTRAIT_SIZE
    cols = atlas.width // cell
    old_rows = atlas.height // cell
    rows = max(old_rows, (start_index + 1 + cols - 1) // cols)
    out = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0))
    out.paste(atlas, (0, 0))
    cx, cy = head
    size = min(img.width, int(round(img.height * 0.25)))
    left = max(0, min(img.width - size, int(round(cx - size * 0.5))))
    top = max(0, min(img.height - size, int(round(cy - size * 0.42))))
    crop = img.crop((left, top, left + size, top + size)).resize((cell, cell), Image.LANCZOS)
    out.paste(crop, ((start_index % cols) * cell, (start_index // cols) * cell))
    out.save(os.path.join(CAST, 'portraits.webp'), 'WEBP', quality=92, method=6)


def build_cover():
    raw = Image.open(os.path.join(SRC, 'thumb-max.jpg')).convert('RGB')
    s = raw.height
    left = 108
    raw.crop((left, 0, left + s, s)).resize((720, 720), Image.LANCZOS).save(
        os.path.join(REF, 'cover.jpg'), 'JPEG', quality=90, optimize=True)


def main():
    os.makedirs(REF, exist_ok=True)
    mito = Image.open(os.path.join(SRC, 'src/full-body.webp')).convert('RGBA')
    assert mito.size == (800, 2675), mito.size
    out_name = 'tsukino-0.png'
    mito.save(os.path.join(CAST, out_name), optimize=True)

    group, face = build_group(mito)
    group.save(os.path.join(REF, 'group.png'), optimize=True)
    build_cover()
    print('group.png faces:', json.dumps([face]))

    manifest = os.path.join(CAST, 'cast.json')
    cast = json.load(open(manifest, encoding='utf-8'))
    existing = cast.get('tsukino') or []
    if existing and 'portrait' in existing[0]:
        start = existing[0]['portrait']
    else:
        used = [e.get('portrait', -1) for entries in cast.values() for e in entries]
        start = max(used) + 1 if used else 0
        append_portrait(mito, FACE, start)
    cast['tsukino'] = [{
        'name': '月ノ美兎', 'sheet': 'tsukino/src/full-body.webp', 'file': out_name,
        'intact': True, 'w': mito.width, 'h': mito.height,
        'headX': FACE[0], 'headY': FACE[1], 'source': [0, 0], 'color': '#d94f7e', 'portrait': start,
    }]
    with open(manifest, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('cast.json updated: tsukino x 1, portrait', start)


if __name__ == '__main__':
    main()

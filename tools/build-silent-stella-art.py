#!/usr/bin/env python3
"""SH1ON from いきづらい部！「Silent Stella」（イキヅライブ！ LOVELIVE! BLUEBIRD）的主視覺。

以官方角色頁的佐々木翔音全身立繪 assets/ref/cast/ikizurai-9.png，
合成 1920×1080 的午夜藍舞台：官方歌詞影片的深夜藍 #191970、巨大月牙行星、
衛星軌道、窗簾透出的光束與滿天星斗，翔音站在左側，臉部朝向行星。
同時印出 ARTS 的人臉錨點。

輸出：
  assets/ref/silent-stella/group.png   1920×1080 主視覺

用法：python3 tools/build-silent-stella-art.py
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = os.path.join(ROOT, 'assets/ref/cast')
REF = os.path.join(ROOT, 'assets/ref/silent-stella')
W, H = 1920, 1080
MIDNIGHT = (25, 25, 112)  # #191970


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


def radial_glow(w, h, cx, cy, radius, color, alpha):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / radius
    a = np.clip(1 - d, 0, 1) ** 2 * alpha
    layer = np.zeros((h, w, 4), dtype=np.uint8)
    layer[..., 0], layer[..., 1], layer[..., 2] = color
    layer[..., 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(layer, 'RGBA')


def sparkle(d, cx, cy, r, color, alpha=255, rot=0.0):
    """四角星，回傳畫在指定 draw 上的多邊形。"""
    pts = []
    for k in range(8):
        ang = rot + k * math.pi / 4
        rr = r if k % 2 == 0 else r * 0.22
        pts.append((cx + math.sin(ang) * rr, cy - math.cos(ang) * rr))
    d.polygon(pts, fill=color + (alpha,))


def main():
    base = gradient(W, H, [
        (0.0, (2, 4, 20)),
        (0.34, (7, 11, 48)),
        (0.70, MIDNIGHT),
        (1.0, (6, 8, 32)),
    ])
    canvas = Image.fromarray(base.astype(np.uint8), 'RGB').convert('RGBA')

    # 深夜的柔光：翔音背後與行星背後各一盞
    canvas.alpha_composite(radial_glow(W, H, 650, 470, 700, (80, 100, 255), 0.34))
    canvas.alpha_composite(radial_glow(W, H, 1490, 455, 720, (100, 125, 255), 0.32))
    canvas.alpha_composite(radial_glow(W, H, 960, 900, 900, (60, 50, 190), 0.28))

    # 滿天星斗：先撒小星點，再放幾顆較亮的四角星
    rng = random.Random(20260315)
    stars = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    for _ in range(520):
        x, y = rng.uniform(0, W), rng.uniform(0, H * 0.92)
        r = rng.choice([0.7, 0.9, 1.1, 1.4, 1.8, 2.2, 2.8])
        a = rng.randrange(70, 235)
        col = rng.choice([(255, 255, 255), (214, 224, 255), (185, 200, 255), (236, 214, 255)])
        sd.ellipse((x - r, y - r, x + r, y + r), fill=col + (a,))
    for i in range(34):
        x, y = rng.uniform(30, W - 30), rng.uniform(20, H * 0.8)
        r = rng.uniform(7, 20)
        sparkle(sd, x, y, r, (235, 242, 255), rng.randrange(150, 240), rng.uniform(-0.3, 0.3))
    canvas.alpha_composite(stars)

    # 左側窗簾：半透明的午夜藍布幔與褶皺
    curtain = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(curtain)
    for x0, width, col, a in [(-40, 170, (42, 48, 150), 150), (90, 150, (58, 64, 180), 120), (210, 120, (34, 38, 128), 110)]:
        cd.rectangle((x0, 0, x0 + width, H), fill=col + (a,))
    for fx in range(20, 330, 42):
        cd.line([(fx, 0), (fx + 28, H)], fill=(160, 175, 255, 46), width=3)
        cd.line([(fx + 8, 0), (fx + 36, H)], fill=(8, 10, 40, 90), width=5)
    canvas.alpha_composite(curtain.filter(ImageFilter.GaussianBlur(1.2)))

    # 窗簾縫隙透出的斜向光束
    beams = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(beams)
    for x0, x1, a in [(120, 520, 30), (230, 760, 22), (330, 1010, 16)]:
        bd.polygon([(x0, 0), (x0 + 120, 0), (x1 + 360, H), (x1, H)], fill=(150, 170, 255, a))
    canvas.alpha_composite(beams.filter(ImageFilter.GaussianBlur(18)))

    # 低調的製作標記，放在行星上方的星空
    watermark = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(watermark)
    font_path = '/System/Library/Fonts/Supplemental/Didot.ttc'
    try:
        wf2 = ImageFont.truetype(font_path, 40)
    except OSError:
        wf2 = ImageFont.load_default()
    wd.text((1010, 150), 'S H 1 O N   ·   # 1 9 1 9 7 0', font=wf2, fill=(200, 212, 255, 150))
    canvas.alpha_composite(watermark)

    # 月牙行星：像官方縮圖右側那顆巨大的淺藍行星
    planet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(planet)
    cx, cy, R = 1490, 455, 392
    # 行星外圍的大氣輝光
    halo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(halo).ellipse((cx - R - 14, cy - R - 14, cx + R + 14, cy + R + 14), outline=(140, 168, 255, 150), width=26)
    planet.alpha_composite(halo.filter(ImageFilter.GaussianBlur(20)))
    pd.ellipse((cx - R, cy - R, cx + R, cy + R), fill=(120, 140, 255, 255))
    # 行星本體漸層
    body = gradient(2 * R, 2 * R, [(0.0, (242, 247, 255)), (0.38, (170, 190, 255)), (0.72, (92, 112, 232)), (1.0, (42, 52, 150))])
    body_img = Image.fromarray(body.astype(np.uint8), 'RGB').convert('RGBA')
    mask = Image.new('L', (2 * R, 2 * R), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, 2 * R - 1, 2 * R - 1), fill=255)
    planet.paste(body_img, (cx - R, cy - R), mask)
    # 陰影圓往左上偏移，只留下右下的明亮月牙
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((cx - R - 108, cy - R - 48, cx + R - 108, cy + R - 48), fill=(10, 13, 52, 236))
    planet.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))
    # 暗面仍留一點深藍反光，不要變成死黑
    inner = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(inner).ellipse((cx - R + 60, cy - R + 40, cx + R - 130, cy + R - 30), fill=(28, 34, 104, 70))
    planet.alpha_composite(inner.filter(ImageFilter.GaussianBlur(40)))
    # 月牙外緣的亮邊
    rim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rim)
    rd.arc((cx - R, cy - R, cx + R, cy + R), 300, 110, fill=(225, 236, 255, 235), width=10)
    planet.alpha_composite(rim.filter(ImageFilter.GaussianBlur(3)))
    canvas.alpha_composite(planet)

    # 行星軌道：兩圈傾斜的細線與一顆小衛星
    orbit = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(orbit)
    ox, oy = 1490, 470
    for rx, ry, ang, a, wd_ in [(600, 172, -16, 100, 3), (760, 236, -16, 55, 2), (460, 120, -16, 70, 2)]:
        ring = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        rd2 = ImageDraw.Draw(ring)
        rd2.ellipse((ox - rx, oy - ry, ox + rx, oy + ry), outline=(168, 190, 255, a), width=wd_)
        ring = ring.rotate(ang, resample=Image.BICUBIC, center=(ox, oy))
        orbit.alpha_composite(ring)
    # 衛星：本體＋兩片太陽能板＋訊號光點
    sx, sy = 1060, 352
    od.rectangle((sx - 18, sy - 22, sx + 18, sy + 22), fill=(214, 224, 255, 245))
    od.rectangle((sx - 10, sy - 12, sx + 10, sy + 12), fill=(90, 108, 220, 255))
    od.rectangle((sx - 86, sy - 15, sx - 24, sy + 15), fill=(70, 100, 230, 235), outline=(180, 200, 255, 255), width=3)
    od.rectangle((sx + 24, sy - 15, sx + 86, sy + 15), fill=(70, 100, 230, 235), outline=(180, 200, 255, 255), width=3)
    for px in range(sx - 74, sx - 30, 22):
        od.line([(px, sy - 13), (px, sy + 13)], fill=(160, 185, 255, 150), width=2)
    for px in range(sx + 34, sx + 82, 22):
        od.line([(px, sy - 13), (px, sy + 13)], fill=(160, 185, 255, 150), width=2)
    od.line([(sx, sy - 22), (sx, sy - 46)], fill=(210, 222, 255, 230), width=3)
    od.ellipse((sx - 7, sy - 54, sx + 7, sy - 40), fill=(255, 255, 255, 255))
    orbit.alpha_composite(radial_glow(W, H, sx, sy, 110, (140, 165, 255), 0.45))
    canvas.alpha_composite(orbit)

    # 佐々木翔音：官方全身立繪，稍微染上月夜冷色並加上右緣輪廓光
    meta = json.load(open(os.path.join(CAST, 'cast.json'), encoding='utf-8'))['ikizurai'][9]
    img = Image.open(os.path.join(CAST, meta['file'])).convert('RGBA')
    target_h = 1012
    scale = target_h / img.height
    w, h = int(round(img.width * scale)), int(round(img.height * scale))
    sp = img.resize((w, h), Image.LANCZOS)
    arr = np.asarray(sp).astype(np.float32)
    yy = np.linspace(0, 1, h)[:, None, None]
    tint = np.array([165, 178, 255], dtype=np.float32)[None, None, :] * (1 - yy) + np.array([126, 112, 238], dtype=np.float32)[None, None, :] * yy
    arr[..., :3] = arr[..., :3] * 0.84 + tint * 0.16
    # 稍微壓暗下半身，讓臉與眼睛更亮
    arr[..., :3] *= (1.0 - 0.10 * yy)
    sp = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA')
    cx_m, foot = 640, 1088
    left, top = int(round(cx_m - w / 2)), foot - h

    # 腳下柔和的藍紫光暈
    canvas.alpha_composite(radial_glow(W, H, cx_m, 980, 300, (80, 80, 220), 0.34))
    # 人物右側的冷色輪廓光
    alpha = sp.split()[3]
    rim_mask = Image.new('L', (W, H), 0)
    rim_mask.paste(alpha, (left + 7, top - 3))
    rim_layer = Image.new('RGBA', (W, H), (150, 180, 255, 0))
    rim_layer.putalpha(rim_mask.filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * 0.55)))
    canvas.alpha_composite(rim_layer)
    canvas.alpha_composite(sp, (left, top))

    # 幾顆飄在人物前景的星屑
    fg = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    for x, y, r, a in [(430, 250, 16, 210), (880, 610, 11, 180), (1010, 210, 20, 190), (1210, 800, 9, 150), (360, 760, 12, 170), (1750, 760, 14, 180), (850, 160, 8, 170)]:
        sparkle(fd, x, y, r, (225, 235, 255), a, 0.2)
    canvas.alpha_composite(fg)

    # 底部壓暗，讓 PV 歌詞卡與播放器封面文字都清楚
    bottom = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd2 = ImageDraw.Draw(bottom)
    for y in range(760, H):
        a = int(205 * ((y - 760) / (H - 760)) ** 1.5)
        bd2.line([(0, y), (W, y)], fill=(4, 5, 20, a))
    canvas.alpha_composite(bottom)

    # 暗角與細緻顆粒
    vig = radial_glow(W, H, W / 2, H / 2, 1250, (0, 0, 0), 1.0)
    inv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    inv.putalpha(vig.split()[3].point(lambda v: int(v * 0.55)))
    canvas.alpha_composite(inv)
    rng2 = np.random.default_rng(191970)
    noise = rng2.normal(0, 4.2, (H, W, 1)).repeat(3, axis=2)
    rgb = np.clip(np.asarray(canvas.convert('RGB')).astype(np.float32) + noise, 0, 255).astype(np.uint8)
    out = Image.fromarray(rgb, 'RGB')

    os.makedirs(REF, exist_ok=True)
    out.save(os.path.join(REF, 'group.png'))
    fx = left + meta['headX'] * scale
    fy = top + meta['headY'] * scale
    print('faces:', json.dumps([[int(round(fx)), int(round(fy))]]))
    print('saved', os.path.relpath(os.path.join(REF, 'group.png'), ROOT), out.size)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""把マケイン的十七張官方立繪拼成一張連號縮圖，方便一次看完角色對應。

用法：/usr/bin/python3 tools/contact-makeine.py
輸出：assets/ref/makeine/contact.png
"""
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/makeine')
OUT = os.path.join(REF, 'contact.png')

# 官方角色頁的順序：編號、名字、聲優。
CHARS = [
    (1, '温水和彦', '梅田修一朗'),
    (2, '八奈見杏菜', '遠野ひかる'),
    (3, '焼塩檸檬', '若山詩音'),
    (4, '小鞠知花', '寺澤百花'),
    (5, '温水佳樹', '田中美海'),
    (6, '月之木古都', '種﨑敦美'),
    (7, '玉木慎太郎', '小林裕介'),
    (8, '袴田草介', '逢坂良太'),
    (9, '姫宮華恋', '和氣あず未'),
    (10, '綾野光希', '小林千晃'),
    (11, '朝雲千早', '上田麗奈'),
    (12, '甘夏古奈美', '上坂すみれ'),
    (13, '小抜小夜', '斎藤千和'),
    (14, '志喜屋夢子', '安済知佳'),
    (15, '権藤アサミ', '関根明良'),
    (16, '放虎原ひばり', '七海ひろき'),
    (17, '馬剃天愛星', '諸星すみれ'),
]

CELL_W, CELL_H = 260, 620
COLS = 6
rows = (len(CHARS) + COLS - 1) // COLS
sheet = Image.new('RGBA', (COLS * CELL_W, rows * CELL_H), (255, 255, 255, 255))
draw = ImageDraw.Draw(sheet)

for i, (num, name, cv) in enumerate(CHARS):
    img = Image.open(os.path.join(REF, f'img_main{num:02d}.png')).convert('RGBA')
    scale = min(CELL_W / img.width, (CELL_H - 30) / img.height)
    w, h = int(img.width * scale), int(img.height * scale)
    resized = img.resize((w, h), Image.LANCZOS)
    cx = (i % COLS) * CELL_W + (CELL_W - w) // 2
    cy = (i // COLS) * CELL_H + 28
    sheet.alpha_composite(resized, (cx, cy))
    draw.text(((i % COLS) * CELL_W + 8, (i // COLS) * CELL_H + 6),
              f'{num} {name} / {cv}', fill=(0, 0, 0, 255))

sheet.save(OUT)
print(f'→ {OUT}  {sheet.width}x{sheet.height}')

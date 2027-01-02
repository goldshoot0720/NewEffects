#!/usr/bin/env python3
"""好き、お願い／FRUITS ZIPPER covered by 小清水透ら（にじさんじ）：1920×1080 主視覺。

全幅合圖去掉上下黑邊，抹掉畫面中央的英文字幕，再把七人完整留在 16:9 裡。
角色卡片由 tools/register-suki-onegai-cast.py 從同一張合圖裁出。
"""
import os

from PIL import Image, ImageDraw, ImageFilter

SRC = "/Volumes/adata/NewEffects/sukionegai/assets/ref/full.png"
OUT = "/Volumes/adata/NewEffects/repo/assets/ref/suki-onegai"
W, H = 1920, 1080
# 合圖上下是黑邊，人物在這一段裡。
TOP, BOT = 68, 652
# 「Lyric / I wish lovely kiss baby」壓在裙襬之間的光暈上。
TEXT = (500, 288, 800, 378)


def cover_text(im):
    """字幕在裙襬的光暈上。用正下方還沒有字的裙襬往上鋪，邊緣羽化。"""
    x0, y0, x1, y1 = 470, 278, 830, 372
    px = im.load()
    patch = im.crop((x0, y0, x1, y1)).copy()
    pp = patch.load()
    h = y1 - y0
    for y in range(h):
        src_y = min(y1 + 6 + (y % 28), 430)
        for x in range(x1 - x0):
            pp[x, y] = px[x0 + x, src_y]
    patch = patch.filter(ImageFilter.GaussianBlur(3))
    # 中間必須完全不透明，否則白字會從半透明的邊緣透出來。
    mask = Image.new("L", patch.size, 0)
    ImageDraw.Draw(mask).rectangle([8, 6, patch.width - 8, patch.height - 6], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(3))
    core = Image.new("L", patch.size, 0)
    ImageDraw.Draw(core).rectangle([20, 12, patch.width - 20, patch.height - 12], fill=255)
    from PIL import ImageChops
    im.paste(patch, (x0, y0), ImageChops.lighter(mask, core))
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    src = cover_text(Image.open(SRC).convert("RGB")).crop((0, TOP, 1279, BOT))
    sw, sh = src.size
    # 先鋪一層放大後裁掉的柔焦，上下才不會是一條死色。
    cover = max(W / sw, H / sh)
    bg = src.resize((round(sw * cover), round(sh * cover)), Image.LANCZOS)
    bg = bg.filter(ImageFilter.GaussianBlur(28))
    left = (bg.width - W) // 2
    top = (bg.height - H) // 2
    canvas = bg.crop((left, top, left + W, top + H))
    fitted_h = round(sh * W / sw)
    fitted = src.resize((W, fitted_h), Image.LANCZOS)
    y = (H - fitted_h) // 2
    canvas.paste(fitted, (0, y))
    canvas.save(os.path.join(OUT, "group.png"))
    canvas.save(os.path.join(OUT, "cover.jpg"), quality=90)
    # 卡片從同一張去掉白字的原圖裁，避免裙襬上還留著 Lyric。
    cover_text(Image.open(SRC).convert("RGB")).save(
        "/Volumes/adata/NewEffects/sukionegai/assets/ref/clean.png")
    print(f"group {W}x{H} fitted_y={y} fitted_h={fitted_h}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""おーぷん☆きゃんばす：ハニカム主視覺。去掉截圖底下的進度條與右下角時間。"""
import os

from PIL import Image, ImageDraw

SRC = "/Volumes/adata/NewEffects/opencanvas/assets/ref/key.png"
OUT = "/Volumes/adata/NewEffects/repo/assets/ref/opencanvas"
W, H = 1920, 1080


def main():
    im = Image.open(SRC).convert("RGB")
    im = im.crop((0, 0, im.width, 414))
    draw = ImageDraw.Draw(im)
    # 右下角播放時間不屬於主視覺；框要蓋住徽章左緣，避免縮放後留下黑線。
    draw.rectangle((652, 364, 748, 413), fill=(255, 255, 255))
    stage = im.resize((W, H), Image.Resampling.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    stage.save(f"{OUT}/group.png")
    stage.save(f"{OUT}/cover.jpg", quality=90)
    print(stage.size)


if __name__ == "__main__":
    main()

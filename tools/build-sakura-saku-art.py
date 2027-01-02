#!/usr/bin/env python3
"""さくらさくら咲く／marble：ほしみつ主視覺。右側標題留在畫面上。"""
import os

from PIL import Image

SRC = "/Volumes/adata/NewEffects/sakurasaku/assets/ref/key.png"
OUT = "/Volumes/adata/NewEffects/repo/assets/ref/sakura-saku"
W, H = 1920, 1080


def main():
    im = Image.open(SRC).convert("RGB")
    stage = im.resize((W, H), Image.Resampling.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    stage.save(f"{OUT}/group.png")
    stage.save(f"{OUT}/cover.jpg", quality=90)
    print(stage.size)


if __name__ == "__main__":
    main()

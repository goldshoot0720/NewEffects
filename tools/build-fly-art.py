#!/usr/bin/env python3
"""Fly／中山愛梨沙：1920×1080 主視覺。

使用者提供的《こみっくパーティー》拼圖已是 16:9，右側標誌留在畫面上。
角色卡片由 tools/register-fly-cast.py 從同一張圖裁出。
"""
import os

from PIL import Image

SRC = "/Volumes/adata/NewEffects/fly/assets/ref/key.png"
OUT = "/Volumes/adata/NewEffects/repo/assets/ref/fly"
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

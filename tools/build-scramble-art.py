#!/usr/bin/env python3
"""スクランブル／堀江由衣 with UNSCANDAL：1920×1080 主視覺。

使用者提供的《スクールランブル》主視覺已是 16:9，右側標題留在畫面上。
角色卡片由 tools/register-scramble-cast.py 從同一張圖裁出。
"""
import os

from PIL import Image

SRC = "/Volumes/adata/NewEffects/scramble/assets/ref/key.png"
OUT = "/Volumes/adata/NewEffects/repo/assets/ref/scramble"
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

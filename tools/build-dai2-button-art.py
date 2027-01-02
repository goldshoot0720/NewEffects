#!/usr/bin/env python3
"""ダ・カーポ ～第2ボタンの誓い～／加藤恵（CV.安野希世乃）：1920×1080 主視覺。

使用者提供的《冴えない彼女の育てかた》軟木板主視覺已是 16:9，
Blessing Software 標誌與作品標題留在畫面上，不另壓標題。
角色卡片由 tools/register-dai2-button-cast.py 從同一張圖裁出。
"""
from PIL import Image

SRC = "/Volumes/adata/NewEffects/dai2button/assets/ref/key.png"
OUT = "/Volumes/adata/NewEffects/repo/assets/ref/dai2-button"
W, H = 1920, 1080


def main():
    im = Image.open(SRC).convert("RGB")
    stage = im.resize((W, H), Image.Resampling.LANCZOS)
    import os
    os.makedirs(OUT, exist_ok=True)
    stage.save(f"{OUT}/group.png")
    stage.save(f"{OUT}/cover.jpg", quality=90)
    print(stage.size)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""せんちめんたる じぇねれ〜しょん／時東ぁみ：二學期主視覺。

右側標題與「二学期」黑板留在畫面上。右下播放鍵塗成白底。
角色卡片由 tools/register-nigakki-cast.py 從同一張圖裁出。
"""
import os

from PIL import Image

SRC = "/Volumes/adata/NewEffects/senchimental/assets/ref/key.png"
OUT = "/Volumes/adata/NewEffects/repo/assets/ref/nigakki"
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

#!/usr/bin/env python3
"""羽竜メイ：從翻唱縮圖裁出角色卡片，登錄 cast.json。"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("/Volumes/adata/NewEffects/repo")
SRC = ROOT / "assets" / "ref" / "shuffle" / "cover.jpg"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"
GROUP = "shuffle"
# 去掉底部播放器列之後，粉髮角色在畫面左中
CROP = (70, 0, 530, 352)
HEAD = (250, 95)  # 裁切前的臉部座標
SCALE = 2


def main():
    cast = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if GROUP in cast:
        print("already registered")
        return
    art = Image.open(SRC).convert("RGB").crop(CROP)
    art = art.resize((art.width * SCALE, art.height * SCALE), Image.LANCZOS)
    art = art.filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2)).convert("RGBA")
    w, h = art.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=36, fill=255)
    art.putalpha(mask)
    art.save(OUT / f"{GROUP}-0.png")
    head = ((HEAD[0] - CROP[0]) * SCALE, (HEAD[1] - CROP[1]) * SCALE)
    tile = 96
    size = min(w, int(h * 0.72))
    left = max(0, min(w - size, int(head[0] - size * 0.5)))
    top = max(0, min(h - size, int(head[1] - size * 0.32)))
    face = art.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
    existing = [m["portrait"] for g in cast.values() if isinstance(g, list) for m in g if "portrait" in m]
    portrait = max(existing) + 1
    atlas = Image.open(OUT / "portraits.webp").convert("RGBA")
    cols = atlas.width // tile
    rows = atlas.height // tile
    need = (portrait + cols) // cols
    if need > rows:
        grown = Image.new("RGBA", (atlas.width, need * tile), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    atlas.alpha_composite(face, (portrait % cols * tile, portrait // cols * tile))
    atlas.save(OUT / "portraits.webp", "WEBP", quality=88)
    cast[GROUP] = [{
        "name": "羽竜メイ",
        "sheet": "shuffle/cover.jpg",
        "file": f"{GROUP}-0.png",
        "intact": True,
        "w": w,
        "h": h,
        "headX": head[0],
        "headY": head[1],
        "source": [CROP[0], CROP[1]],
        "portrait": portrait,
    }]
    MANIFEST.write_text(json.dumps(cast, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{w}x{h} head={head} portrait={portrait}")


if __name__ == "__main__":
    main()

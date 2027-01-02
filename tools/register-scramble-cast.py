#!/usr/bin/env python3
"""スクールランブル八人：從主視覺裁出卡片，登錄 cast.json。"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("/Volumes/adata/NewEffects/repo")
SRC = Path("/Volumes/adata/NewEffects/scramble/assets/ref/key.png")
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"
GROUP = "scramble"
SCALE = 2
# (裁切, 臉, 名字) 座標在 1279×720 原圖上
PEOPLE = [
    ((0, 230, 320, 718), (150, 400), "塚本天満"),
    ((70, 120, 250, 430), (155, 210), "烏丸大路"),
    ((220, 160, 480, 520), (340, 270), "周防美琴"),
    ((300, 350, 640, 718), (470, 470), "沢近愛理"),
    ((190, 30, 360, 310), (270, 130), "塚本八雲"),
    ((320, 0, 450, 200), (385, 75), "花井春樹"),
    ((406, 0, 444, 76), (415, 42), "高野晶"),
    ((410, 40, 640, 430), (465, 105), "播磨拳児"),
]


def main():
    cast = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if GROUP in cast:
        del cast[GROUP]
    art = Image.open(SRC).convert("RGB")
    tile = 96
    existing = [m["portrait"] for g in cast.values() if isinstance(g, list) for m in g if "portrait" in m]
    portrait = max(existing) + 1
    atlas = Image.open(OUT / "portraits.webp").convert("RGBA")
    cols = atlas.width // tile
    members = []
    for i, (crop, head, name) in enumerate(PEOPLE):
        card = art.crop(crop)
        card = card.resize((card.width * SCALE, card.height * SCALE), Image.Resampling.LANCZOS)
        card = card.filter(ImageFilter.UnsharpMask(radius=1.1, percent=35, threshold=2)).convert("RGBA")
        w, h = card.size
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=28, fill=255)
        card.putalpha(mask)
        card.save(OUT / f"{GROUP}-{i}.png")
        hx = (head[0] - crop[0]) * SCALE
        hy = (head[1] - crop[1]) * SCALE
        size = min(w, int(h * 0.46))
        left = max(0, min(w - size, int(hx - size * 0.5)))
        top = max(0, min(h - size, int(hy - size * 0.38)))
        face = card.crop((left, top, left + size, top + size)).resize((tile, tile), Image.Resampling.LANCZOS)
        rows = atlas.height // tile
        need = (portrait + cols) // cols
        if need > rows:
            grown = Image.new("RGBA", (atlas.width, need * tile), (0, 0, 0, 0))
            grown.paste(atlas, (0, 0))
            atlas = grown
        atlas.alpha_composite(face, (portrait % cols * tile, portrait // cols * tile))
        members.append({
            "name": name,
            "sheet": "scramble/group.png",
            "file": f"{GROUP}-{i}.png",
            "intact": True,
            "w": w,
            "h": h,
            "headX": hx,
            "headY": hy,
            "source": [crop[0], crop[1]],
            "portrait": portrait,
        })
        print(f"{i} {name} {w}x{h} head=({hx},{hy}) portrait={portrait}")
        portrait += 1
    atlas.save(OUT / "portraits.webp", "WEBP", quality=88)
    cast[GROUP] = members
    MANIFEST.write_text(json.dumps(cast, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

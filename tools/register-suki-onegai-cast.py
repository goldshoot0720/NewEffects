#!/usr/bin/env python3
"""小清水透ら七人：從合圖裁出全身卡片，登錄 cast.json。由左至右是影片上的順序。"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("/Volumes/adata/NewEffects/repo")
SRC = Path("/Volumes/adata/NewEffects/sukionegai/assets/ref/clean.png")
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"
GROUP = "sukiOnegai"
SCALE = 2
# (裁切, 裁切前的臉, 名字)
PEOPLE = [
    ((8, 68, 200, 652), (95, 145), "小清水透"),
    ((185, 68, 365, 652), (268, 155), "倉持めると"),
    ((350, 68, 530, 652), (430, 175), "栞葉るり"),
    ((515, 68, 690, 652), (590, 155), "綺沙良"),
    ((675, 68, 860, 652), (755, 168), "司賀りこ"),
    ((845, 68, 1035, 652), (930, 175), "珠乃井ナナ"),
    ((1010, 68, 1274, 652), (1155, 165), "早乙女ベリー"),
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
        card = card.resize((card.width * SCALE, card.height * SCALE), Image.LANCZOS)
        card = card.filter(ImageFilter.UnsharpMask(radius=1.1, percent=35, threshold=2)).convert("RGBA")
        w, h = card.size
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=28, fill=255)
        card.putalpha(mask)
        card.save(OUT / f"{GROUP}-{i}.png")
        hx = (head[0] - crop[0]) * SCALE
        hy = (head[1] - crop[1]) * SCALE
        size = min(w, int(h * 0.42))
        left = max(0, min(w - size, int(hx - size * 0.5)))
        top = max(0, min(h - size, int(hy - size * 0.38)))
        face = card.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        rows = atlas.height // tile
        need = (portrait + cols) // cols
        if need > rows:
            grown = Image.new("RGBA", (atlas.width, need * tile), (0, 0, 0, 0))
            grown.paste(atlas, (0, 0))
            atlas = grown
        atlas.alpha_composite(face, (portrait % cols * tile, portrait // cols * tile))
        members.append({
            "name": name,
            "sheet": "suki-onegai/group.png",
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

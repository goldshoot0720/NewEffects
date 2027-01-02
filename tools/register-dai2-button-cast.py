#!/usr/bin/env python3
"""加藤恵ら五人：從軟木板主視覺裁出卡片，登錄 cast.json。由左至右。"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("/Volumes/adata/NewEffects/repo")
SRC = Path("/Volumes/adata/NewEffects/dai2button/assets/ref/key.png")
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"
GROUP = "dai2Button"
SCALE = 2
# (裁切, 裁切前的臉, 名字) 座標在 1279×720 原圖上
PEOPLE = [
    ((18, 28, 292, 332), (78, 125), "氷堂美智留"),
    ((308, 338, 528, 668), (428, 408), "波島出海"),
    ((824, 168, 1060, 530), (918, 305), "加藤恵"),
    ((1048, 12, 1274, 360), (1172, 138), "霞ヶ丘詩羽"),
    ((1048, 424, 1274, 704), (1162, 500), "安芸倫也"),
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
        size = min(w, int(h * 0.42))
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
            "sheet": "dai2-button/group.png",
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

#!/usr/bin/env python3
"""從「楽園ファンファーレ」單曲封面（726×720）裁出御神楽星鎖的圓角卡片立繪，
登錄 cast.json 與 portraits.webp 頭像圖集。

封面左上紫髮雙馬尾的御神楽星鎖（本曲主唱，CV：大西沙織），
裁取 (0, 0, 440, 400) 加上圓角透明遮罩輸出 assets/ref/cast/esoragotoSpiral-0.png；
角色名牌依官方寫法：「御神楽星鎖」。

用法：python3 tools/register-esoragoto-spiral-cast.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "esoragoto-spiral"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "esoragotoSpiral"
NAME = "御神楽星鎖"
CROP = (0, 0, 440, 400)
HEAD = (190, 108)
RADIUS = 48


def main():
    art = Image.open(REF / "cover.jpg").convert("RGBA")
    card = art.crop(CROP)
    w, h = card.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS, fill=255)
    card.putalpha(mask)
    filename = f"{GROUP}-0.png"
    card.save(OUT / filename)

    cast = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if GROUP in cast:
        print(f"cast.json 已有 {GROUP} 群，略過。")
        return
    existing = [m["portrait"] for g in cast.values() if isinstance(g, list) for m in g if "portrait" in m]
    base = max(existing) + 1 if existing else 0

    atlas_path = OUT / "portraits.webp"
    atlas = Image.open(atlas_path).convert("RGBA")
    tile = 96
    cols = atlas.width // tile
    rows = atlas.height // tile
    need = (base + 1 + cols - 1) // cols
    if need > rows:
        grown = Image.new("RGBA", (atlas.width, need * tile), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    size = min(card.width, int(round(card.height * 0.8)))
    left = max(0, min(card.width - size, int(round(HEAD[0] - size * 0.5))))
    top = max(0, min(card.height - size, int(round(HEAD[1] - size * 0.42))))
    face = card.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
    atlas.alpha_composite(face, (base % cols * tile, base // cols * tile))
    atlas.save(atlas_path, "WEBP", quality=88)

    cast[GROUP] = [{
        "name": NAME,
        "sheet": "esoragoto-spiral/cover.jpg",
        "file": filename,
        "intact": True,
        "w": w,
        "h": h,
        "headX": HEAD[0],
        "headY": HEAD[1],
        "source": [CROP[0], CROP[1]],
        "portrait": base,
    }]
    MANIFEST.write_text(json.dumps(cast, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{filename}  {w}x{h}  head={HEAD}")
    print(f"→ cast.json：登錄 {GROUP} 1 人，頭像 {base}")


if __name__ == "__main__":
    main()

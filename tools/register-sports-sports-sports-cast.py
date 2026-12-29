#!/usr/bin/env python3
"""從「スポーツ！スポーツ！スポーツ！」官方 MV 截圖（assets/ref/sports-sports-sports/ref.jpg，750×420）右側
裁出高坂海美的圓角卡片立繪，登錄 cast.json 與 portraits.webp 頭像圖集。

截圖右半是官方演唱會卡面（啦啦隊服、手持大聲公），裁取 (486, 0, 750, 286) 避開底部的角色名牌與曲名，
以 Lanczos 放大 2 倍（528×572）讓 PV 放大時較清晰，加上圓角透明遮罩輸出
assets/ref/cast/sportsSports-0.png；角色名牌依官方寫法使用「高坂海美」。

用法：python3 tools/register-sports-sports-sports-cast.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "sports-sports-sports"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "sportsSports"
NAME = "高坂海美"
CROP = (486, 0, 750, 286)
SCALE = 2
HEAD = (166 * SCALE, 86 * SCALE)
RADIUS = 44 * SCALE


def main():
    art = Image.open(REF / "ref.jpg").convert("RGB")
    card = art.crop(CROP)
    w, h = card.size
    card = card.resize((w * SCALE, h * SCALE), Image.LANCZOS)
    card = card.filter(ImageFilter.UnsharpMask(radius=1.4, percent=60, threshold=2))
    card = card.convert("RGBA")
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
        "sheet": "sports-sports-sports/cover.jpg",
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

#!/usr/bin/env python3
"""從官方網站的角色立繪（assets/ref/kattou-tomorrow/{krai,liz,sitri,luke,ansem,tino}.png，416×509，透明背景）
登錄 TVアニメ『嘆きの亡霊は引退したい』cast 群「nagekiBourei」：
クライ・アンドリヒ、リィズ･スマート、シトリー・スマート、ルーク・サイコル、アンセム・スマート、ティノ・シェイド。

六張都是官方已擺好姿勢的立繪（intact），整張直接放進 assets/ref/cast/nagekiBourei-0..5.png，
名牌依官方日文寫法（リィズ･スマート 用半形中點，其餘全形・），頭像依 headX/headY 裁成 96×96 放進 portraits.webp。

用法：python3 tools/register-nageki-bourei-cast.py
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "kattou-tomorrow"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "nagekiBourei"
# (來源檔, 官方全名, 頭部中心 x, y)
MEMBERS = [
    ("krai.png", "クライ・アンドリヒ", 205, 158),
    ("liz.png", "リィズ･スマート", 205, 165),
    ("sitri.png", "シトリー・スマート", 205, 170),
    ("luke.png", "ルーク・サイコル", 207, 128),
    ("ansem.png", "アンセム・スマート", 210, 130),
    ("tino.png", "ティノ・シェイド", 207, 162),
]


def main():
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
    need = (base + len(MEMBERS) + cols - 1) // cols
    if need > rows:
        grown = Image.new("RGBA", (atlas.width, need * tile), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown

    entries = []
    for i, (src, name, hx, hy) in enumerate(MEMBERS):
        art = Image.open(REF / src).convert("RGBA")
        w, h = art.size
        filename = f"{GROUP}-{i}.png"
        art.save(OUT / filename)
        size = min(w, int(round(h * 0.8)))
        left = max(0, min(w - size, int(round(hx - size * 0.5))))
        top = max(0, min(h - size, int(round(hy - size * 0.42))))
        face = art.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        idx = base + i
        atlas.alpha_composite(face, (idx % cols * tile, idx // cols * tile))
        entries.append({
            "name": name,
            "sheet": "kattou-tomorrow/cover.jpg",
            "file": filename,
            "intact": True,
            "w": w,
            "h": h,
            "headX": hx,
            "headY": hy,
            "source": [0, 0],
            "portrait": idx,
        })
        print(f"{filename}  {w}x{h}  head=({hx},{hy})  portrait={idx}  {name}")

    atlas.save(atlas_path, "WEBP", quality=88)
    cast[GROUP] = entries
    MANIFEST.write_text(json.dumps(cast, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"→ cast.json：登錄 {GROUP} {len(entries)} 人，頭像 {base}–{base + len(entries) - 1}")


if __name__ == "__main__":
    main()

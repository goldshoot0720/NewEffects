#!/usr/bin/env python3
"""從官方網站的立繪（assets/ref/bukiyou-senpai/chara1..4.png，555×1200，透明背景）登錄
「不器用な先輩。」ED 四人 cast：鉄輪梓、亀川侑、堀田美緒、観海寺律。

四張都是官方已擺好姿勢的全身立繪（intact），整張直接放進 assets/ref/cast/bukiyouSenpai-0..3.png，
名牌用官方日文漢字、姓名之間不空格；頭像依 headX/headY 裁成 96×96 放進 portraits.webp。

用法：python3 tools/register-bukiyou-senpai-cast.py
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "bukiyou-senpai"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "bukiyouSenpai"
# (來源檔, 官方全名, 頭部中心 x, y)
MEMBERS = [
    ("chara1.png", "鉄輪梓", 251, 200),
    ("chara2.png", "亀川侑", 253, 150),
    ("chara3.png", "堀田美緒", 263, 200),
    ("chara4.png", "観海寺律", 255, 140),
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
            "sheet": "bukiyou-senpai/visual.png",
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

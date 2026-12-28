#!/usr/bin/env python3
"""從「放課後ストライド」單曲封面（726×720）裁出 放課後革命 三人圓角卡片立繪，
登錄 cast.json 與 portraits.webp 頭像圖集。

用法：python3 tools/register-houkago-stride-cast.py
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "houkago-stride"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "houkagoKakumei"
RADIUS = 48
# (name, crop box (l, t, r, b), head (x, y) in card coords, color)
MEMBERS = [
    ("一宮エルナ", (0, 100, 350, 720), (215, 80), "#ff9a3c"),
    ("御神楽星鎖", (255, 0, 530, 470), (135, 95), "#b9a7ff"),
    ("藤白おとね", (430, 270, 726, 720), (215, 90), "#ff6f91"),
]

def main():
    art = Image.open(REF / "cover.jpg").convert("RGBA")
    meta = []
    for i, (name, box, head, color) in enumerate(MEMBERS):
        card = art.crop(box)
        w, h = card.size
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS, fill=255)
        card.putalpha(mask)
        filename = f"{GROUP}-{i}.png"
        card.save(OUT / filename)
        meta.append({
            "name": name, "sheet": "houkago-stride/cover.jpg", "file": filename,
            "intact": True, "w": w, "h": h, "headX": head[0], "headY": head[1],
            "source": [box[0], box[1]], "color": color,
        })
        print(filename, w, h, head)
    cast = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if GROUP in cast:
        print(f"cast.json 已有 {GROUP} 群，略過。"); return
    existing = [m["portrait"] for g in cast.values() if isinstance(g, list) for m in g if "portrait" in m]
    base = max(existing) + 1 if existing else 0
    atlas_path = OUT / "portraits.webp"
    atlas = Image.open(atlas_path).convert("RGBA")
    tile, cols, rows = 96, atlas.width // 96, atlas.height // 96
    need = (base + len(meta) + cols - 1) // cols
    if need > rows:
        grown = Image.new("RGBA", (atlas.width, need * tile), (0, 0, 0, 0)); grown.paste(atlas, (0, 0)); atlas = grown
    for i, m in enumerate(meta):
        img = Image.open(OUT / m["file"]).convert("RGBA")
        size = min(img.width, int(round(img.height * 0.8)))
        left = max(0, min(img.width - size, int(round(m["headX"] - size * 0.5))))
        top = max(0, min(img.height - size, int(round(m["headY"] - size * 0.42))))
        face = img.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        atlas.alpha_composite(face, ((base + i) % cols * tile, (base + i) // cols * tile))
        m["portrait"] = base + i
    atlas.save(atlas_path, "WEBP", quality=88)
    members = [{k: m[k] for k in ("name", "sheet", "file", "intact", "w", "h", "headX", "headY", "source", "portrait")} for m in meta]
    cast[GROUP] = members
    MANIFEST.write_text(json.dumps(cast, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"→ cast.json：登錄 {GROUP} {len(members)} 人，頭像 {base}–{base + len(members) - 1}")

if __name__ == "__main__":
    main()

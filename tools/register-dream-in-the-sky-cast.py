#!/usr/bin/env python3
"""Dream in the sky（中山愛梨沙／こみっくパーティーPortable OP）：從官方專輯封面裁出角色的圓角卡片立繪，
登錄 cast.json 與 portraits.webp 頭像圖集。

素材：assets/ref/dream-in-the-sky/cover.jpg（1600×1600，AQUAPLUS VOCAL COLLECTION VOL.5 封面）。
封面左下的金髮紅蝴蝶結水手服少女是『こみっくパーティー』的主人公・高瀬瑞希（PSP 版 OP 的主角），
故只登錄這一位：crop (0, 587, 430, 1600) 避開右側他作角色，原尺寸不放大。
角色名牌依官方寫法使用「高瀬瑞希」。

用法：python3 tools/register-dream-in-the-sky-cast.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "dream-in-the-sky"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "dreamInTheSky"
MEMBERS = [
    {
        "name": "高瀬瑞希",
        "sheet": "dream-in-the-sky/cover.jpg",
        "source": "cover.jpg",
        "crop": (0, 587, 430, 1600),
        "scale": 1,
        "head": (299, 266),
    },
]
RADIUS = 40


def make_card(member):
    art = Image.open(REF / member["source"]).convert("RGB")
    card = art.crop(member["crop"])
    w, h = card.size
    scale = member["scale"]
    if scale != 1:
        card = card.resize((w * scale, h * scale), Image.LANCZOS)
        card = card.filter(ImageFilter.UnsharpMask(radius=1.4, percent=55, threshold=2))
    card = card.convert("RGBA")
    w, h = card.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS * scale, fill=255)
    card.putalpha(mask)
    return card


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
    for i, member in enumerate(MEMBERS):
        card = make_card(member)
        filename = f"{GROUP}-{i}.png"
        card.save(OUT / filename)
        w, h = card.size
        head = (member["head"][0] * member["scale"], member["head"][1] * member["scale"])
        size = min(card.width, int(round(card.height * 0.8)))
        left = max(0, min(card.width - size, int(round(head[0] - size * 0.5))))
        top = max(0, min(card.height - size, int(round(head[1] - size * 0.42))))
        face = card.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        portrait = base + i
        atlas.alpha_composite(face, (portrait % cols * tile, portrait // cols * tile))
        entries.append({
            "name": member["name"],
            "sheet": member["sheet"],
            "file": filename,
            "intact": True,
            "w": w,
            "h": h,
            "headX": head[0],
            "headY": head[1],
            "source": [member["crop"][0], member["crop"][1]],
            "portrait": portrait,
        })
        print(f"{filename}  {w}x{h}  head={head}  portrait={portrait}")

    atlas.save(atlas_path, "WEBP", quality=88)
    cast[GROUP] = entries
    MANIFEST.write_text(json.dumps(cast, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"→ cast.json：登錄 {GROUP} {len(entries)} 人，頭像 {base}–{base + len(entries) - 1}")


if __name__ == "__main__":
    main()

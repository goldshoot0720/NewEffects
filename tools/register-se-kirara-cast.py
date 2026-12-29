#!/usr/bin/env python3
"""セ・キララ：從官方封面裁出五位女主角的圓角卡片立繪，登錄 cast.json 與 portraits.webp 頭像圖集。

素材：官方封面（assets/ref/se-kirara/cover.jpg，567×567）。
深雪真奈 (0, 28, 205, 325)、河村優 (182, 72, 400, 340)、神楽亜矢 (348, 0, 567, 312)、
秋山望美 (0, 292, 198, 555)、志津野泉 (374, 300, 567, 560)，皆以 Lanczos 放大 2 倍。
角色名牌依官方寫法使用「深雪真奈」「河村優」「神楽亜矢」「秋山望美」「志津野泉」。

用法：python3 tools/register-se-kirara-cast.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "se-kirara"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "seKirara"
MEMBERS = [
    {
        "name": "深雪真奈",
        "sheet": "se-kirara/cover.jpg",
        "source": "cover.jpg",
        "crop": (0, 28, 205, 325),
        "scale": 2,
        "head": (170, 294),
    },
    {
        "name": "河村優",
        "sheet": "se-kirara/cover.jpg",
        "source": "cover.jpg",
        "crop": (182, 72, 400, 340),
        "scale": 2,
        "head": (206, 236),
    },
    {
        "name": "神楽亜矢",
        "sheet": "se-kirara/cover.jpg",
        "source": "cover.jpg",
        "crop": (348, 0, 567, 312),
        "scale": 2,
        "head": (214, 300),
    },
    {
        "name": "秋山望美",
        "sheet": "se-kirara/cover.jpg",
        "source": "cover.jpg",
        "crop": (0, 292, 198, 555),
        "scale": 2,
        "head": (160, 336),
    },
    {
        "name": "志津野泉",
        "sheet": "se-kirara/cover.jpg",
        "source": "cover.jpg",
        "crop": (374, 300, 567, 560),
        "scale": 2,
        "head": (132, 300),
    },
]
RADIUS = 40


def make_card(member):
    art = Image.open(REF / member["source"]).convert("RGB")
    card = art.crop(member["crop"])
    w, h = card.size
    scale = member["scale"]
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
        head = (member["head"][0], member["head"][1])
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

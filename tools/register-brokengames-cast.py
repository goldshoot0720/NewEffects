#!/usr/bin/env python3
"""BROKEN GAMES／FZMZ（TVアニメ「シャングリラ・フロンティア」第1季第1クール OP）：登錄官方角色立繪到 cast.json 與 portraits.webp。

素材：官方網站角色頁的立繪 PNG（透明背景，2088×1236 等），放在 assets/ref/shanfro/。
頭部位置：以不透明區域最上列的質心為頭部中心（官方立繪頭頂都在頂端）。
以 Lanczos 縮放到高約 1100。用法：python3 tools/register-brokengames-cast.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"
SRC = ROOT / "assets" / "ref" / "shanfro"

GROUP = "shanfro"
MEMBERS = [
    ("sunraku", "サンラク", "#f2c14e"),
    ("emul", "エムル", "#5aa8e0"),
    ("psyger0", "サイガ-0", "#e05a8a"),
    ("arthur", "アーサー・ペンシルゴン", "#9a6ad9"),
    ("oikatzo", "オイカッツォ", "#4caf50"),
    ("vysache", "ヴァイスアッシュ", "#c9a34c"),
    ("psyger100", "サイガ-100", "#e0508a"),
    ("animalia", "Animalia", "#45b8ad"),
    ("professor", "キョージュ", "#cc8833"),
    ("bilac", "ビィラック", "#7f8fa6"),
    ("lycagon", "夜襲のリュカオーン", "#8b3a62"),
    ("wethermon", "墓守のウェザエモン", "#6c7a95"),
]
RADIUS = 40


def head_center(op):
    top = np.where(op.any(axis=1))[0][0]
    band = op[top:top + 24]
    xs = np.where(band.any(axis=0))[0]
    cx = int(xs.mean())
    return cx, int(top)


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
    for i, (key, name, _color) in enumerate(MEMBERS):
        art = Image.open(SRC / f"{key}.png").convert("RGBA")
        op = np.array(art)[:, :, 3] > 32
        ys, xs = np.where(op)
        bbox = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
        cx, top = head_center(op)
        card = art.crop(bbox)
        scale = 1100 / card.height
        card = card.resize((max(1, round(card.width * scale)), 1100), Image.LANCZOS)
        card = card.filter(ImageFilter.UnsharpMask(radius=1.4, percent=55, threshold=2))
        w, h = card.size
        mask = Image.new("L", (w, h), 0)
        from PIL import ImageDraw
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS * scale, fill=255)
        card.putalpha(mask)
        filename = f"{GROUP}-{i}.png"
        card.save(OUT / filename)
        head = (round((cx - bbox[0]) * scale), round((top - bbox[1]) * scale + h * 0.07))
        size = min(card.width, int(round(card.height * 0.8)))
        left = max(0, min(card.width - size, int(round(head[0] - size * 0.5))))
        topf = max(0, min(card.height - size, int(round(head[1] - size * 0.42))))
        face = card.crop((left, topf, left + size, topf + size)).resize((tile, tile), Image.LANCZOS)
        portrait = base + i
        atlas.alpha_composite(face, (portrait % cols * tile, portrait // cols * tile))
        entries.append({
            "name": name,
            "sheet": f"shanfro/{key}.png",
            "file": filename,
            "intact": True,
            "w": w,
            "h": h,
            "headX": head[0],
            "headY": head[1],
            "source": [bbox[0], bbox[1]],
            "portrait": portrait,
        })
        print(f"{filename}  {w}x{h}  head={head}  portrait={portrait}")

    atlas.save(atlas_path, "WEBP", quality=88)
    cast[GROUP] = entries
    MANIFEST.write_text(json.dumps(cast, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"→ cast.json：登錄 {GROUP} {len(entries)} 人，頭像 {base}–{base + len(entries) - 1}")


if __name__ == "__main__":
    main()

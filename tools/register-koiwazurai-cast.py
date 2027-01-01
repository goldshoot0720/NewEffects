#!/usr/bin/env python3
"""恋わずらい（PCゲーム『こみっくパーティー』ED）：把官方白底立繪灌成透明圓角卡片，登錄 cast.json 與 portraits.webp。

名牌用官方日文寫法（AQUAPLUS『こみっくパーティー』角色介紹）：高瀬瑞希、御影すばる、大庭詠美、芳賀玲子、
長谷部彩、塚本千紗、猪名川由宇、牧村南。只從四角灌掉白底，保留白衣服。以 Lanczos 放大 3 倍。
用法：python3 tools/register-koiwazurai-cast.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "koiwazurai" / "official"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "koiwazurai"
MEMBERS = [
    {"name": "高瀬瑞希", "source": "mizuki.jpg"},
    {"name": "御影すばる", "source": "subaru.jpg"},
    {"name": "大庭詠美", "source": "eimi.jpg"},
    {"name": "芳賀玲子", "source": "reiko.jpg"},
    {"name": "長谷部彩", "source": "aya.jpg"},
    {"name": "塚本千紗", "source": "chisa.jpg"},
    {"name": "猪名川由宇", "source": "yuu.jpg"},
    {"name": "牧村南", "source": "minami.jpg"},
]
SCALE = 3
RADIUS = 28
TOL = 28


def flood_key(im):
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    stack = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    while stack:
        x, y = stack.pop()
        i = y * w + x
        if seen[i]:
            continue
        r, g, b, a = px[x, y]
        if a < 16 or r < 255 - TOL or g < 255 - TOL or b < 255 - TOL:
            continue
        seen[i] = 1
        px[x, y] = (r, g, b, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                stack.append((nx, ny))
    return im


def make_card(member):
    card = flood_key(Image.open(REF / member["source"]))
    alpha = card.getchannel("A").point(lambda p: 255 if p > 16 else 0)
    bbox = alpha.getbbox()
    card = card.crop(bbox)
    w, h = card.size
    card = card.resize((w * SCALE, h * SCALE), Image.LANCZOS)
    card = card.filter(ImageFilter.UnsharpMask(radius=1.3, percent=50, threshold=2))
    w, h = card.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=RADIUS * SCALE, fill=255)
    # 圓角只裁掉原本就透明的角落，不切到人物
    card.putalpha(Image.frombytes("L", (w, h), bytes(min(a, m) for a, m in zip(card.getchannel("A").tobytes(), mask.tobytes()))))
    # 頭在人物上緣
    head = (w // 2, int(round(h * 0.16)))
    return card, head, bbox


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
        card, head, bbox = make_card(member)
        filename = f"{GROUP}-{i}.png"
        card.save(OUT / filename)
        w, h = card.size
        size = min(card.width, int(round(card.height * 0.72)))
        left = max(0, min(card.width - size, int(round(head[0] - size * 0.5))))
        top = max(0, min(card.height - size, int(round(head[1] - size * 0.28))))
        face = card.crop((left, top, left + size, top + size)).resize((tile, tile), Image.LANCZOS)
        portrait = base + i
        atlas.alpha_composite(face, (portrait % cols * tile, portrait // cols * tile))
        entries.append({
            "name": member["name"],
            "sheet": f"koiwazurai/official/{member['source']}",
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

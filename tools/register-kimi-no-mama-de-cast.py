#!/usr/bin/env python3
"""君のままで（TVアニメ「こみっくパーティー」OP）：從使用者提供的截圖裁出角色的圓角卡片立繪，登錄 cast.json 與 portraits.webp 頭像圖集。

素材：assets/ref/kimi-no-mama-de/mv1.jpg（720×720，卡拉 OK 影片的全體群像：去掉左右黑邊）與 mv3.jpg（520×720，標題橫幅左側的漫畫分格）。
名牌用官方日文寫法（AQUAPLUS こみっくパーティー公式サイト的角色介紹）：高瀬瑞希（紅髮側馬尾，群像前景）、御影すばる（棕長髮荷葉邊，群像右側），
兩張都在字幕列上方裁斷（542／540）；漫畫分格：大庭詠美（綠髮持筆）、芳賀玲子（紫髮噤聲）、長谷部彩（黑長髮趴在枕上）、塚本千紗（金髮紅緞帶抱紙箱）、
猪名川由宇（栗髮圓眼鏡抱筆記本）、牧村南（左上，眼鏡）。群像裡的九品仏大志、奧 Bob 髮少女與分格裡看書的眼鏡少女因解析度不足或身分未能確認，不登錄。
以 Lanczos 放大 2 倍。用法：python3 tools/register-kimi-no-mama-de-cast.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "kimi-no-mama-de"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "kimiNoMamaDe"
MEMBERS = [
    {"name": "高瀬瑞希", "sheet": "kimi-no-mama-de/mv1.jpg", "source": "mv1.jpg",
     "crop": (222, 250, 555, 542), "scale": 2, "head": (380, 380)},
    {"name": "御影すばる", "sheet": "kimi-no-mama-de/mv1.jpg", "source": "mv1.jpg",
     "crop": (545, 172, 720, 540), "scale": 2, "head": (598, 235)},
    {"name": "大庭詠美", "sheet": "kimi-no-mama-de/mv3.jpg", "source": "mv3.jpg",
     "crop": (292, 36, 489, 384), "scale": 2, "head": (398, 120)},
    {"name": "芳賀玲子", "sheet": "kimi-no-mama-de/mv3.jpg", "source": "mv3.jpg",
     "crop": (162, 416, 320, 690), "scale": 2, "head": (215, 470)},
    {"name": "長谷部彩", "sheet": "kimi-no-mama-de/mv3.jpg", "source": "mv3.jpg",
     "crop": (0, 268, 320, 412), "scale": 2, "head": (70, 318)},
    {"name": "塚本千紗", "sheet": "kimi-no-mama-de/mv3.jpg", "source": "mv3.jpg",
     "crop": (186, 36, 282, 266), "scale": 2, "head": (240, 118)},
    {"name": "猪名川由宇", "sheet": "kimi-no-mama-de/mv3.jpg", "source": "mv3.jpg",
     "crop": (332, 440, 508, 720), "scale": 2, "head": (425, 468)},
    {"name": "牧村南", "sheet": "kimi-no-mama-de/mv3.jpg", "source": "mv3.jpg",
     "crop": (0, 0, 174, 266), "scale": 2, "head": (90, 80)},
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
        head = (member["head"][0] * member["scale"] - (member["crop"][0] * member["scale"]),
                member["head"][1] * member["scale"] - (member["crop"][1] * member["scale"]))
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

#!/usr/bin/env python3
"""恥ずかしいか青春は／ゆう。cover：封面女孩（花冠、粉色連帽外套、雙麻花辮）登錄為 mil-12。

來源：assets/ref/yu/yu-source.jpg（依 YouTube 封面「恥ずかしいか青春は / ゆう。- cover【誕生日記念】」的
人物以 AI 生成全身立繪，白底 1664×2496）。流程：
1. rembg 去背，裁到 alpha 邊界（留 6px），等比縮到高 1150（590×1150）。
2. 存成 assets/ref/cast/mil-12.png，登錄 cast.json 的 mil 群（第 13 位，portrait 接在最後）。
3. 以臉部為中心裁 420×420 正方形縮成 96×96，貼進 portraits.webp 圖集。
4. pv.js 的 ARTS.yu 與曲目 118 的 cast／lead／art 由本腳本之外的提交維護。

用法：python3 tools/register-yuu-cast.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "assets" / "ref" / "yu"
OUT = ROOT / "assets" / "ref" / "cast"
MANIFEST = OUT / "cast.json"

GROUP = "mil"
FILE = "mil-12.png"
NAME = "ゆう。"
TARGET_H = 1150
HEAD = (205, 135)  # 臉部中心（去背裁切後的座標）
PAD = 6
TILE = 96
PORTRAIT_SIZE = 420


def cutout():
    from rembg import remove

    art = Image.open(REF / "yu-source.jpg").convert("RGB")
    cut = remove(art)
    alpha = np.array(cut)[:, :, 3]
    ys, xs = np.where(alpha > 8)
    left = max(0, xs.min() - PAD)
    top = max(0, ys.min() - PAD)
    right = min(cut.width - 1, xs.max() + PAD)
    bottom = min(cut.height - 1, ys.max() + PAD)
    crop = cut.crop((left, top, right + 1, bottom + 1))
    width = round(crop.width * TARGET_H / crop.height)
    return crop.resize((width, TARGET_H), Image.LANCZOS)


def main():
    cast = json.loads(MANIFEST.read_text(encoding="utf-8"))
    members = cast[GROUP]
    if any(m.get("file") == FILE for m in members):
        print(f"cast.json 已有 {GROUP}/{FILE}，略過。")
        return

    sprite = cutout()
    sprite.save(OUT / FILE)
    width, height = sprite.size

    existing = [m["portrait"] for g in cast.values() if isinstance(g, list) for m in g if "portrait" in m]
    portrait = max(existing) + 1

    atlas_path = OUT / "portraits.webp"
    atlas = Image.open(atlas_path).convert("RGBA")
    cols = atlas.width // TILE
    rows = atlas.height // TILE
    need = portrait // cols + 1
    if need > rows:
        grown = Image.new("RGBA", (atlas.width, need * TILE), (0, 0, 0, 0))
        grown.paste(atlas, (0, 0))
        atlas = grown
    size = PORTRAIT_SIZE
    left = max(0, min(width - size, HEAD[0] - size // 2))
    top = max(0, min(height - size, HEAD[1] - size // 2 - 20))
    face = sprite.crop((left, top, left + size, top + size)).resize((TILE, TILE), Image.LANCZOS)
    atlas.alpha_composite(face, (portrait % cols * TILE, portrait // cols * TILE))
    atlas.save(atlas_path, "WEBP", quality=88)

    members.append({
        "file": FILE,
        "sheet": "live/mil-12.png",
        "name": NAME,
        "intact": True,
        "w": width,
        "h": height,
        "headX": HEAD[0],
        "headY": HEAD[1],
        "source": [0, 0],
        "portrait": portrait,
    })
    MANIFEST.write_text(json.dumps(cast, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{FILE}  {width}x{height}  head={HEAD}  portrait={portrait}")


if __name__ == "__main__":
    main()

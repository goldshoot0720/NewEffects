#!/usr/bin/env python3
"""Shuffle／奥井雅美 covered by 羽竜メイ：由 assets/ref/timings/shuffle.json 重寫雙語 SRT。

逐字時間已核對進 timings JSON。本工具只把同一份時間再寫成 UTF-8 BOM 的 SRT，避免兩份字幕分開改。
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILL = ROOT / "assets" / "ref" / "timings" / "shuffle.json"
SRT = ROOT / "subtitles" / "shuffle.srt"


def srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def main():
    data = json.loads(FILL.read_text(encoding="utf-8"))
    blocks = []
    for line in data["lines"]:
        blocks.append(
            f"{line['i'] + 1}\n{srt_time(line['start'])} --> {srt_time(line['end'])}\n{line['jp']}\n{line['zh']}"
        )
    SRT.write_text("\n\n".join(blocks) + "\n", encoding="utf-8-sig")
    print(f"{SRT}: {len(blocks)} cues")


if __name__ == "__main__":
    main()

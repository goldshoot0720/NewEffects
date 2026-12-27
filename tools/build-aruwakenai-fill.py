#!/usr/bin/env python3
"""あるわけないのその奥に（まねきケチャ／TVアニメ「ゲゲゲの鬼太郎」第6期 ED）：
產生雙語 SRT（日英原文＋繁體中文，UTF-8 BOM）與逐字時間 JSON。

直接引用工作區 work/aruwakenai_lines.py（與獨立 MV 同源），確保句界一致。
空白、標點與符號不佔時間項，漢字(かな) 的 ruby 假名不佔時間，與 pv.js SKIP_FILL 對齊。
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, "/Users/feng33/Documents/NewEffects/work")
from aruwakenai_lines import LINES, DURATION

SRT = ROOT / "subtitles" / "aruwakenai-no-sono-oku-ni.srt"
FILL = ROOT / "assets" / "ref" / "timings" / "aruwakenai-no-sono-oku-ni.json"

RUBY = re.compile(r"([\u4e00-\u9fff々〆ヶ]+)[(（][ぁ-ゟ゠-ヿー]+[)）]")


def skipped(ch: str) -> bool:
    if ch.isspace():
        return True
    return unicodedata.category(ch)[0] in ("P", "S")


def fill_chars(text: str):
    text = RUBY.sub(r"\1", text)
    return [ch for ch in text if not skipped(ch)]


def srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build():
    cues = []
    for i, (start, segs, _zh_cn, zh_tw, _who) in enumerate(LINES):
        next_start = LINES[i + 1][0] if i + 1 < len(LINES) else DURATION
        end = min(next_start, segs[-1][1] + 0.35, DURATION)
        jp = "".join(seg[2] for seg in segs).strip()
        cues.append({"i": i, "jp": jp, "zh": zh_tw, "start": round(start, 2), "end": round(end, 2), "segs": segs})

    blocks = []
    for n, c in enumerate(cues, 1):
        body = [c["jp"]] + ([c["zh"]] if c["zh"] else [])
        blocks.append(f"{n}\n{srt_time(c['start'])} --> {srt_time(c['end'])}\n" + "\n".join(body))
    SRT.write_text("\n\n".join(blocks) + "\n", encoding="utf-8-sig")

    lines = []
    for c in cues:
        times = []
        for s0, s1, text in c["segs"]:
            chars = fill_chars(text)
            n = len(chars)
            for k in range(n):
                a = s0 + (s1 - s0) * k / n
                b = s0 + (s1 - s0) * (k + 1) / n
                times.append([round(a, 3), round(b, 3)])
        for a, b in times:
            assert c["start"] - 1e-6 <= a < b <= c["end"] + 1e-6, (c["i"], a, b, c["start"], c["end"])
        lines.append({"i": c["i"], "jp": c["jp"], "start": c["start"], "end": c["end"], "t": times})

    FILL.parent.mkdir(parents=True, exist_ok=True)
    FILL.write_text(
        json.dumps(
            {
                "song": "あるわけないのその奥に",
                "note": "句界依 NetEase 同步歌詞 ID 1408941992 加上各段 demucs 人聲分離軌能量包絡實測偏移，並以 faster-whisper large-v3-turbo 交叉核對；段內逐字均分，ruby 假名、空白與標點不佔時間。",
                "lines": lines,
            },
            ensure_ascii=False,
            indent=1,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"{SRT.relative_to(ROOT)}: {len(cues)} cues")
    print(f"{FILL.relative_to(ROOT)}: {sum(len(l['t']) for l in lines)} timed chars")
    return cues


if __name__ == "__main__":
    build()

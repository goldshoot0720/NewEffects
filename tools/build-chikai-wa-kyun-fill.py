#!/usr/bin/env python3
"""誓いはキュンと。（HoneyWorks feat. 鈴木愛理）：產生雙語 SRT（日文＋繁體中文，UTF-8 BOM）與逐字時間 JSON。

歌詞依使用者提供內容與歌詞站核對（補上最終副歌「逃がさない ずっと」）；
句界與分段依本音源 demucs 人聲分離軌 25ms 能量包絡＋faster-whisper
large-v3-turbo 詞級時間校正；段內逐字均分，空白、標點與符號不佔時間項，
與 pv.js 的 SKIP_FILL / attachFill 規則一致；英文逐字母，注音假名不佔時間。
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, "/Users/feng33/Documents/NewEffects/work")
from chikai_lines import LINES, DURATION

SRT = ROOT / "subtitles" / "chikai-wa-kyun.srt"
FILL = ROOT / "assets" / "ref" / "timings" / "chikai-wa-kyun.json"
RUBY = re.compile(r"([\u4e00-\u9fff々〆ヶ]+)[(（]([ぁ-ゟ゠-ヿ]+)[)）]")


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
                "song": "誓いはキュンと。",
                "note": "歌詞依使用者提供內容與歌詞站核對；句界與分段依 demucs 人聲軌 25ms 能量包絡與 faster-whisper large-v3-turbo 詞級時間校正；段內逐字均分，英文逐字母，空白、標點與符號不佔時間，淑女(レディ)／紳士(あなた)／主人公(ヒーロー) 的注音不佔時間。",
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


if __name__ == "__main__":
    build()

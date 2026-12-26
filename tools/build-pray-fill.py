#!/usr/bin/env python3
"""Pray（LAZY／新世紀GPXサイバーフォーミュラ SIN OP）：產生雙語 SRT 與逐字時間 JSON。

句界與分段依本音源 demucs 人聲分離軌 50ms 能量包絡，並以 faster-whisper
large-v3-turbo 詞級時間交叉校正；段內逐字均分。逐字時間只記錄會唱的字：
空白、標點與符號不佔時間項，與 pv.js 的 SKIP_FILL / attachFill 規則一致；
英文逐字母。時間軸資料同步用於獨立 MV（NewEffects work/pray_lines.py）。
"""
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRT = ROOT / "subtitles" / "pray.srt"
FILL = ROOT / "assets" / "ref" / "timings" / "pray.json"

# (開始秒, [(段起, 段迄, 日文), ...], 繁體中文翻譯)
LINES = [
    (30.08, [(30.08, 32.08, 'Lose… '), (32.08, 35.65, '闇の中で '), (35.65, 40.0, '孤独押し寄せる時')], '迷失…在黑暗中 孤獨席捲而來之時'),
    (41.25, [(41.25, 43.06, 'So loose… '), (43.06, 48.55, '不器用な自分を '), (48.55, 51.6, '責めてしまう')], 'So loose…忍不住責備笨拙的自己'),
    (52.05, [(52.05, 52.65, 'でも '), (52.65, 54.55, '何処か '), (54.7, 59.9, '遠い異国では')], '但在某個遙遠的異國'),
    (63.78, [(63.78, 66.8, '太陽が今 '), (66.8, 73.85, '降りそそいでいる')], '太陽正灑落著光芒'),
    (74.3, [(74.3, 77.55, '誰の上にも '), (77.55, 80.55, '命あるものは')], '無論在誰身上 凡是擁有生命之物'),
    (80.85, [(80.85, 83.5, 'やがてその姿を '), (83.5, 86.1, '消してしまうけど')], '終將有一天會消失身影'),
    (88.98, [(88.98, 92.25, '君を守りたい')], '我想要守護你'),
    (92.45, [(92.45, 94.1, '情熱は '), (94.1, 97.0, '絶えまなく '), (98.75, 100.45, '溢れてる '), (100.75, 103.1, 'Pray')], '熱情源源不絕地滿溢而出 Pray'),
    (106.05, [(106.05, 107.8, 'Days… '), (107.8, 110.2, '水を求め '), (110.2, 115.65, '進む野生の群れ')], 'Days…為了尋找水源而前進的野生獸群'),
    (117.35, [(117.35, 119.25, 'So daze… '), (119.25, 122.95, '生きるために '), (122.95, 127.45, '貪欲な戦い挑む')], 'So daze…為了生存 挑起貪婪的戰鬥'),
    (127.95, [(127.95, 131.0, '至福は '), (133.85, 137.0, 'それぞれに '), (137.0, 141.8, '違うものさ')], '至福對每個人而言都各不相同'),
    (145.25, [(145.25, 148.0, 'この両手で '), (148.0, 152.8, '掴むしかない')], '只能用自己的雙手去抓住'),
    (153.25, [(153.25, 156.0, '人の愛情は '), (156.0, 158.3, '少しずつ '), (158.3, 159.55, 'その色を')], '人的愛情會一點一滴地'),
    (159.9, [(159.9, 162.65, '変えて行くけれど')], '逐漸改變它的色彩'),
    (164.68, [(164.68, 168.1, '慈しみ合える '), (168.5, 171.2, '強い絆あると '), (171.35, 173.35, '信じたい '), (175.8, 179.5, 'Pray')], '我願意相信 存在著能彼此疼惜的堅強羈絆 Pray'),
    (199.55, [(199.55, 202.9, '命あるものは '), (202.9, 206.3, 'やがてその姿を '), (206.3, 208.8, '消してしまうけど')], '凡是擁有生命之物 終將有一天會消失身影'),
    (211.78, [(211.78, 214.55, '君を守りたい '), (214.55, 216.15, '情熱は '), (216.15, 218.1, '絶えまない '), (218.2, 222.25, 'Pray')], '想要守護你的熱情永不熄滅 Pray'),
    (222.35, [(222.35, 226.1, '人の愛情は '), (226.1, 228.1, '少しずつ '), (228.1, 229.7, 'その色を '), (229.7, 232.6, '変えて行くけれど')], '人的愛情會一點一滴地逐漸改變色彩'),
    (235.15, [(235.15, 238.45, '慈しみ合える '), (238.8, 240.3, '強い絆で '), (240.35, 241.9, '結ばれる '), (241.95, 243.2, 'Pray')], '以能彼此疼惜的堅強羈絆緊緊相繫 Pray'),
    (257.95, [(257.95, 260.3, 'Wow wow wow wow '), (260.3, 263.55, 'Forever…')], 'Wow wow wow wow Forever…'),
    (269.35, [(269.35, 270.55, 'どんな時も '), (270.55, 272.3, '見つめてるよ')], '無論何時我都注視著你'),
    (272.35, [(272.35, 274.0, '蒼く碧く '), (274.0, 277.3, '輝く惑星のように '), (277.7, 280.0, '君だけを…')], '就像蒼翠碧藍閃耀的行星一般 只注視著你…'),
]

DURATION = 293.15
RUBY = re.compile(r"([\u4e00-\u9fff々〆ヶ]+)[(（]([ぁ-ゟ゠-ヿ]+)[)）]")


def skipped(ch: str) -> bool:
    """pv.js 的 SKIP_FILL：空白、標點、符號不佔逐字時間。"""
    if ch.isspace():
        return True
    return unicodedata.category(ch)[0] in ("P", "S")


def fill_chars(text: str):
    """pv.js tokenize + attachFill：漢字(かな) 的括號假名是 ruby 不佔時間，英文逐字母。"""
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
    for i, (start, segs, zh) in enumerate(LINES):
        next_start = LINES[i + 1][0] if i + 1 < len(LINES) else DURATION
        end = min(next_start, segs[-1][1] + 0.35, DURATION)
        jp = "".join(seg[2] for seg in segs).strip()
        cues.append({"i": i, "jp": jp, "zh": zh, "start": round(start, 2), "end": round(end, 2), "segs": segs})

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
                "song": "Pray",
                "note": "句界與分段依本音源 demucs 人聲分離軌 50ms 能量包絡＋faster-whisper large-v3-turbo 詞級時間交叉校正；段內逐字均分，英文逐字母，空白與標點不佔時間。",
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

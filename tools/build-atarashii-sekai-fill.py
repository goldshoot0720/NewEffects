#!/usr/bin/env python3
"""D.C.4 ～新しい世界～（Rin'ca）：產生雙語 SRT 與逐字時間 JSON。

此曲未發行單曲、沒有官方歌詞或 LRC，句界與歌詞由本音檔轉錄取得：
AssemblyAI（日文）與 faster-whisper large-v3（全曲＋逐句視窗、部分降速）交叉比對，
再用 whisper-cli DTW 與音訊能量確認句首、間奏與尾奏位置；段內逐字均分。
逐字時間只記錄會唱的字：空白、標點與符號不佔時間項，與 pv.js 的
SKIP_FILL / attachFill 規則一致；英文逐字母計算。
"""
import json
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRT = ROOT / "subtitles" / "atarashii-sekai.srt"
FILL = ROOT / "assets" / "ref" / "timings" / "atarashii-sekai.json"

# (開始秒, [(段起, 段迄, 日文), ...], 繁體中文翻譯)
LINES = [
    (0.80, [(0.80, 3.10, "Dream for you "), (3.30, 5.56, "生まれゆくもの")], "Dream for you 即將誕生的事物"),
    (5.56, [(5.56, 8.60, "A love for you "), (8.78, 11.30, "祈り捧げる")], "A love for you 獻上祈禱"),
    (23.62, [(23.62, 25.00, "ほらね "), (25.08, 27.10, "春が来る "), (27.18, 30.42, "蕾はほころび出す")], "你看 春天來了 花蕾正要綻放"),
    (30.42, [(30.42, 33.60, "Say hello "), (34.06, 36.20, "新しい風に"), (36.32, 37.52, "キラリ")], "Say hello 在新風中閃閃發亮"),
    (37.52, [(38.81, 41.60, "水面に映す "), (41.64, 44.66, "花の夢は")], "倒映在水面上的 花的夢想"),
    (44.66, [(44.66, 48.08, "澄み渡る "), (48.08, 51.60, "希望の瞬き")], "澄澈透亮 希望的閃光"),
    (52.12, [(52.12, 53.40, "Ah "), (53.46, 56.26, "Dream for you "), (56.26, 58.28, "笑顔の数だけ")], "Dream for you 有多少笑容"),
    (58.28, [(58.28, 60.06, "Dream for you "), (60.06, 61.92, "自由になれるよ")], "Dream for you 就能變得自由"),
    (61.92, [(61.92, 63.60, "Love for you "), (63.60, 65.20, "君がくれたのは")], "Love for you 你所給我的"),
    (65.20, [(65.20, 67.10, "Love for you "), (67.16, 68.50, "繋がる奇跡")], "Love for you 是相繫的奇蹟"),
    (68.50, [(68.50, 70.60, "Dream for you "), (70.68, 72.34, "涙の数だけ")], "Dream for you 有多少淚水"),
    (72.34, [(72.34, 74.20, "Dream for you "), (74.22, 76.12, "優しくなれるよ")], "Dream for you 就能變得溫柔"),
    (76.12, [(76.12, 77.70, "Dream come true "), (77.72, 79.30, "君がくれたのは")], "Dream come true 你所給我的"),
    (79.30, [(79.30, 81.20, "Love for you "), (81.20, 82.52, "明日への道")], "Love for you 是通往明天的路"),
    (89.18, [(89.18, 92.30, "手と手繋いだら "), (92.34, 95.82, "温もり溢れてくる")], "只要手牽著手 溫暖就會滿溢出來"),
    (97.44, [(97.44, 99.16, "愛し "), (99.16, 102.70, "愛された愛の絆")], "愛人 也被愛著的 愛的羈絆"),
    (102.74, [(102.74, 106.98, "うららかに舞う "), (107.10, 110.00, "花を見上げて")], "和煦地飛舞 仰望花兒"),
    (111.36, [(111.36, 114.28, "胸の真ん中が"), (114.28, 116.72, "キュンとする")], "胸口正中央 揪了一下"),
    (118.98, [(118.98, 121.50, "Ah Dream for you "), (121.52, 123.24, "いつか訪れる")], "Dream for you 總有一天會來臨的"),
    (123.66, [(123.66, 125.30, "Dream for you "), (125.30, 127.12, "旅立ちの日にも")], "Dream for you 啟程之日"),
    (127.12, [(127.12, 128.85, "Love for you "), (128.86, 130.72, "永遠の二人で")], "Love for you 願我倆永遠"),
    (130.72, [(130.72, 132.38, "Love for you "), (132.38, 133.68, "いられますように")], "Love for you 都能這樣在一起"),
    (133.68, [(133.68, 135.90, "Dream for you "), (135.94, 137.66, "嬉しい時には")], "Dream for you 在開心的時候"),
    (137.66, [(137.66, 139.40, "Dream for you "), (139.46, 141.02, "笑い合えるから")], "Dream for you 我們能相視而笑"),
    (141.02, [(141.02, 142.98, "Dream come true "), (143.00, 144.76, "辛い悲しみも")], "Dream come true 痛苦與悲傷"),
    (144.76, [(144.76, 146.30, "Love for you "), (146.30, 148.40, "分かち合いたい")], "Love for you 也想與你分擔"),
    (154.68, [(154.68, 158.30, "どんなに遠く "), (158.30, 161.90, "離れていてもね")], "無論相隔多麼遙遠"),
    (161.90, [(161.90, 165.25, "変わらぬ気持ちで "), (165.30, 168.94, "見守り続ける")], "我都會以不變的心意 繼續守護著你"),
    (176.20, [(176.20, 178.20, "Dream for you "), (178.26, 179.90, "笑顔の数だけ")], "Dream for you 有多少笑容"),
    (179.90, [(179.90, 181.80, "Dream for you "), (181.80, 183.66, "自由になれるよ")], "Dream for you 就能變得自由"),
    (183.66, [(183.66, 185.30, "Love for you "), (185.34, 186.90, "君がくれたのは")], "Love for you 你所給我的"),
    (186.90, [(186.90, 188.90, "Love for you "), (188.92, 190.20, "繋がる奇跡")], "Love for you 是相繫的奇蹟"),
    (190.20, [(190.20, 192.40, "Dream for you "), (192.44, 194.16, "涙の数だけ")], "Dream for you 有多少淚水"),
    (194.16, [(194.16, 195.96, "Dream for you "), (195.96, 197.80, "優しくなれるよ")], "Dream for you 就能變得溫柔"),
    (197.80, [(197.80, 199.48, "Dream come true "), (199.48, 201.04, "君がくれたのは")], "Dream come true 你所給我的"),
    (201.04, [(201.04, 202.96, "Love for you "), (202.96, 204.32, "明日への道")], "Love for you 是通往明天的路"),
]

DURATION = 218.63


def skipped(ch: str) -> bool:
    """pv.js 的 SKIP_FILL：空白、標點、符號不佔逐字時間。"""
    if ch.isspace():
        return True
    return unicodedata.category(ch)[0] in ("P", "S")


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
            chars = [ch for ch in text if not skipped(ch)]
            n = len(chars)
            for k in range(n):
                a = s0 + (s1 - s0) * k / n
                b = s0 + (s1 - s0) * (k + 1) / n
                times.append([round(a, 3), round(b, 3)])
        for a, b in times:
            assert c["start"] - 1e-6 <= a < b <= c["end"] + 1e-6, (c["i"], a, b, c["start"], c["end"])
        lines.append({"i": c["i"], "jp": c["jp"], "start": c["start"], "end": c["end"], "t": times})

    FILL.write_text(
        json.dumps(
            {
                "song": "D.C.4 ～新しい世界～",
                "note": "無官方歌詞；句界與歌詞由 AssemblyAI 與 faster-whisper large-v3（全曲＋逐句視窗）交叉比對，whisper-cli DTW 與能量確認句首／間奏；段內逐字均分，英文逐字母。",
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

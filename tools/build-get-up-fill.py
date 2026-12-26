#!/usr/bin/env python3
"""木下ゆみ「Get Up!」（新世紀GPXサイバーフォーミュラ ZERO ED1）：產生雙語 SRT 與逐字時間 JSON。

句首取自本音源的人聲分離軌（demucs htdemucs）30ms RMS 包絡實際出聲點；
句內短語界線以 faster-whisper large-v3-turbo 逐句視窗詞級時間配合包絡核對。
「挑戦(チャレンジ)」「青春(ひび)」的括號假名是 ruby，不佔逐字時間；
段內逐字均分，逐字時間只記錄會唱的字：空白、標點與符號不佔時間項，
與 pv.js 的 SKIP_FILL / attachFill 規則一致；英文逐字母計算。
"""
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRT = ROOT / "subtitles" / "get-up.srt"
FILL = ROOT / "assets" / "ref" / "timings" / "get-up.json"

# (開始秒, [(段起, 段迄, 日文), ...], 繁體中文翻譯)
LINES = [
    (32.05, [(32.05, 33.0, "目指す夢 "), (33.0, 35.0, "ある限り "), (35.08, 36.18, "人はみな"), (36.18, 37.9, "強くなる")], "只要还有追逐的梦想 人都会变得坚强", "只要還有追逐的夢想 人都會變得堅強"),
    (38.32, [(38.32, 39.3, "敗れても"), (39.3, 41.1, "立ち上がる "), (41.3, 43.65, "何度も")], "即使失败也会站起来 无论多少次", "即使失敗也會站起來 無論多少次"),
    (44.56, [(44.56, 47.3, "輝きの真ん中で "), (47.65, 50.4, "傷ついて知ってゆく")], "在光芒的正中央 受伤后才渐渐懂得", "在光芒的正中央 受傷後才漸漸懂得"),
    (50.82, [(50.82, 53.98, "大切なものがあるね")], "有值得珍惜的东西呢", "有值得珍惜的東西呢"),
    (57.2, [(57.2, 61.85, "無力な今に泣いていたって "), (63.42, 67.3, "一途に欲しい明日が")], "就算为无力的现在哭泣 一心渴望的明天", "就算為無力的現在哭泣 一心渴望的明天"),
    (68.72, [(68.72, 70.35, "I'll Get VICTORY! "), (70.45, 71.4, "VICTORY! "), (71.45, 71.87, "I "), (71.87, 72.67, "Will Be "), (72.67, 73.5, "WINNER!")], "我会赢得胜利！胜利！我会成为赢家！", "我會贏得勝利！勝利！我會成為贏家！"),
    (74.98, [(74.98, 76.52, "I'll Get VICTORY! "), (76.54, 77.66, "VICTORY! "), (77.86, 79.65, "もう一度")], "我会赢得胜利！胜利！再一次", "我會贏得勝利！勝利！再一次"),
    (81.2, [(81.2, 82.82, "I'll Get VICTORY! "), (82.9, 83.9, "VICTORY! "), (84.0, 84.42, "I "), (84.42, 85.42, "Will Be The "), (85.42, 86.35, "CHAMP!")], "我会赢得胜利！胜利！我会成为冠军！", "我會贏得勝利！勝利！我會成為冠軍！"),
    (87.44, [(87.44, 88.45, "新しい"), (88.45, 89.9, "挑戦(チャレンジ)が"), (89.9, 91.95, "始まる "), (93.87, 94.06, "Get "), (94.06, 96.05, "up!")], "新的挑战即将开始 Get up!", "新的挑戰即將開始 Get up!"),
    (106.93, [(106.93, 108.05, "転ぶ度 "), (108.15, 109.85, "起き上がり "), (110.05, 112.8, "憶えてくことがある")], "每次跌倒 重新站起 总会学到些什么", "每次跌倒 重新站起 總會學到些什麼"),
    (113.18, [(113.18, 114.15, "あきらめず"), (114.15, 116.15, "向かうのも"), (116.15, 118.45, "勇気さ")], "不放弃地迎难而上 也是一种勇气", "不放棄地迎難而上 也是一種勇氣"),
    (119.46, [(119.46, 122.3, "苦しみの先に待つ "), (122.6, 125.15, "栄光が遠いほど")], "在痛苦前方等待的荣光 越是遥远", "在痛苦前方等待的榮光 越是遙遠"),
    (125.7, [(125.7, 126.68, "燃え上がる"), (126.68, 127.4, "炎"), (127.4, 128.8, "消せない")], "熊熊燃烧的火焰就越无法熄灭", "熊熊燃燒的火焰就越無法熄滅"),
    (132.08, [(132.08, 137.25, "ゴールがどこにあるのかさえも "), (137.37, 139.17, "知らずに"), (139.17, 140.23, "走る"), (140.23, 142.6, "この青春(ひび)")], "连终点在哪里都不知道 就这样奔跑的青春", "連終點在哪裡都不知道 就這樣奔跑的青春"),
    (143.59, [(143.59, 145.3, "I'll Get VICTORY! "), (145.34, 146.28, "VICTORY! "), (146.34, 146.8, "I "), (146.8, 147.56, "Will Be "), (147.56, 148.55, "WINNER!")], "我会赢得胜利！胜利！我会成为赢家！", "我會贏得勝利！勝利！我會成為贏家！"),
    (149.86, [(149.86, 151.46, "I'll Get VICTORY! "), (151.48, 152.55, "VICTORY! "), (152.65, 154.9, "いつの日か")], "我会赢得胜利！胜利！总有一天", "我會贏得勝利！勝利！總有一天"),
    (156.04, [(156.04, 157.7, "I'll Get VICTORY! "), (157.78, 158.78, "VICTORY! "), (158.83, 159.27, "I "), (159.27, 160.37, "Will Be The "), (160.37, 161.45, "CHAMP!")], "我会赢得胜利！胜利！我会成为冠军！", "我會贏得勝利！勝利！我會成為冠軍！"),
    (162.37, [(162.37, 166.35, "挫けるために生きちゃいないさ "), (168.75, 168.96, "Get "), (168.96, 170.7, "up!")], "我们活着 不是为了被打倒 Get up!", "我們活著 不是為了被打倒 Get up!"),
    (196.61, [(196.61, 198.28, "I'll Get VICTORY! "), (198.33, 199.32, "VICTORY! "), (199.41, 199.85, "I "), (199.85, 200.59, "Will Be "), (200.59, 201.55, "WINNER!")], "我会赢得胜利！胜利！我会成为赢家！", "我會贏得勝利！勝利！我會成為贏家！"),
    (202.9, [(202.9, 204.45, "I'll Get VICTORY! "), (204.62, 205.55, "VICTORY! "), (205.85, 207.9, "もう一度")], "我会赢得胜利！胜利！再一次", "我會贏得勝利！勝利！再一次"),
    (209.08, [(209.08, 210.7, "I'll Get VICTORY! "), (210.74, 211.76, "VICTORY! "), (211.84, 212.3, "I "), (212.3, 213.36, "Will Be The "), (213.36, 214.45, "CHAMP!")], "我会赢得胜利！胜利！我会成为冠军！", "我會贏得勝利！勝利！我會成為冠軍！"),
    (215.36, [(215.36, 216.38, "新しい"), (216.38, 217.8, "挑戦(チャレンジ)が"), (217.8, 219.9, "始まる "), (221.83, 222.06, "Get "), (222.06, 224.65, "up!")], "新的挑战即将开始 Get up!", "新的挑戰即將開始 Get up!"),
]

DURATION = 252.61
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
    for i, (start, segs, zh, zht) in enumerate(LINES):
        next_start = LINES[i + 1][0] if i + 1 < len(LINES) else DURATION
        end = min(next_start, segs[-1][1] + 0.35, DURATION)
        jp = "".join(seg[2] for seg in segs).strip()
        cues.append({"i": i, "jp": jp, "zh": zht, "start": round(start, 2), "end": round(end, 2), "segs": segs})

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

    FILL.write_text(
        json.dumps(
            {
                "song": "Get Up!",
                "note": "句首取自本音源人聲分離軌（demucs htdemucs）30ms RMS 包絡實際出聲點；句內短語以 faster-whisper large-v3-turbo 逐句詞級時間配合包絡核對。段內逐字均分，空白／標點／符號不佔時間，漢字(かな) 的 ruby 假名不佔時間，英文逐字母。",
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

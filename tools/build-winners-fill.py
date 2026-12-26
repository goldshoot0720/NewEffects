#!/usr/bin/env python3
"""G・GRIP「Winners」（新世紀GPXサイバーフォーミュラ11 ED）：產生雙語 SRT 與逐字時間 JSON。

時間軸以網易雲同步歌詞為句界提示，再用 demucs htdemucs 人聲分離軌 50ms 能量包絡 +
faster-whisper large-v3-turbo 逐詞時間核對句首；每句按使用者提供的 20 行切分短語。
段內逐字均分，空白、標點、符號不佔時間項（與 pv.js SKIP_FILL 一致），英文逐字母。
"""
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRT = ROOT / "subtitles" / "winners.srt"
FILL = ROOT / "assets" / "ref" / "timings" / "winners.json"

# (開始秒, [(段起, 段迄, 日文), ...], 簡體中文, 繁體中文)
LINES = [
    (31.00, [(31.00, 36.22, '人の瞳が背中に '), (36.30, 39.15, 'ついてないのは')],
     '人的双眼之所以没有长在背后', '人的雙眼之所以沒有長在背後'),
    (41.03, [(41.03, 46.15, '前に向かい生きてゆく '), (46.31, 49.55, '使命があるから')],
     '是因为肩负着向前奔跑、活下去的使命', '是因為肩負著向前奔跑、活下去的使命'),
    (50.27, [(50.27, 52.35, 'Believe each other')],
     '彼此相信', '彼此相信'),
    (52.94, [(52.94, 55.65, '手を休めて '), (55.79, 59.45, '空を仰ぐとき')],
     '停下脚步 仰望天空的时候', '停下腳步 仰望天空的時候'),
    (60.31, [(60.31, 62.15, 'Believe each other')],
     '彼此相信', '彼此相信'),
    (62.46, [(62.46, 65.65, '君の笑顔が '), (65.79, 70.55, '心の支えになる')],
     '你的笑容 成了我内心的支柱', '你的笑容 成了我內心的支柱'),
    (72.65, [(72.65, 78.05, '今が苦しいからこそ '), (78.20, 82.30, '明日が輝くのさ')],
     '正因为此刻艰辛 明天才会闪耀', '正因為此刻艱辛 明天才會閃耀'),
    (82.71, [(82.71, 87.95, 'だから後悔はしない '), (88.10, 93.70, '自分が選んだゴールを')],
     '所以我不会后悔 自己选择的终点', '所以我不會後悔 自己選擇的終點'),
    (94.25, [(94.25, 98.40, 'さあ風を走れ '), (98.62, 103.35, "いつかは We're Winners")],
     "来吧 乘风飞驰 总有一天 We're Winners", "來吧 乘風飛馳 總有一天 We're Winners"),
    (143.66, [(143.66, 148.88, 'スピードは天がくれた '), (148.95, 151.55, '最後の魔法')],
     '速度是上天赐予的 最后的魔法', '速度是上天賜予的 最後的魔法'),
    (153.63, [(153.63, 158.65, '悲しみも迷いもない '), (158.85, 161.65, '世界へいける')],
     '去往没有悲伤也没有迷惘的世界', '去往沒有悲傷也沒有迷惘的世界'),
    (162.90, [(162.90, 165.30, 'Believe each other')],
     '彼此相信', '彼此相信'),
    (165.52, [(165.52, 168.24, 'ただ瞬間の '), (168.32, 172.55, '悦びを求めて')],
     '只为追寻那一瞬间的喜悦', '只為追尋那一瞬間的喜悅'),
    (172.92, [(172.92, 175.40, 'Believe each other')],
     '彼此相信', '彼此相信'),
    (175.57, [(175.57, 178.25, '君がいれば '), (178.39, 183.25, 'どんなこともできる')],
     '只要有你在 什么事都能做到', '只要有你在 什麼事都能做到'),
    (185.27, [(185.27, 190.65, '今が苦しいからこそ '), (190.73, 194.68, '信頼で結ばれるのさ')],
     '正因为此刻艰辛 我们才以信赖紧紧相连', '正因為此刻艱辛 我們才以信賴緊緊相連'),
    (194.80, [(194.80, 200.45, 'だから奇跡を信じて '), (201.30, 206.00, '光が見えるゴールを')],
     '所以相信奇迹 奔向那能看见光芒的终点', '所以相信奇蹟 奔向那能看見光芒的終點'),
    (206.23, [(206.23, 210.75, '苦しいからこそ '), (210.85, 214.95, '明日が輝くのさ')],
     '正因为艰辛 明天才会闪耀', '正因為艱辛 明天才會閃耀'),
    (215.40, [(215.40, 220.70, 'だから後悔はしない '), (220.80, 226.15, '自分が選んだゴールを')],
     '所以我不会后悔 自己选择的终点', '所以我不會後悔 自己選擇的終點'),
    (226.90, [(226.90, 230.95, 'さあ風を走れ '), (231.30, 236.25, "かならず We're Winners")],
     "来吧 乘风飞驰 一定会 We're Winners", "來吧 乘風飛馳 一定會 We're Winners"),
]

DURATION = 248.32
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
                "song": "Winners",
                "note": "句界以網易雲同步歌詞為提示，並以本音源 demucs htdemucs 人聲分離軌 50ms 能量包絡與 faster-whisper large-v3-turbo 逐詞時間校正句首；段內逐字均分，空白／標點／符號不佔時間，英文逐字母。",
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

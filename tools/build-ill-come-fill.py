#!/usr/bin/env python3
"""I'll Come（G・GRIP／新世紀GPXサイバーフォーミュラ OP）：產生雙語 SRT 與逐字時間 JSON。

句界與分段依本音源 demucs 人聲分離軌 60ms 能量塊（句首／句尾／停頓）＋
faster-whisper large-v3-turbo 逐句視窗詞級時間校正；段內逐字均分。
逐字時間只記錄會唱的字：空白、標點與符號不佔時間項，與 pv.js 的
SKIP_FILL / attachFill 規則一致；英文逐字母。時間軸資料同步用於獨立 MV
（NewEffects work/illcome_lines.py）。
"""
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRT = ROOT / "subtitles" / "ill-come.srt"
FILL = ROOT / "assets" / "ref" / "timings" / "ill-come.json"

# (開始秒, [(段起, 段迄, 日文), ...], 繁體中文翻譯)
LINES = [
    (1.82, [(1.82, 4.78, '急いで行くから '), (5.14, 7.62, 'もう心配しないで')], '我馬上趕過去 所以別再擔心了'),
    (7.80, [(7.80, 11.20, 'あなたを助けに '), (11.92, 14.30, '愛しているよ')], '我是來救你的 我愛你啊'),
    (31.44, [(31.44, 33.42, '不思議な胸騒ぎ '), (33.42, 36.85, 'あなたからのSOS')], '莫名的心神不寧 是你傳來的SOS'),
    (38.14, [(38.14, 43.70, '昨夜からずっと感じてる')], '從昨晚起就一直感覺得到'),
    (44.16, [(44.16, 46.30, '突然の嵐で '), (47.30, 49.90, '行く手を塞がれてる')], '突如其來的暴風雨 擋住了前方的去路'),
    (50.90, [(50.90, 53.80, 'ヴィジュアルが浮かんだ')], '眼前浮現出那幅畫面'),
    (55.66, [(55.66, 58.90, '愛とか奇跡とか '), (59.95, 62.55, 'バカにしちゃダメ')], '愛情也好 奇蹟也好 可別小看它們'),
    (62.58, [(62.58, 65.33, 'どんなに時が '), (65.33, 67.15, '新しい波 '), (67.41, 69.55, '連れてきても')], '無論時光帶來怎樣的新浪潮'),
    (71.76, [(71.76, 74.60, '今すぐ行くから '), (74.93, 77.50, 'そこから動かずに')], '我這就過去 你待在那裡別動'),
    (78.06, [(78.06, 82.22, 'その夢 守って ずっと '), (82.22, 86.45, 'あなたならできる')], '守護那個夢想 一直守護下去 你一定做得到'),
    (87.66, [(87.66, 90.58, '急いで行くから '), (90.98, 93.72, 'もう心配しないで')], '我馬上趕過去 所以別再擔心了'),
    (94.03, [(94.03, 97.05, 'あなたを助けに '), (97.72, 100.00, '愛しているよ')], '我是來救你的 我愛你啊'),
    (114.10, [(114.10, 116.30, '近くにいなくても '), (117.28, 119.85, 'パートナーはいつでも')], '就算不在身邊 夥伴也永遠'),
    (120.84, [(120.84, 123.82, '心でつながるよ')], '心心相連'),
    (125.62, [(125.62, 129.02, 'どこにもないようで '), (130.02, 132.50, 'どこにでもある')], '看似無處可尋 卻又無處不在'),
    (132.50, [(132.50, 135.15, 'チャンスの鍵は '), (135.15, 139.45, 'トラブルのあとカタチになる')], '機會的鑰匙 總在麻煩之後現出形狀'),
    (141.72, [(141.72, 144.60, '今すぐ行くから '), (144.92, 147.70, '景色を切り替えて')], '我這就過去 把眼前的景色切換掉'),
    (148.06, [(148.06, 152.40, '道なら1ツじゃないの '), (153.25, 156.00, 'まだ間に合うから')], '路不止一條 現在還來得及'),
    (157.62, [(157.62, 160.48, '急いで行くから '), (160.78, 163.72, '両手で抱きしめて')], '我馬上趕過去 張開雙臂緊緊擁抱'),
    (163.96, [(163.96, 166.84, '明日で返して '), (167.76, 170.45, '愛しているよ')], '明天就還給我 我愛你啊'),
    (213.26, [(213.26, 216.12, '今すぐ行くから '), (216.48, 219.25, '景色を切り替えて')], '我這就過去 把眼前的景色切換掉'),
    (219.62, [(219.62, 224.00, '道なら1ツじゃないの')], '路不止一條'),
    (226.00, [(226.00, 228.85, '急いで行くから '), (229.15, 231.45, '両手で抱きしめて')], '我馬上趕過去 張開雙臂緊緊擁抱'),
    (231.62, [(231.62, 234.95, '明日で返して')], '明天就還給我'),
    (238.70, [(238.70, 241.48, '今すぐ行くから '), (241.94, 244.60, 'そこから動かずに')], '我這就過去 你待在那裡別動'),
    (245.12, [(245.12, 248.90, 'その夢 守って ずっと')], '守護那個夢想 一直守護下去'),
]

DURATION = 261.13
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
                "song": "I'll Come",
                "note": "句界與分段依本音源 demucs 人聲分離軌能量塊＋faster-whisper large-v3-turbo 逐句視窗詞級時間校正；段內逐字均分，英文逐字母，空白與標點不佔時間。",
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

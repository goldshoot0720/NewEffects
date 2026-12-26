#!/usr/bin/env python3
"""CaYOCO「identity crisis」（新世紀GPXサイバーフォーミュラ SAGA OP）：產生雙語 SRT 與逐字時間 JSON。

時間軸以 QQ 音樂同步歌詞（songmid 001qGf3c2P9AJX）為句界提示，再用 demucs htdemucs 人聲分離軌
50ms 能量包絡 + faster-whisper large-v3-turbo 逐句視窗逐詞時間核對句首；本音源（MAD 剪輯版）
前奏 0–38s 無人聲，QQ 歌詞開頭四句英文未演唱，故不收錄。段內逐字均分，空白、標點、符號
不佔時間項（與 pv.js SKIP_FILL 一致），英文逐字母。
"""
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRT = ROOT / "subtitles" / "identity-crisis.srt"
FILL = ROOT / "assets" / "ref" / "timings" / "identity-crisis.json"

# (開始秒, [(段起, 段迄, 日文), ...], 繁體中文, 簡體中文)
LINES = [
    # ---- Verse 1 ----
    (38.72, [(38.72, 40.00, '押し寄せる '), (40.00, 41.60, 'material world')],
     '洶湧襲來的物質世界', '汹涌袭来的物质世界'),
    (41.94, [(41.94, 43.25, '加速する '), (43.25, 44.82, 'metallic time')],
     '不斷加速的金屬時代', '不断加速的金属时代'),
    (45.30, [(45.30, 45.75, 'Ah '), (45.75, 49.05, '置き去りにされてく')],
     'Ah 被拋在原地', 'Ah 被抛在原地'),
    (51.66, [(51.66, 54.40, '傷つけば流れる '), (54.40, 57.70, '赤い血と痛みが')],
     '一旦受傷便流出的 是赤紅的血與痛楚', '一旦受伤便流出的 是赤红的血与痛楚'),
    (58.25, [(58.25, 58.75, 'Ah '), (58.75, 62.25, '綱渡りの日々 '), (62.25, 66.05, 'どちらに墜ちても '), (66.05, 67.90, '生命は無い')],
     'Ah 走鋼索般的日子 無論墜向哪一邊 都沒有生命', 'Ah 走钢丝般的日子 无论坠向哪一边 都没有生命'),
    (67.95, [(67.95, 71.55, 'まっすぐに進むだけさ')],
     '只能筆直地向前衝', '只能笔直地向前冲'),

    # ---- Chorus 1 ----
    (73.98, [(73.98, 75.50, "(You'll never lose your mind)")],
     '（你絕不會迷失自我）', '（你绝不会迷失自我）'),
    (75.50, [(75.50, 77.55, "I'll never lose my mind "), (77.55, 80.55, '生き様の証明')],
     '我絕不會迷失自我 這是生存方式的證明', '我绝不会迷失自我 这是生存方式的证明'),
    (80.68, [(80.68, 82.05, "(You'll never lose your mind)")],
     '（你絕不會迷失自我）', '（你绝不会迷失自我）'),
    (82.05, [(82.05, 83.78, "I'll never lose my mind "), (83.78, 84.62, 'それは '), (84.62, 85.62, '(flaming up!)')],
     '我絕不會迷失自我 那就是（熊熊燃起！）', '我绝不会迷失自我 那就是（熊熊燃起！）'),
    (85.62, [(85.62, 87.85, '火花散らし '), (87.85, 89.80, '(it will be shining your soul)')],
     '火花四濺（它將照亮你的靈魂）', '火花四溅（它将照亮你的灵魂）'),
    (90.03, [(90.03, 91.40, '熱く')],
     '熾熱地', '炽热地'),

    # ---- Verse 2 ----
    (108.72, [(108.72, 111.40, '囁きが聞こえる '), (111.40, 114.80, '深い闇の向こう')],
     '能聽見低語 從深邃黑暗的彼方傳來', '能听见低语 从深邃黑暗的彼方传来'),
    (115.33, [(115.33, 116.25, 'Ah '), (116.25, 118.18, 'おまえは '), (118.18, 120.05, '誰なのか?')],
     'Ah 你究竟是誰？', 'Ah 你究竟是谁？'),
    (121.78, [(121.78, 124.78, '自分らしくなんて '), (124.78, 127.65, '言ってたらはぐれる')],
     '總說什麼做自己 會被甩下的', '总说什么做自己 会被甩下的'),
    (128.28, [(128.28, 129.85, 'Ah '), (129.85, 132.80, '自分の替わりは '), (132.80, 135.28, '自分しかいない '), (135.28, 137.95, 'たとえいつか')],
     'Ah 能取代自己的 只有自己 縱使有一天', 'Ah 能取代自己的 只有自己 纵使有一天'),
    (137.95, [(137.95, 141.55, '世界中が変わっても')],
     '整個世界都改變了', '整个世界都改变了'),

    # ---- Bridge 1 ----
    (144.08, [(144.08, 145.60, 'There is no time to lose')],
     '沒有時間可以浪費', '没有时间可以浪费'),
    (145.60, [(145.60, 147.85, '焦る気持ち '), (147.85, 150.32, '未来が見えない')],
     '焦急的心情 看不見未來', '焦急的心情 看不见未来'),
    (150.34, [(150.34, 152.12, 'There is no time to lose')],
     '沒有時間可以浪費', '没有时间可以浪费'),
    (152.12, [(152.12, 153.80, 'でも負けない '), (153.80, 154.45, 'いつも '), (154.45, 155.15, '(nevermore)')],
     '但我不會認輸 永遠（絕不回頭）', '但我不会认输 永远（绝不回头）'),
    (155.15, [(155.15, 157.80, '探求めている')],
     '不停追尋著', '不停追寻着'),
    (157.80, [(157.80, 159.65, "(you'll never look back on the past)")],
     '（你絕不會回首過去）', '（你绝不会回首过去）'),
    (160.15, [(160.15, 161.60, '明日を')],
     '明天', '明天'),

    # ---- Bridge 2 ----
    (201.08, [(201.08, 202.75, 'There is no time to lose')],
     '沒有時間可以浪費', '没有时间可以浪费'),
    (202.80, [(202.80, 204.65, '焦る気持ち '), (204.65, 207.30, '未来が見えない')],
     '焦急的心情 看不見未來', '焦急的心情 看不见未来'),
    (207.44, [(207.44, 209.20, 'There is no time to lose')],
     '沒有時間可以浪費', '没有时间可以浪费'),
    (209.24, [(209.24, 210.80, 'でも負けない '), (210.80, 211.78, 'いつも '), (211.78, 212.55, '(nevermore)')],
     '但我不會認輸 永遠（絕不回頭）', '但我不会认输 永远（绝不回头）'),
    (212.55, [(212.55, 214.90, '探求めている')],
     '不停追尋著', '不停追寻着'),
    (214.95, [(214.95, 216.85, "(you'll never look back on the past)")],
     '（你絕不會回首過去）', '（你绝不会回首过去）'),
    (217.20, [(217.20, 218.60, '明日を')],
     '明天', '明天'),

    # ---- Final Chorus ----
    (220.72, [(220.72, 222.25, "(You'll never lose your mind)")],
     '（你絕不會迷失自我）', '（你绝不会迷失自我）'),
    (222.25, [(222.25, 224.50, "I'll never lose my mind "), (224.50, 227.08, '生き様の証明')],
     '我絕不會迷失自我 這是生存方式的證明', '我绝不会迷失自我 这是生存方式的证明'),
    (227.10, [(227.10, 228.85, "(You'll never lose your mind)")],
     '（你絕不會迷失自我）', '（你绝不会迷失自我）'),
    (228.85, [(228.85, 230.40, "I'll never lose my mind "), (230.40, 231.30, 'それは '), (231.30, 232.30, '(flaming up!)')],
     '我絕不會迷失自我 那就是（熊熊燃起！）', '我绝不会迷失自我 那就是（熊熊燃起！）'),
    (232.35, [(232.35, 234.55, '火花散らし '), (234.55, 236.70, '(it will be shining your soul)')],
     '火花四濺（它將照亮你的靈魂）', '火花四溅（它将照亮你的灵魂）'),
    (236.78, [(236.78, 238.10, '熱く')],
     '熾熱地', '炽热地'),
]

DURATION = 272.15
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
    for i, (start, segs, zht, zh) in enumerate(LINES):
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
                "song": "identity crisis",
                "note": "句界以 QQ 音樂同步歌詞為提示，並以本音源 demucs htdemucs 人聲分離軌 50ms 能量包絡與 faster-whisper large-v3-turbo 逐句視窗逐詞時間校正句首；段內逐字均分，空白／標點／符號不佔時間，英文逐字母。",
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

#!/usr/bin/env python3
"""把「ぴてぃぱてぃサバイバード」（さばげぶっ！ED）的歌詞逐字對到音訊，
產生 PV 逐字填色時間軸與中日雙語 SRT。

這首歌是 2014 年的快嘴 rap，whisper 整首跑完後有幾處固定誤判：
  * 「ダウトッ ダウトッ もう一丁ダウト！」聽成五個「ダウト」。
  * 「白黒白黒つけマニア」聽成「シロ プロ シロ プロ」「ヘリアマリア!」。
  * 「全自分前進」聽成「チェンジ ズンテッシン」、「どの行こう？」聽成「どっち行こう?」。
  * 英文間奏 (Search and hit!) 聽成「サッドアップ! キー!」。
  * 165–187 秒是器樂-break，DTW 把後面的「(Search and hit!)」往前攤成 18 秒的
    「サバイバル!」，所以這一段不採用 whisper 的時間，改用人工訂的句框。

做法：
  1. 句框寫死在 WINDOWS 裡（0 起算），逐段對照 asr-full.json 的段落核對過。
  2. 句內每個字：用 whisper 的 token 時間戳對到歌詞的字；對不上的字在前後
     已對上的字之間平均分配，句頭句尾用句框補滿。
  3. 輸出與 tools/build-fill.py 相同格式的 fill JSON 與雙語 SRT：
     字幕比人聲早 0.2 秒上卡，句尾再多留 0.45 秒。

用法：
    python3 tools/build-sabagebu-fill.py
"""
import json
import os
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, '.zwork/sabagebu')
REF = os.path.join(ROOT, 'assets/ref/sabagebu')

LEAD = 0.20      # 歌詞卡比人聲早出現的秒數
TAIL = 0.45      # 唱完之後歌詞卡再多留的秒數
SLACK = 0.15     # 取 token 時容許超出句框的秒數

# 每句的句框（0 起算）。取自 asr-full.json 的段落結構，逐段對照後核對過；
# 165–187 秒的器樂 break 與最後的英文間奏另外訂框。
WINDOWS = [
    (0.28, 3.00),      # サバイバルしとけっ
    (3.00, 4.82),      # 地獄に仏の快感さ
    (4.82, 7.64),      # ぴーてぃくぱーてぃく 口ひらいた瞬間に
    (7.64, 10.46),     # ダウトッ ダウトッ もう一丁ダウト！
    (10.46, 12.64),    # 後ろの正面サバイバル！
    (13.27, 18.54),    # やあやあ！ 全 自 分 前 進
    (19.14, 22.94),    # じゃんじゃんじゃじゃん！ 前 進 (Touch and go!)
    (23.14, 24.40),    # おーい ナンなんだ？
    (24.40, 25.86),    # 「歓迎ですよじゃあバイバイ」
    (25.86, 26.49),    # ナンなんだよ！
    (26.49, 27.36),    # 「森羅万象？」
    (28.64, 34.40),    # 存在の定義は我が思えばいいんでしょ
    (34.40, 35.84),    # (屁理屈じゃーん！ そう？)
    (35.84, 37.30),    # じゃードウするんだ？
    (37.30, 38.68),    # 「照れ屋の鬼さん呼んじゃって」
    (38.68, 40.04),    # ドウするんだよ！
    (40.04, 40.98),    # 「喝！」
    (40.98, 43.04),    # じつは大好き
    (43.04, 45.70),    # びっくりするのが大好き
    (45.70, 47.28),    # (はいはいはいはいっ)
    (47.28, 50.12),    # 君はどっちを選ぶんだ？
    (50.12, 52.92),    # やるかそれともやられるか？
    (52.92, 55.56),    # あやふやなんていらないよ
    (55.56, 58.46),    # 白黒白黒つけマニア
    (58.46, 61.00),    # ダメ！ だめだめ！ 甘えるな!!
    (61.00, 64.12),    # そうだそうだ己が敵(エネミー)
    (64.12, 66.76),    # ダメ！ だめだめ！ 喜ぶな!!
    (66.76, 69.64),    # 意外と気が合う…内緒なんだ
    (69.64, 73.98),    # ぴーてぃくぱーてぃく 鳥さんも鬼さんも
    (73.98, 75.32),    # 手つなぐんだぜ？ 一緒にまわれば
    (75.32, 79.56),    # ぴーてぃくぱーてぃく 君さんも俺さんも
    (79.56, 80.94),    # 手つなぐんだぜ？ それから
    (80.94, 92.48),    # 全自分前進 待ってられない ×2 (Search and hit!)
    (97.86, 99.24),    # ヘーいアイちょうだい？
    (99.24, 100.78),   # 「それってどこに売ってんの？」
    (100.78, 102.08),  # アイだってば！
    (102.08, 102.98),  # 「超常現象？」
    (102.98, 107.74),  # 冗談はいつもお口だけにしといてよ(はいはいはいはいっ)
    (107.74, 114.90),  # 君がやっぱり気になるよ？ やればかならずやりかえす
    (114.90, 120.46),  # ときめきなんて初めてだ 恋話恋話してファイヤー
    (120.46, 123.06),  # イヤ！ いやいや！ 止めないぜ!!
    (123.06, 126.06),  # おっとおっと砦が落ちる
    (126.06, 128.84),  # イヤ！ いやいや！ 怖れるな!!
    (128.84, 131.68),  # 先手で勝利の…作戦どうよっ
    (131.68, 136.16),  # よーそろぴーひょろ 船さんも島さんも
    (136.16, 138.94),  # 波をかきわけ！ 目標さがして
    (138.94, 141.74),  # よーそろぴーひょろ 君さんも俺さんも
    (141.74, 143.16),  # 波をかきわけ！ あしたは
    (143.16, 153.38),  # 全自分前進 どっち行こう？ ×2 (Touch and go!)
    (154.62, 156.50),  # 「総員準備せよ～！」(声デカイよ…)
    (156.50, 159.94),  # 「攻撃目標～！」(ばれるって…オイ)
    (159.94, 165.78),  # 「Left,Right,Left,Right」後ろの正面サバイバル！
    (185.00, 187.90),  # サバイバル！
    (187.90, 192.08),  # ダメ！ だめだめ！ だめだめ！ 甘えるな!!
    (192.08, 194.88),  # そうだそうだ己が敵(エネミー)
    (194.88, 197.88),  # ダメ！ だめだめ！ だめだめ！ だめだめ！ 喜ぶな!!
    (197.88, 200.64),  # 意外と気が合う…内緒なんだ
    (200.64, 205.26),  # ぴーてぃくぱーてぃく 鳥さんも鬼さんも
    (205.26, 206.60),  # 手つなぐんだぜ？ 一緒にまわれば
    (206.60, 210.88),  # ぴーてぃくぱーてぃく 君さんも俺さんも
    (210.88, 212.10),  # 手つなぐんだぜ？ それから
    (212.10, 223.10),  # 全自分前進 待ってられない ×2
    (223.10, 235.66),  # 全自分前進 どっち行こう？ ×2 (Search and hit!)
]


def is_skippable(ch):
    if ch.isspace():
        return True
    return unicodedata.category(ch)[0] in ('P', 'S')


def norm_char(c):
    n = unicodedata.normalize('NFKC', c)
    c = n if len(n) == 1 else unicodedata.normalize('NFC', n)
    if 'ァ' <= c <= 'ヺ':
        c = chr(ord(c) - 0x60)
    return c


def load_lines(path):
    return [l.rstrip('\n') for l in open(path, encoding='utf-8') if l.strip()]


def load_tokens(path):
    """whisper-cli 的 JSON → 每個字一格：回傳 [(字, 起, 訖)]。"""
    data = json.load(open(path, encoding='utf-8'))
    out = []
    for seg in data.get('transcription', []):
        for t in seg.get('tokens') or []:
            text = (t.get('text') or '').strip()
            if not text or text.startswith('[') or text.startswith('_'):
                continue
            o = t.get('offsets') or {}
            if o.get('from') is None or o.get('to') is None:
                continue
            s, e = o['from'] / 1000, o['to'] / 1000
            cs = [norm_char(c) for c in text]
            cs = [c for c in cs if c and not is_skippable(c)]
            if not cs:
                continue
            span = max(1e-3, e - s)
            for i, c in enumerate(cs):
                out.append((c, s + span * i / len(cs), s + span * (i + 1) / len(cs)))
    out.sort(key=lambda c: c[1])
    return out


def align(a_chars, l_chars):
    """Levenshtein 對齊，回傳 [(ASR 字索引, 歌詞字索引)]（只留完全相同的配對）。"""
    n, m = len(a_chars), len(l_chars)
    INF = 1 << 30
    prev = list(range(m + 1))
    back = []
    for i in range(1, n + 1):
        cur = [INF] * (m + 1)
        cur[0] = i
        row = bytearray(m + 1)
        ac = a_chars[i - 1]
        for j in range(1, m + 1):
            cost = 0 if ac == l_chars[j - 1] else 1
            d = prev[j - 1] + cost
            u = prev[j] + 1
            lf = cur[j - 1] + 1
            best, mv = d, 0
            if u < best:
                best, mv = u, 1
            if lf < best:
                best, mv = lf, 2
            cur[j] = best
            row[j] = mv
        back.append(row)
        prev = cur

    pairs = []
    i, j = n, m
    while i > 0 and j > 0:
        mv = back[i - 1][j]
        if mv == 0:
            pairs.append((i - 1, j - 1))
            i -= 1
            j -= 1
        elif mv == 1:
            i -= 1
        else:
            j -= 1
    pairs.reverse()
    return pairs


def line_times(text, start, end, tokens):
    """一句之內每個字一格：回傳 [(起, 訖)…]。"""
    chars = [c for c in text if not is_skippable(c)]
    if not chars:
        return [], []
    l_chars = [norm_char(c) for c in chars]
    a_chars = [(c, s, e) for c, s, e in tokens if start - SLACK <= s <= end + SLACK]
    pairs = align(a_chars, l_chars)

    anchors = {}
    for ai, lj in pairs:
        anchors[lj] = (a_chars[ai][1], a_chars[ai][2])
    got = sorted(anchors)

    # 對到的字依句框比例縮放；對不到的字在前後已對到的字之間平均分配。
    times = []
    if got:
        base = anchors[got[0]][0]
        span = max(1e-3, anchors[got[-1]][1] - base)
        scale = (end - start) / span
        prev_j = -1
        for j in range(len(l_chars)):
            if j in anchors:
                s, e = anchors[j]
                times.append((start + (s - base) * scale, start + (e - base) * scale))
                prev_j = j
            else:
                # 找下一個對到的字
                nxt = next((k for k in got if k > j), None)
                lo = times[-1][1] if times else start
                hi = (start + (anchors[nxt][0] - base) * scale) if nxt is not None else end
                if hi <= lo:
                    hi = lo + (end - start) / len(l_chars)
                times.append((lo, hi))
    else:
        step = (end - start) / len(l_chars)
        times = [(start + step * k, start + step * (k + 1)) for k in range(len(l_chars))]

    # 壓成單調、不重疊的區間，並且不超出句框。
    out = []
    prev_end = start
    for k, (s, e) in enumerate(times):
        s = max(s, prev_end, start)
        e = min(max(e, s + 0.02), end)
        if e <= s:
            e = min(end, s + 0.02)
        out.append((round(s, 3), round(e, 3)))
        prev_end = out[-1][1]
    return out, chars


def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def main():
    ja = load_lines(os.path.join(REF, 'pitipati-survivor-lyrics-ja.txt'))
    zh = load_lines(os.path.join(REF, 'pitipati-survivor-lyrics-zh.txt'))
    if len(ja) != len(zh):
        raise SystemExit(f'翻譯 {len(zh)} 行，歌詞 {len(ja)} 行')
    if len(ja) != len(WINDOWS):
        raise SystemExit(f'句框 {len(WINDOWS)} 句，歌詞 {len(ja)} 行')

    tokens = load_tokens(os.path.join(WORK, 'asr-full.json'))

    lines = []
    for i, text in enumerate(ja):
        start, end = WINDOWS[i]
        t, chars = line_times(text, start, end, tokens)
        lines.append({'i': i, 'jp': text, 'start': round(start, 3),
                      'end': round(end, 3), 't': t})

    fill_path = os.path.join(REF, 'pitipati-survivor.json')
    with open(fill_path, 'w', encoding='utf-8') as f:
        json.dump({'song': 'ぴてぃぱてぃサバイバード', 'lines': lines},
                  f, ensure_ascii=False, indent=1)
        f.write('\n')

    srt_path = os.path.join(ROOT, 'subtitles/pitipati-survivor.srt')
    os.makedirs(os.path.dirname(srt_path), exist_ok=True)
    prev_end = 0.0
    with open(srt_path, 'w', encoding='utf-8') as f:
        for i, d in enumerate(lines):
            start = max(prev_end, d['start'] - LEAD)
            nxt = lines[i + 1]['start'] if i + 1 < len(lines) else d['end'] + 1.0
            end = min(nxt - 0.05, d['end'] + TAIL)
            if end <= start + 0.3:
                end = start + 0.9
            prev_end = end
            f.write(f'{i + 1}\n{ts(start)} --> {ts(end)}\n{d["jp"]}\n{zh[i]}\n\n')

    for d in lines:
        print(f'{d["i"] + 1:3d} {d["start"]:7.2f} {d["end"]:7.2f}  {d["jp"]}')
    print(f'\n{len(lines)} 句 → {os.path.relpath(fill_path, ROOT)} / {os.path.relpath(srt_path, ROOT)}')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""把「CRAZY FOR YOU」的歌詞逐字對到音訊，產生 PV 逐字填色時間軸與中日雙語 SRT。

這首歌 whisper 逐窗重跑反而更亂，逐句核對後改用「人為訂出句框」的做法：
  * 15 秒步進的視窗彼此重疊 15 秒，同一段詞會被兩個視窗各聽一次，時間還能差幾秒
    （「止まれ この不安よ」就出現過 143 秒與 152 秒兩個版本）。
  * 帶歌詞提示詞重跑，whisper 會把提示詞的字提前唱出來，開頭的「届け」被拉到 0.27 秒。
  * 最後四句「ラララ」是無詞長音，whisper 只聽得出節奏。

做法：
  1. 句框取自 tools/probe-asr.mjs 那輪（無提示詞）的「段落」結構，各視窗互相對照後
     人工核對過；只有「止まれ この不安よ」附近改用 137–163 秒單一視窗的讀法。
  2. 句內每個字依 whisper 的字級時間戳填，時間戳對不上就平均分配。
  3. 「ラララ」四句依 214–243 秒視窗聽到的 La 落點分成三組（每句三組），組內再分字。
  4. 輸出與 tools/build-fill.py 相同格式的 fill JSON 與雙語 SRT：
     字幕比人聲早 0.2 秒上卡，句尾再多留 0.45 秒。

用法：
    python3 tools/build-crazy-for-you-fill.py
"""
import json
import os
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, '.zwork/crazy-for-you')
REF = os.path.join(ROOT, 'assets/ref/makeine')

LEAD = 0.20      # 歌詞卡比人聲早出現的秒數
TAIL = 0.45      # 唱完之後歌詞卡再多留的秒數
GAP = 10.0       # 同一句之內時間落差超過這個值就當成配錯了

# 每句的句框（0 起算）。取自無提示詞那輪的段落結構，逐視窗對照後核對過。
WINDOWS = [
    (0.80, 3.70),    # 届け この思いよ
    (3.70, 6.70),    # 夜空はキミへの滑走路
    (6.70, 12.40),   # ハートを揺らすよ キミの声
    (12.40, 15.40),  # お願い これ以上 じらさないで
    (15.40, 18.50),  # かけ引きなんてできなくって
    (18.50, 24.20),  # 今すぐ会いたいよ I'm just crazy for you
    (24.10, 40.60),  # 気付いたら ウトウトしてたみたい
    (40.60, 47.90),  # こんな真夜中 ひとりきり
    (47.84, 53.16),  # ケータイ握りしめてた手に
    (53.16, 59.00),  # 残る着信 キミの名前
    (59.00, 64.94),  # 会いたい、会えない、もどかしくって
    (64.94, 68.00),  # 知りたい、触れたい
    (68.00, 71.72),  # 心奪ったのはキミなんだ
    (71.72, 74.60),  # 届け この思いよ
    (75.00, 78.00),  # 夜空はキミへの滑走路
    (78.00, 83.00),  # ハートを揺らすよ キミの声
    (83.00, 86.42),  # お願い これ以上 じらさないで
    (86.42, 89.40),  # かけ引きなんてできなくって
    (89.40, 95.14),  # 今すぐ会いたいよ I'm just crazy for you
    (105.00, 111.74),  # ねえ明日こそは言えるかな
    (111.74, 117.68),  # きっとそのためならわたし
    (117.68, 124.12),  # ちょっとズルいコにだってなりそう
    (124.12, 129.50),  # 全身 I miss you 震えだした
    (129.50, 136.00),  # 声を、聴きたい、高鳴る鼓動
    (136.00, 139.00),  # 待てない、伝えたい
    (139.20, 143.04),  # ああ飛び出してしまいそうなんだ
    (145.40, 154.45),  # 止まれ この不安よ
    (157.60, 161.30),  # 今頃どんな夢見てるの？
    (161.80, 166.00),  # 頭の中はキミだらけ
    (166.00, 169.30),  # 目が合うだけじゃ足りなくって
    (169.30, 172.32),  # もっと近づいてみたくって
    (172.32, 178.48),  # こんなに素直になれるってはじめてかも
    (178.48, 181.28),  # 届け この思いよ
    (181.28, 184.20),  # 夜空はキミへの滑走路
    (184.20, 188.78),  # ハートを揺らすよ キミの声
    (188.78, 193.10),  # お願い これ以上 じらさないで
    (193.10, 196.02),  # かけ引きなんてできなくって
    (196.02, 201.80),  # 今すぐ会いたいよ I'm just crazy for you
    (201.80, 207.38),  # 今すぐ会いたいよ I'm just crazy for you
]

# 最後四句「ラララ ラララ ララララララ」是無詞長音，whisper 只聽得出節奏。
# 依 214–243 秒視窗聽到的 La 落點分成三組（每句三組），組內的字平均分配。
RARA_GROUPS = {
    39: [(207.32, 208.55), (208.55, 209.81), (209.81, 211.07)],
    40: [(211.07, 212.33), (212.33, 214.01), (214.01, 217.23)],
    41: [(217.23, 220.48), (220.48, 223.73), (223.73, 226.98)],
    42: [(226.98, 230.23), (230.23, 233.50), (233.50, 237.50)],
}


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


def asr_chars(segments):
    """ASR → 每個字一格：回傳 [(字, 起, 訖)]。"""
    out = []
    for seg in segments:
        for w in seg.get('words') or []:
            cs = [norm_char(c) for c in w.get('w', '')]
            cs = [c for c in cs if c and not is_skippable(c)]
            if not cs:
                continue
            s, e = float(w['s']), float(w['e'])
            span = max(1e-3, e - s)
            for i, c in enumerate(cs):
                out.append((c, s + span * i / len(cs), s + span * (i + 1) / len(cs)))
    return out


def lyric_chars(lines):
    """歌詞 → 每個字一格：回傳 [(字, 行號)]。"""
    out = []
    for li, line in enumerate(lines):
        for c in line:
            if is_skippable(c):
                continue
            out.append((norm_char(c), li))
    return out


def align(a_chars, l_chars):
    """整首歌一次 Levenshtein 對齊，回傳 [(ASR 字索引, 歌詞字索引)]（只留完全相同的配對）。"""
    n, m = len(a_chars), len(l_chars)
    INF = 1 << 30
    prev = list(range(m + 1))
    back = []
    for i in range(1, n + 1):
        cur = [INF] * (m + 1)
        cur[0] = i
        row = bytearray(m + 1)
        ac = a_chars[i - 1][0]
        for j in range(1, m + 1):
            cost = 0 if ac == l_chars[j - 1][0] else 1
            d = prev[j - 1] + cost
            u = prev[j] + 1
            lft = cur[j - 1] + 1
            best, mv = d, 0
            if u < best:
                best, mv = u, 1
            if lft < best:
                best, mv = lft, 2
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


def asr_line_anchors(lines, asr_path):
    """ASR → 每句每個字的時間戳：回傳 {行號: [(起, 訖)…]}。"""
    segments = json.load(open(asr_path, encoding='utf-8'))
    a = asr_chars(segments)
    l = lyric_chars(lines)
    pairs = align(a, l)

    per_line = {}
    for k, (ch, li) in enumerate(l):
        per_line.setdefault(li, []).append(k)
    anchors = {}
    last_end = {}
    for ai, lj in pairs:
        li = l[lj][1]
        prev_end = last_end.get(li)
        if prev_end is not None and a[ai][1] - prev_end > GAP:
            continue
        anchors[lj] = (a[ai][1], a[ai][2])
        last_end[li] = a[ai][2]

    out = {}
    for li in per_line:
        idxs = per_line[li]
        got = [k for k in idxs if k in anchors]
        out[li] = ([anchors[k] for k in got], len(got), len(idxs))
    return out


def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def main():
    ja = load_lines(os.path.join(REF, 'crazy-for-you-lyrics-ja.txt'))
    zh = load_lines(os.path.join(REF, 'crazy-for-you-lyrics-zh.txt'))
    if len(ja) != len(zh):
        raise SystemExit(f'翻譯 {len(zh)} 行，歌詞 {len(ja)} 行')
    if len(ja) != len(WINDOWS) + len(RARA_GROUPS):
        raise SystemExit(f'句框 {len(WINDOWS) + len(RARA_GROUPS)} 句，歌詞 {len(ja)} 行')

    anchors = asr_line_anchors(ja, os.path.join(WORK, 'asr-merged.json'))

    lines = []
    for li, text in enumerate(ja):
        chars = [c for c in text if not is_skippable(c)]
        if li in RARA_GROUPS:
            start, end = RARA_GROUPS[li][0][0], RARA_GROUPS[li][-1][1]
            t = []
            for gi, (gs, ge) in enumerate(RARA_GROUPS[li]):
                count = 3 if gi < 2 else 6
                for k in range(count):
                    t.append((round(gs + (ge - gs) * k / count, 3),
                              round(gs + (ge - gs) * (k + 1) / count, 3)))
            t = t[:len(chars)]
        else:
            start, end = WINDOWS[li]
            times, got, total = anchors.get(li, ([], 0, 0))
            if got == total and got and len(times) == len(chars):
                # 字級時間戳齊全：依句框比例縮放，讓首尾貼齊句框
                base, span = times[0][0], max(1e-3, times[-1][1] - times[0][0])
                scale = (end - start) / span
                t = [(round(start + (s - base) * scale, 3),
                      round(start + (e - base) * scale, 3)) for s, e in times]
            elif got and len(times) == len(chars):
                # 只對上一部分字：把對到的字放進句框，其餘的字平均補滿
                base, span = times[0][0], max(1e-3, times[-1][1] - times[0][0])
                scale = (end - start) / span
                t = [(round(start + (s - base) * scale, 3),
                      round(start + (e - base) * scale, 3)) for s, e in times]
            else:
                step = (end - start) / max(1, len(chars))
                t = [(round(start + step * k, 3), round(start + step * (k + 1), 3))
                     for k in range(len(chars))]
        lines.append({'i': li, 'jp': text, 'start': round(start, 3), 'end': round(end, 3), 't': t})

    # whisper 的字級時間戳偶爾會前後重疊，填色時會跳動；這裡壓成單調不重疊的區間：
    # 用每個字的「開始時間」當關鍵點，單調化後再切成一格一格的填色區間。
    for i, d in enumerate(lines):
        t = d['t']
        if not t:
            continue
        nxt = lines[i + 1]['start'] if i + 1 < len(lines) else None
        line_end = d['end']
        if nxt is not None:
            line_end = min(line_end, nxt - 0.02)
        starts = [s for s, _ in t]
        mono = []
        for k, s in enumerate(starts):
            floor = mono[-1] + 0.02 if mono else d['start']
            mono.append(max(s, floor, d['start']))
        if mono[-1] > line_end:
            # 關鍵點超出句框就等比例壓回去
            span = max(1e-3, mono[-1] - mono[0])
            scale = (line_end - d['start']) / span
            mono = [d['start'] + (s - mono[0]) * scale for s in mono]
        spans = []
        for k in range(len(mono)):
            s = round(mono[k], 3)
            e = round(mono[k + 1] if k + 1 < len(mono) else line_end, 3)
            spans.append((s, max(e, s + 0.02)))
        d['t'] = spans
        d['end'] = round(spans[-1][1], 3)

    fill_path = os.path.join(REF, 'crazy-for-you.json')
    with open(fill_path, 'w', encoding='utf-8') as f:
        json.dump({'song': 'CRAZY FOR YOU', 'lines': lines}, f, ensure_ascii=False, indent=1)
        f.write('\n')

    srt_path = os.path.join(ROOT, 'subtitles/crazy-for-you.srt')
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
        flag = '' if len(d['t']) == len([c for c in d['jp'] if not is_skippable(c)]) else '  (字數不符)'
        print(f'{d["i"] + 1:3d} {d["start"]:7.2f} {d["end"]:7.2f}  {d["jp"]}{flag}')
    print(f'\n{len(lines)} 句 → {os.path.relpath(fill_path, ROOT)} / {os.path.relpath(srt_path, ROOT)}')


if __name__ == '__main__':
    main()

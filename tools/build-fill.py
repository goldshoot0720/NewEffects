#!/usr/bin/env python3
"""把歌詞逐字對到 faster-whisper 的詞級時間戳，產生 PV 逐字填色時間軸與中日雙語 SRT。

用法：
    python3 tools/build-fill.py <lyrics-ja.txt> <lyrics-zh.txt> <asr.json> <out-fill.json> <out-srt> [歌名]

ASR JSON 接受 faster-whisper 的詞級輸出：[{start,end,text,words:[{w,s,e}]}]
或 {"segments":[...]}（tools/asr.py 與 .zwork/*/asr.py 兩種格式都吃）。

做法：
  1. ASR 的每個詞再拆成單字，詞的時間平均分給每個字。
  2. 歌詞每行去掉空白與標點後的每個字，和 ASR 的單字做一次整首歌的
     Levenshtein 對齊：整首歌一次對齊可以避免逐句開窗的漂移累積。
  3. 對不上的字（例如 ASR 把尾聲的「ご視聴ありがとうございました」認成歌詞）
     會被時間落差篩掉：落差超過 GAP 的配對一律不算數。
  4. 一句裡有對不上的字時，那句的時間窗就平均分配給每一個字；
     連續兩句歌詞文字相同時，兩句平分那個區間（重唱句常常被 ASR 併成一段）。
  5. 填色時間軸的每一格對應歌詞去掉空白與標點後的一個字，與 pv.js 的
     SKIP_FILL（/[\\s\\p{P}\\p{S}]/u）一致：標點不唱，也不占時間。

輸出：
  <out-fill.json>  {"song":..., "lines":[{"i","jp","start","end","t":[[s,e],...]}]}
  <out-srt>        每段第一行日文、第二行繁中；字幕比人聲早 0.2 秒上卡，
                   讓「人聲即將進入時先把歌詞卡放上、只開始填第一個字」。
"""
import json
import sys
import unicodedata

GAP = 10.0       # 同一句之內時間落差超過這個值就當成配錯了
LEAD = 0.20      # 歌詞卡比人聲早出現的秒數
TAIL = 0.45      # 唱完之後歌詞卡再多留的秒數


def is_skippable(ch):
    if ch.isspace():
        return True
    return unicodedata.category(ch)[0] in ('P', 'S')


def norm_char(c):
    n = unicodedata.normalize('NFKC', c)
    # NFKC 會把「…」展開成三個點，這裡維持單一字元。
    c = n if len(n) == 1 else unicodedata.normalize('NFC', c)
    if 'ァ' <= c <= 'ヺ':          # 片假名 → 平假名
        c = chr(ord(c) - 0x60)
    return c


def load_asr(path):
    data = json.load(open(path, encoding='utf-8'))
    if isinstance(data, dict):
        data = data.get('segments') or []
    return data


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
            l = cur[j - 1] + 1
            best, mv = d, 0
            if u < best:
                best, mv = u, 1
            if l < best:
                best, mv = l, 2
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


def main():
    if len(sys.argv) < 6:
        print(__doc__)
        sys.exit(1)
    ja_path, zh_path, asr_path, fill_path, srt_path = sys.argv[1:6]
    ja = [l.rstrip('\n') for l in open(ja_path, encoding='utf-8') if l.strip()]
    zh = [l.rstrip('\n') for l in open(zh_path, encoding='utf-8') if l.strip()]
    if len(ja) != len(zh):
        sys.exit(f'翻譯 {len(zh)} 行，歌詞 {len(ja)} 行')
    title = sys.argv[6] if len(sys.argv) > 6 else ''

    segments = load_asr(asr_path)
    a = asr_chars(segments)
    l = lyric_chars(ja)
    print(f'ASR {len(a)} 字 / 歌詞 {len(l)} 字')
    pairs = align(a, l)

    per_line = {}
    for k, (ch, li) in enumerate(l):
        per_line.setdefault(li, []).append(k)
    anchors = {}          # 歌詞字索引 → (起, 訖)
    last_end = {}         # 行號 → 這句上一個配對的結束時間
    for ai, lj in pairs:
        # 同一句之內時間落差過大的配對多半是認錯了（尾聲旁白配到歌詞上），不算數。
        li = l[lj][1]
        prev_end = last_end.get(li)
        if prev_end is not None and a[ai][1] - prev_end > GAP:
            continue
        anchors[lj] = (a[ai][1], a[ai][2])
        last_end[li] = a[ai][2]

    # 每句的時間窗
    wins = []
    for li, line in enumerate(ja):
        idxs = per_line.get(li, [])
        got = [k for k in idxs if k in anchors]
        if got:
            wins.append([anchors[got[0]][0], anchors[got[-1]][1]])
        else:
            wins.append(None)

    # 相鄰兩句文字相同（重唱）：兩句平分那個區間
    for i in range(len(ja) - 1):
        if ja[i] == ja[i + 1] and wins[i] and wins[i + 1]:
            s = min(wins[i][0], wins[i + 1][0])
            e = max(wins[i][1], wins[i + 1][1])
            half = (e - s) / 2
            wins[i] = [s, s + half]
            wins[i + 1] = [s + half, e]

    # 沒有對上任何字的句：跟前一句結束與下一句開始之間均勻分配
    for i, w in enumerate(wins):
        if w:
            continue
        prev_end = next((wins[j][1] for j in range(i - 1, -1, -1) if wins[j]), 0.0)
        next_start = next((wins[j][0] for j in range(i + 1, len(wins)) if wins[j]), prev_end + 2.0)
        wins[i] = [prev_end, max(prev_end + 0.4, next_start - 0.05)]

    # 逐字時間
    lines = []
    for li, line in enumerate(ja):
        idxs = per_line.get(li, [])
        got = [k for k in idxs if k in anchors]
        win = wins[li]
        span = max(0.05, (win[1] - win[0]) / (len(idxs) or 1))
        if got and len(got) == len(idxs):
            a_start = anchors[got[0]][0]
            a_end = anchors[got[-1]][1]
            # 句框被重唱平分改過、或對上的字沒有平均分布時，整句平均分配比較穩
            if abs((a_end - a_start) - (win[1] - win[0])) <= 0.5:
                t = [[round(anchors[k][0], 3), round(max(anchors[k][1], anchors[k][0] + 0.02), 3)] for k in idxs]
            else:
                t = [[round(win[0] + span * k, 3), round(win[0] + span * (k + 1), 3)] for k in range(len(idxs))]
        else:
            # 這句有對不上的字：整句平均分配，錯位的風險最小
            t = [[round(win[0] + span * k, 3), round(win[0] + span * (k + 1), 3)] for k in range(len(idxs) or 1)]
        start = t[0][0] if t else win[0]
        end = t[-1][1] if t else win[1]
        lines.append({'i': li, 'jp': line, 'start': round(start, 3), 'end': round(end, 3), 't': t})
        flag = '' if len(got) == len(idxs) else f'  (對上 {len(got)}/{len(idxs)}，平均分配)'
        print(f'{li + 1:3d} {start:7.2f} {end:7.2f} {line}{flag}')

    with open(fill_path, 'w', encoding='utf-8') as f:
        json.dump({'song': title, 'lines': lines}, f, ensure_ascii=False, indent=1)
        f.write('\n')

    def ts(t):
        ms = int(round(t * 1000))
        return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'

    with open(srt_path, 'w', encoding='utf-8') as f:
        prev_end = 0.0
        for i, d in enumerate(lines):
            # 人聲即將進入時先把歌詞卡放上：字幕比第一個字早 0.2 秒，
            # 填色仍從第一個字真正唱到的那一格開始。
            start = max(prev_end, d['start'] - LEAD)
            nxt = lines[i + 1]['start'] if i + 1 < len(lines) else d['end'] + 1.0
            end = min(nxt - 0.05, d['end'] + TAIL)
            if end <= start + 0.3:
                end = start + 0.9
            prev_end = end
            f.write(f'{i + 1}\n{ts(start)} --> {ts(end)}\n{d["jp"]}\n{zh[i]}\n\n')
    print(f'{len(lines)} 句 → {fill_path} / {srt_path}')


if __name__ == '__main__':
    main()

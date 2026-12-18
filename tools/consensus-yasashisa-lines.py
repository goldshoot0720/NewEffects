#!/usr/bin/env python3
"""把多個視窗的 ASR 逐句對到歌詞，逐字取中位數。

whisper.cpp 的 DTW 時間戳整首跑會整段幻聽，只有 30 秒視窗才逐句轉得準；
同一句在不同視窗裡又會差一秒以上，所以這裡把每個視窗各自對齊到歌詞的某一句，
逐字收集所有視窗給的時間，再取中位數。

每個視窗只認自己時間範圍內的歌詞句：ASR 只聽到片段，若拿整首歌的歌詞去對，
片段會被對到別的句子去。

輸入：
  .zwork/yasashisa/asr-multi.json      一般視窗的 token
  .zwork/yasashisa/prompt-multi.json    帶歌詞提示詞的視窗（開場前奏那一句靠它）
  assets/ref/kotenbu/yasashisa-ja.txt    歌詞
輸出：
  .zwork/yasashisa/lines-times.json     每句的粗略時間窗與每字的中位數時間

用法：/usr/bin/python3 tools/consensus-yasashisa-lines.py
"""
import json
import os
import statistics
import sys
import importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

spec = importlib.util.spec_from_file_location('build_fill', os.path.join(HERE, 'build-fill.py'))
build_fill = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_fill)

WORK = os.path.join(ROOT, '.zwork/yasashisa')
REF = os.path.join(ROOT, 'assets/ref/kotenbu')
TOLERANCE = 4.0     # 觀測時間離自己那句的粗略時間窗多遠就算配錯了


def lyric_char(line):
    """一句歌詞去掉空白與標點後的字。"""
    return [build_fill.norm_char(c) for c in line if not build_fill.is_skippable(c)]


def merged_tokens():
    """把重疊視窗的 token 依時間順序去重合併。"""
    words = []
    for name in ('asr-multi.json', 'prompt-multi.json'):
        path = os.path.join(WORK, name)
        if not os.path.exists(path):
            continue
        for win in json.load(open(path, encoding='utf-8')):
            for w in win.get('words') or []:
                if any(abs(m['s'] - w['s']) < 0.12 for m in words):
                    continue
                words.append(w)
    words.sort(key=lambda w: w['s'])
    return [{'start': w['s'], 'end': w['e'], 'text': w['w'], 'words': [w]} for w in words]


def rough_windows(a_chars, l_chars, spans):
    """整首歌做一次 Levenshtein 對齊，得到每句的粗略時間窗。"""
    anchors = {}
    for ai, lj in build_fill.align(a_chars, l_chars):
        anchors[lj] = (a_chars[ai][1], a_chars[ai][2])
    windows = []
    for span in spans:
        got = [k for k in range(span['from'], span['to']) if k in anchors]
        if got:
            windows.append([anchors[got[0]][0], anchors[got[-1]][1]])
        else:
            windows.append(None)
    # 對不上任何字的句：跟前一句結束與下一句開始之間均勻分配
    for i, w in enumerate(windows):
        if w:
            continue
        prev_end = next((windows[j][1] for j in range(i - 1, -1, -1) if windows[j]), 0.0)
        next_start = next((windows[j][0] for j in range(i + 1, len(windows)) if windows[j]),
                          prev_end + 2.0)
        windows[i] = [prev_end, max(prev_end + 0.4, next_start - 0.05)]
    return windows


def main():
    lines = [l.rstrip('\n') for l in open(os.path.join(REF, 'yasashisa-ja.txt'),
                                          encoding='utf-8') if l.strip()]

    FILL_CHARS = []
    for _line in lines:
        FILL_CHARS.extend(lyric_char(_line))
    spans = []
    index = 0
    for line in lines:
        chars = lyric_char(line)
        spans.append({'from': index, 'to': index + len(chars)})
        index += len(chars)
    total = index

    # 粗略時間窗：整首歌一次對齊就好，用來決定每個視窗只認哪些句子。
    merged = merged_tokens()
    a_chars = build_fill.asr_chars(merged)
    l_chars = [(c, li) for li, line in enumerate(lines) for c in lyric_char(line)]
    rough = rough_windows(a_chars, l_chars, spans)
    for span, w in zip(spans, rough):
        span['start'], span['end'] = w

    windows = []
    for name in ('asr-multi.json', 'prompt-multi.json'):
        path = os.path.join(WORK, name)
        if os.path.exists(path):
            windows += json.load(open(path, encoding='utf-8'))

    starts = [[] for _ in range(total)]
    ends = [[] for _ in range(total)]

    def owner(k):
        for s in spans:
            if s['from'] <= k < s['to']:
                return s
        return spans[-1]

    for win in windows:
        words = win.get('words') or []
        if not words:
            continue
        lo = min(w['s'] for w in words)
        hi = max(w['e'] for w in words)
        # 這個視窗聽到的內容只可能落在哪些句子裡
        picked = [s for s in spans if s['end'] >= lo - 1.5 and s['start'] <= hi + 1.5]
        if not picked:
            continue
        subset = []
        for s in picked:
            for k in range(s['from'], s['to']):
                subset.append((FILL_CHARS[k], k))
        chars = []
        for w in words:
            cs = [build_fill.norm_char(c) for c in w['w']]
            cs = [c for c in cs if c and not build_fill.is_skippable(c)]
            if not cs:
                continue
            span = max(1e-3, w['e'] - w['s'])
            for i, c in enumerate(cs):
                chars.append((c, w['s'] + span * i / len(cs), w['s'] + span * (i + 1) / len(cs)))
        for ai, sj in build_fill.align(chars, subset):
            if chars[ai][0] != subset[sj][0]:
                continue
            k = subset[sj][1]
            line = owner(k)
            # 只留下落在自己那句時間窗附近的觀測：器樂段的幻聽會被對到別的句子上。
            if not (line['start'] - TOLERANCE <= chars[ai][1] <= line['end'] + TOLERANCE):
                continue
            starts[k].append(chars[ai][1])
            ends[k].append(chars[ai][2])

    out = []
    missing = 0
    for k in range(total):
        if starts[k]:
            s = statistics.median(starts[k])
            e = statistics.median(ends[k])
            out.append({'i': k, 'w': FILL_CHARS[k], 's': round(s, 3), 'e': round(e, 3),
                        'n': len(starts[k])})
        else:
            missing += 1
    print(f'{len(out)}/{total} 字取到中位數（缺 {missing}）')

    # 逐句檢視，方便人工核對
    byIndex = {row['i']: row for row in out}
    cursor = 0
    for li, line in enumerate(lines):
        chars = lyric_char(line)
        got = [byIndex.get(k) for k in range(cursor, cursor + len(chars))]
        cursor += len(chars)
        hit = sum(1 for g in got if g)
        found = [g for g in got if g]
        span = '' if not found else f'{found[0]["s"]:.2f}-{found[-1]["e"]:.2f}'
        mark = '' if hit == len(chars) else f'  ({hit}/{len(chars)})'
        print(f'{li + 1:3d} {span:>16} {line}{mark}')

    with open(os.path.join(WORK, 'lines-times.json'), 'w', encoding='utf-8') as f:
        json.dump({'rough': [{'i': i, 'start': round(w[0], 3), 'end': round(w[1], 3)}
                              for i, w in enumerate(rough)],
                   'chars': out}, f, ensure_ascii=False, indent=1)
    print('→', os.path.join(WORK, 'lines-times.json'))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""把多視窗的 ASR 對到歌詞上，逐字取中位數，產出單一條時間軸。

whisper-cli 的 DTW 時間戳整首跑會整段幻聽，只有 30 秒視窗才逐句轉得準；
同一句在不同視窗裡又會差一秒以上（甚至整句重複一次），所以這裡把每個視窗
各自用 tools/build-fill.py 的 Levenshtein 對齊對到歌詞，逐字收集所有視窗給的
時間，再取中位數當成這個字的時間。

每個視窗只認自己時間範圍內的歌詞句：ASR 只聽到片段，若拿整首歌的歌詞去對，
片段會被對到別的句子去。

輸入：
  .zwork/saga/asr-multi.json   每個視窗各自的 token
  .zwork/saga/fill.json         句子的粗略時間窗（tools/build-fill.py 產出）
  .zwork/saga/lyrics-ja.txt     歌詞（已去掉注音，只留唱出來的字）
輸出：
  .zwork/saga/asr-consensus.json   faster-whisper 格式，一列一個歌詞字

用法：python3 tools/consensus-zls-asr.py
"""
import json
import os
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import importlib.util

spec = importlib.util.spec_from_file_location('build_fill', os.path.join(HERE, 'build-fill.py'))
build_fill = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_fill)

WORK = os.environ.get('ASR_WORK') or os.path.join(ROOT, '.zwork/saga')
if not os.path.isabs(WORK):
    WORK = os.path.join(ROOT, WORK)
TOLERANCE = 4.0     # 觀測時間離自己那句的粗略時間窗多遠就算配錯了


def lyric_char(line):
    """一句歌詞去掉空白與標點後的字。"""
    return [build_fill.norm_char(c) for c in line if not build_fill.is_skippable(c)]


def main():
    lines = [l.rstrip('\n') for l in open(os.path.join(WORK, 'lyrics-ja.txt'),
                                          encoding='utf-8') if l.strip()]
    fill = json.load(open(os.path.join(WORK, 'fill.json'), encoding='utf-8'))
    spans = []
    index = 0
    for line in fill['lines']:
        chars = lyric_char(line['jp'])
        spans.append({'from': index, 'to': index + len(chars),
                      'start': line['start'], 'end': line['end']})
        index += len(chars)
    total = index

    FILL_CHARS = []
    for _line in lines:
        FILL_CHARS.extend(lyric_char(_line))

    windows = json.load(open(os.path.join(WORK, 'asr-multi.json'), encoding='utf-8'))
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

    rows = []
    missing = []
    for k in range(total):
        if starts[k]:
            s = statistics.median(starts[k])
            e = statistics.median(ends[k])
            # k 是這字在整首歌歌詞裡的序號：對不到字的視窗輸出會漏掉整列，
            # 合併兩份共識結果時要靠它對回原位。
            rows.append({'k': k, 'start': round(s, 3), 'end': round(e, 3), 'text': FILL_CHARS[k],
                         'words': [{'w': FILL_CHARS[k], 's': round(s, 3), 'e': round(e, 3)}]})
            continue
        missing.append(k)

    print(f'{len(rows)}/{total} 字取到中位數（缺 {len(missing)}）')
    if missing:
        print('  缺：' + ' '.join(FILL_CHARS[k] for k in missing[:80]))
    worst = 0
    for k in range(total):
        if len(starts[k]) > 1:
            spread = max(starts[k]) - min(starts[k])
            worst = max(worst, spread)
            if spread > 1.0:
                print(f'  第 {k} 字「{FILL_CHARS[k]}」：窗間落差 {spread:.2f} 秒'
                      f'（{min(starts[k]):.2f}–{max(starts[k]):.2f}，{len(starts[k])} 窗）')
    print(f'最大窗間落差 {worst:.2f} 秒')

    out = os.path.join(WORK, 'asr-consensus.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
    print('→', out)


if __name__ == '__main__':
    main()

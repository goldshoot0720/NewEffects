#!/usr/bin/env python3
"""把多個視窗的 ASR 對到歌詞上，逐字取中位數，產出單一條時間軸。

whisper-cli 的 DTW 時間戳會隨視窗起點漂移，整首只跑一次又會把英文段落聽錯，
tools/probe-feel-my-soul.mjs 每 10 秒開一個 30 秒視窗重跑，這裡把每個視窗各自用
tools/build-fill.py 的 Levenshtein 對齊對到歌詞，逐字收集所有視窗給的時間，
再取中位數當成這個字的時間。

每個視窗只認自己時間範圍內的歌詞句：ASR 只聽到片段，若拿整首歌的歌詞去對，
片段會被對到別的句子去。視窗之間對到不同位置的觀測（例如同一句副歌在別處又被唱一次）
會讓時間亂掉，所以每個觀測都要先通過「離整首基準時間不超過 TOL 秒」這道篩選，
通過的才拿去算中位數。

輸入：
  .zwork/feel-my-soul/asr-multi.json   每個視窗各自的 token
  .zwork/feel-my-soul/fill.json         整首跑的時間軸（當基準）
輸出：
  .zwork/feel-my-soul/asr-consensus.json   faster-whisper 格式，一列一個歌詞字

用法：/usr/bin/python3 tools/consensus-feel-my-soul.py
"""
import json
import os
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib.util

spec = importlib.util.spec_from_file_location('build_fill', os.path.join(HERE, 'build-fill.py'))
build_fill = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_fill)

WORK = os.path.join(os.path.dirname(HERE), '.zwork/feel-my-soul')
TOL = 1.0        # 觀測離基準時間超過這個秒數就不採信


def lyric_char(line):
    """一句歌詞去掉空白與標點後的字。"""
    return [build_fill.norm_char(c) for c in line if not build_fill.is_skippable(c)]


def main():
    fill = json.load(open(os.path.join(WORK, 'fill.json'), encoding='utf-8'))
    # 句子的時間窗、每句的字區間，以及整首跑出來的逐字基準時間
    spans = []
    base_start, base_end = [], []
    index = 0
    for line in fill['lines']:
        chars = lyric_char(line['jp'])
        spans.append({'from': index, 'to': index + len(chars),
                      'start': line['start'], 'end': line['end']})
        for pair in line['t']:
            base_start.append(pair[0])
            base_end.append(pair[1])
        index += len(chars)
    total = index

    windows = json.load(open(os.path.join(WORK, 'asr-multi.json'), encoding='utf-8'))
    starts = [[] for _ in range(total)]
    ends = [[] for _ in range(total)]
    dropped = 0

    for win in windows:
        if not win['words']:
            continue
        lo = min(w['s'] for w in win['words'])
        hi = max(w['e'] for w in win['words'])
        # 這個視窗聽到的內容只可能落在哪些句子裡
        picked = [s for s in spans if s['end'] >= lo - 1.5 and s['start'] <= hi + 1.5]
        if not picked:
            continue
        subset = []
        for s in picked:
            for k in range(s['from'], s['to']):
                subset.append((FILL_CHARS[k], k))
        chars = []
        for w in win['words']:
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
            # 只留下落在自己那句時間窗裡的觀測：器樂段的幻聽會被對到別的句子上。
            line = next(s for s in spans if s['from'] <= k < s['to'])
            if not (line['start'] - 0.6 <= chars[ai][1] <= line['end'] + 0.6):
                continue
            # 對到別處的觀測（副歌重複段）離基準太遠就丟掉
            if abs(chars[ai][1] - base_start[k]) > TOL:
                dropped += 1
                continue
            starts[k].append(chars[ai][1])
            ends[k].append(chars[ai][2])

    rows = []
    refined = 0
    for k in range(total):
        if starts[k]:
            s = statistics.median(starts[k])
            e = statistics.median(ends[k])
            refined += 1
        else:
            s, e = base_start[k], base_end[k]
        rows.append({'start': round(s, 3), 'end': round(max(e, s + 0.02), 3),
                     'text': FILL_CHARS[k],
                     'words': [{'w': FILL_CHARS[k], 's': round(s, 3), 'e': round(max(e, s + 0.02), 3)}]})

    print(f'{refined}/{total} 字由視窗中位數決定，其餘沿用整首基準（丟掉 {dropped} 個離基準太遠的觀測）')
    worst = 0
    for k in range(total):
        if len(starts[k]) > 1:
            spread = max(starts[k]) - min(starts[k])
            worst = max(worst, spread)
            if spread > 0.8:
                print(f'  第 {k} 字「{FILL_CHARS[k]}」：窗間落差 {spread:.2f} 秒'
                      f'（{min(starts[k]):.2f}–{max(starts[k]):.2f}，{len(starts[k])} 窗）')
    print(f'最大窗間落差 {worst:.2f} 秒')

    with open(os.path.join(WORK, 'asr-consensus.json'), 'w', encoding='utf-8') as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
    print('→ .zwork/feel-my-soul/asr-consensus.json')


# 整首歌的歌詞字（依 build-fill.py 的規則去掉空白與標點）
FILL_CHARS = []
for _line in json.load(open(os.path.join(WORK, 'fill.json'), encoding='utf-8'))['lines']:
    FILL_CHARS.extend(lyric_char(_line['jp']))


if __name__ == '__main__':
    main()

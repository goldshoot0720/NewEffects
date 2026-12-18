#!/usr/bin/env python3
"""逐句核對 SRT 的起訖時間與 ASR 的落差。

tools/check-srt-timing.py 用段落級 ASR 做相似度指派，這首歌的
asr-fixed.json 是逐 token 的，指派沒有意義；這裡改用
tools/build-fill.py 的「整首歌一次 Levenshtein」對齊，把每句歌詞的字
對到 ASR 的字上，再拿第一個／最後一個對上的字當這句的起訖，
跟 SRT 的時間比對（SRT 的起唱前面還留 0.2 秒讓歌詞卡先上）。

用法：
    python3 tools/check-fuyu-srt.py <srt> <asr.json> [--lead 0.2] [--tol 0.35]
"""
import argparse
import importlib.util
import json
import os
import re

_HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('build_fill', os.path.join(_HERE, 'build-fill.py'))
build_fill = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(build_fill)
align, asr_chars, lyric_chars = build_fill.align, build_fill.asr_chars, build_fill.lyric_chars


def parse_srt(path):
    cues = []
    for b in open(path, encoding='utf-8').read().strip().split('\n\n'):
        ls = [x for x in b.split('\n') if x.strip()]
        if len(ls) < 2 or '-->' not in ls[1]:
            continue
        m = re.match(r'(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)', ls[1])
        t = [int(x) for x in m.groups()]
        cues.append(dict(start=t[0] * 3600 + t[1] * 60 + t[2] + t[3] / 1000,
                         end=t[4] * 3600 + t[5] * 60 + t[6] + t[7] / 1000,
                         jp=ls[2]))
    return cues


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('srt')
    ap.add_argument('asr')
    ap.add_argument('--lead', type=float, default=0.2)
    ap.add_argument('--tol', type=float, default=0.35)
    args = ap.parse_args()

    cues = parse_srt(args.srt)
    segs = json.load(open(args.asr, encoding='utf-8'))

    a = asr_chars(segs)
    l = lyric_chars([c['jp'] for c in cues])
    pairs = align(a, l)

    # 每個歌詞字 → ASR 的時間
    anchors = {}
    for ai, lj in pairs:
        anchors[lj] = (a[ai][1], a[ai][2])

    per_line = {}
    for k, (ch, li) in enumerate(l):
        per_line.setdefault(li, []).append(k)

    print(f'{"#":>2} {"SRT起":>7} {"唱起":>7} {"差":>6} {"SRT收":>7} {"唱收":>7} {"差":>6} {"字":>6} 歌詞')
    bad = []
    for i, c in enumerate(cues):
        idxs = per_line.get(i, [])
        got = [k for k in idxs if k in anchors]
        if not got:
            print(f'{i+1:2d} {"—":>7} {"—":>7} {"":>6} {"—":>7} {"—":>7} {"":>6} {"  0/ 0":>6} {c["jp"][:22]}  <<< 無法對上')
            bad.append((i + 1, 0.0, 0.0, 0, len(idxs), c['jp']))
            continue
        sing_start = anchors[got[0]][0]
        sing_end = anchors[got[-1]][1]
        ds = (c['start'] + args.lead) - sing_start
        de = c['end'] - sing_end
        flag = ''
        if abs(ds) > args.tol or abs(de) > args.tol or len(got) < len(idxs):
            flag = '  <<<'
            bad.append((i + 1, ds, de, len(got), len(idxs), c['jp']))
        print(f'{i+1:2d} {c["start"]:7.2f} {sing_start:7.2f} {ds:+6.2f} '
              f'{c["end"]:7.2f} {sing_end:7.2f} {de:+6.2f} {len(got):3d}/{len(idxs):<3d} {c["jp"][:22]}{flag}')

    print(f'\n落差 >{args.tol}s 或有字沒對上的句子：{len(bad)} 句')
    for i, ds, de, got, want, jp in bad:
        print(f'  {i:2d} 起 {ds:+.2f}s 收 {de:+.2f}s 對上 {got}/{want} {jp[:30]}')


if __name__ == '__main__':
    main()

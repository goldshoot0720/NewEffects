#!/usr/bin/env python3
"""比對 asr-chunks.json 與歌詞，列出每句對不上的字，供 tools/patch-kaerou-asr.py 修正。"""
import json
import sys
import unicodedata

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import importlib.util
_spec = importlib.util.spec_from_file_location('build_fill', __file__.rsplit('/', 1)[0] + '/build-fill.py')
build_fill = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(build_fill)
load_asr, asr_chars, lyric_chars, align = (build_fill.load_asr, build_fill.asr_chars,
                                           build_fill.lyric_chars, build_fill.align)

ja = [l.rstrip('\n') for l in open('.zwork/kaerou/lyrics-ja.txt', encoding='utf-8') if l.strip()]
segments = load_asr('.zwork/kaerou/asr-chunks-flat.json')
a = asr_chars(segments)
l = lyric_chars(ja)
pairs = align(a, l)

per_line = {}
for k, (ch, li) in enumerate(l):
    per_line.setdefault(li, []).append(k)

anchors = {}
for ai, lj in pairs:
    anchors[lj] = (a[ai][1], a[ai][2])

print(f'ASR {len(a)} 字 / 歌詞 {len(l)} 字 / 對上 {len(anchors)}')
for li, line in enumerate(ja):
    idxs = per_line.get(li, [])
    got = [k for k in idxs if k in anchors]
    if len(got) == len(idxs):
        continue
    print(f'\n--- 第 {li+1} 句：{line}')
    print(f'    歌詞 {len(idxs)} 字，對上 {len(got)}')
    for k in idxs:
        ch = l[k][0]
        if k in anchors:
            print(f'      ✓ {ch} @{anchors[k][0]:.2f}-{anchors[k][1]:.2f}')
        else:
            print(f'      ✗ {ch}  (無對應)')

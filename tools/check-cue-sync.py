#!/usr/bin/env python3
"""比對雙語 SRT 的每一句與 ASR token 是否落在同一個時間窗內。

check-srt-timing.py 是以 ASR 段落對齊後比較起訖；這支工具改以「句框裡的
token 能不能依序組成歌詞的字」來判斷，也就是畫面上的那一句是不是當時正在唱
的那一句（專用於 whisper 逐 token 輸出的 asr-fixed.json）。

用法：
    python3 tools/check-cue-sync.py <srt> <asr-fixed.json> [--min 70]

ASR JSON 接受 tools/build-fill.py 的格式：[{start,end,text,words:[{w,s,e}]}]
或只有 {w,s,e} 的純 token 列表。

輸出：每句的起始、結束、命中率；命中率低於門檻的句子標成「偏低」。
"""
import argparse
import json
import unicodedata


def norm(text):
    out = []
    for c in unicodedata.normalize('NFKC', text):
        if c.isspace() or unicodedata.category(c)[0] in ('P', 'S'):
            continue
        if 'ァ' <= c <= 'ヺ':
            c = chr(ord(c) - 0x60)
        out.append(c.lower())
    return ''.join(out)


def to_seconds(stamp):
    h, m, rest = stamp.split(':')
    s, ms = rest.split(',')
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000


def tokens_of(path):
    data = json.load(open(path, encoding='utf-8'))
    if isinstance(data, dict):
        data = data.get('segments') or []
    out = []
    for row in data:
        words = row.get('words') or []
        if words:
            out.extend({'w': w['w'], 's': float(w['s']), 'e': float(w['e'])} for w in words)
        elif row.get('w'):
            out.append({'w': row['w'], 's': float(row['s']), 'e': float(row['e'])})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('srt')
    ap.add_argument('asr')
    ap.add_argument('--min', type=float, default=70.0)
    ap.add_argument('--pad', type=float, default=0.6, help='句框前後容許的秒數')
    args = ap.parse_args()

    words = tokens_of(args.asr)
    blocks = open(args.srt, encoding='utf-8').read().strip().split('\n\n')
    ok = 0
    for block in blocks:
        rows = block.strip().split('\n')
        idx, stamp, jp = int(rows[0]), rows[1], rows[2]
        start, end = [to_seconds(x) for x in stamp.split(' --> ')]
        spoken = norm(''.join(w['w'] for w in words if start - args.pad <= w['s'] <= end + args.pad))
        lyric = norm(jp)
        i = hit = 0
        for ch in lyric:
            j = spoken.find(ch, i)
            if j >= 0:
                hit += 1
                i = j + 1
        pct = hit / len(lyric) * 100 if lyric else 0
        flag = '' if pct >= args.min else '   <-- 偏低'
        print(f'{idx:>3} {start:7.2f} {end:7.2f} {pct:5.0f}%  {jp}{flag}')
        if pct >= args.min:
            ok += 1
    print(f'\n{ok}/{len(blocks)} 句在 {args.min:.0f}% 以上')
    return 0 if ok == len(blocks) else 1


if __name__ == '__main__':
    raise SystemExit(main())

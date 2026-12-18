#!/usr/bin/env python3
"""修正〈MIRROR〉整首 ASR 三處聽錯的字。

whisper-cli 整首跑的 DTW 對齊在副歌附近把相近音的字聽錯：

  ・128 秒附近「伸ばした手でそう手繰り寄せて」聽成「前に逃した手でそっと…」
  ・133 秒附近「無様な姿も惨めな心も」聽成「浮かばな姿も惨めな心も」
  ・148 秒附近「ないものねだりも」聽成「何もないので何もない」

所以用切窗重跑（tools/probe-window.mjs 124 142／144 158，提示詞帶該段歌詞）
的 token 取代這三段，其餘沿用整首 ASR。

用法：python3 tools/patch-mirror-asr.py
"""
import json
import os

WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.zwork/mirror')
ASR = os.path.join(WORK, 'asr-p2.json')
OUT = os.path.join(WORK, 'asr-fixed.json')

# (切窗檔, 取代的區間起, 取代的區間訖)
REGIONS = [
    ('win-124-142p.json', 127.5, 139.6),
    ('win-144-158p.json', 147.0, 153.5),
]


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def main():
    segs = load(ASR)
    tokens = [(s['words'][0]['w'], s['words'][0]['s'], s['words'][0]['e']) for s in segs]

    kept = []
    for (w, s, e) in tokens:
        if any(lo <= s < hi for (_, lo, hi) in REGIONS):
            continue
        kept.append((w, s, e))

    for name, lo, hi in REGIONS:
        path = os.path.join(WORK, name)
        if not os.path.exists(path):
            raise SystemExit(f'缺少切窗結果：{name}（先跑 tools/probe-window.mjs）')
        for w in load(path):
            if lo <= w['s'] < hi:
                kept.append((w['w'], w['s'], w['e']))

    merged = sorted(kept, key=lambda t: t[1])
    out = [{'start': s, 'end': e, 'text': w, 'words': [{'w': w, 's': s, 'e': e}]}
           for (w, s, e) in merged]
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ asr-fixed.json（{len(out)} tokens）')


if __name__ == '__main__':
    main()

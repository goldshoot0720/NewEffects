#!/usr/bin/env python3
"""修正《ガールフレンド（仮）》「楽しきトキメキ」的逐句時間窗，重算逐字填色與雙語 SRT。

用法：python3 tools/patch-tanoshiki-fill.py [slug ...]
輸入：.zwork/<slug>/fill-base.json（tools/build-fill.py 的原始輸出）
輸出：assets/ref/girlfriend/<slug>.json、subtitles/<slug>.srt
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEAD = 0.20
TAIL = 0.45

# 1 起算的行號 → [開始, 結束]（秒）。只列出需要修正的句子。
OVERRIDES = {
    'tanoshiki-tokimeki': {
        1: [1.00, 6.00], 2: [6.00, 13.90],
        11: [62.33, 67.45], 12: [67.48, 73.06],
        14: [78.28, 82.10], 15: [82.20, 86.60],
        16: [94.00, 97.00], 17: [97.00, 99.00], 18: [99.00, 104.00],
        19: [104.00, 110.00], 20: [110.00, 114.00], 21: [114.00, 120.00],
        22: [120.01, 124.90], 23: [125.01, 129.00], 24: [129.01, 135.12],
        25: [135.12, 140.00], 26: [140.00, 145.00], 27: [145.00, 151.00],
        28: [151.00, 158.00], 29: [158.00, 166.00], 30: [166.00, 171.00],
        34: [182.64, 187.40], 35: [187.45, 193.00], 36: [193.03, 195.95],
        37: [196.00, 202.00], 38: [203.00, 210.50],
    },
}


def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def patch(slug):
    base_path = os.path.join(ROOT, '.zwork', slug, 'fill-base.json')
    if not os.path.exists(base_path):
        print(f'跳過 {slug}：找不到 {base_path}')
        return
    data = json.load(open(base_path, encoding='utf-8'))
    zh = [l.rstrip('\n') for l in open(os.path.join(ROOT, f'assets/ref/girlfriend/{slug}-lyrics-zh.txt'), encoding='utf-8') if l.strip()]
    lines = data['lines']
    assert len(lines) == len(zh), (slug, len(lines), len(zh))
    overrides = OVERRIDES.get(slug, {})

    prev_end = 0.0
    for line in lines:
        n = line['i'] + 1
        if n in overrides:
            s, e = overrides[n]
            # 逐字平均分配，讓填色與句框一致且單調
            k = len(line['t'])
            span = max(0.05, (e - s) / max(1, k))
            line['t'] = [[round(s + span * i, 3), round(s + span * (i + 1), 3)] for i in range(k)]
        s = line['t'][0][0] if line['t'] else line['start']
        e = line['t'][-1][1] if line['t'] else line['end']
        # 保證不與前一句重疊
        if s < prev_end:
            shift = prev_end - s
            s = prev_end
            line['t'] = [[round(a + shift, 3), round(b + shift, 3)] for a, b in line['t']]
            e = max(e, line['t'][-1][1])
        if e <= s:
            e = s + 0.4
            line['t'] = [[round(s, 3), round(e, 3)]]
        line['start'], line['end'] = round(s, 3), round(e, 3)
        prev_end = e

    fill_path = os.path.join(ROOT, f'assets/ref/girlfriend/{slug}.json')
    with open(fill_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')

    srt_path = os.path.join(ROOT, f'subtitles/{slug}.srt')
    with open(srt_path, 'w', encoding='utf-8') as f:
        prev_srt_end = 0.0
        for i, d in enumerate(lines):
            start = max(prev_srt_end, d['start'] - LEAD)
            nxt = lines[i + 1]['start'] if i + 1 < len(lines) else d['end'] + 1.0
            end = min(nxt - 0.05, d['end'] + TAIL)
            if end <= start + 0.3:
                end = start + 0.9
            prev_srt_end = end
            f.write(f'{i + 1}\n{ts(start)} --> {ts(end)}\n{d["jp"]}\n{zh[i]}\n\n')

    print(f'{slug}: {len(lines)} 句 → {fill_path} / {srt_path}')
    for d in lines:
        print(f"{d['i'] + 1:3d} {d['start']:7.2f} {d['end']:7.2f}  {d['jp']}")


if __name__ == '__main__':
    slugs = sys.argv[1:] or ['tanoshiki-tokimeki']
    for slug in slugs:
        patch(slug)

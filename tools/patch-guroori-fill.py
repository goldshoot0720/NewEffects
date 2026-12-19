#!/usr/bin/env python3
"""修正《ミルキィホームズ》「ぐろーりーぐろーいん☆DAYS」的逐句時間窗，重算逐字填色與雙語 SRT。

用法：python3 tools/patch-guroori-fill.py [slug ...]
輸入：.zwork/<slug>/fill-base.json（tools/build-fill.py 的原始輸出）
輸出：assets/ref/milky/<slug>.json、subtitles/<slug>.srt
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEAD = 0.20
TAIL = 0.45

# 1 起算的行號 → [開始, 結束]（秒）。只列出需要修正的句子。
OVERRIDES = {
    'guroori-gurooin-days': {
        1: [1.00, 6.30], 2: [6.30, 9.40], 3: [9.40, 12.70],
        4: [22.20, 27.00], 5: [27.00, 32.37], 6: [32.62, 37.68],
        7: [37.68, 42.38], 8: [42.82, 48.82], 9: [48.82, 54.19],
        10: [54.21, 58.00], 11: [58.35, 60.80], 12: [60.90, 65.74],
        13: [66.03, 71.50], 14: [71.49, 75.60], 15: [87.20, 92.60],
        16: [92.60, 97.20], 17: [97.20, 103.42], 18: [103.42, 108.10],
        19: [108.10, 114.18], 20: [114.19, 119.88], 21: [119.89, 123.46],
        22: [123.47, 125.90], 23: [126.07, 131.18], 24: [131.18, 136.80],
        25: [136.80, 140.32], 26: [165.01, 171.60], 27: [171.61, 174.37],
        28: [176.00, 178.60], 29: [178.60, 182.12], 30: [182.15, 187.12],
        31: [187.12, 192.90], 32: [192.91, 198.10], 33: [198.11, 202.40],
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
    zh = [l.rstrip('\n') for l in open(os.path.join(ROOT, f'assets/ref/milky/{slug}-zh.txt'), encoding='utf-8') if l.strip()]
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

    fill_path = os.path.join(ROOT, f'assets/ref/milky/{slug}.json')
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
    slugs = sys.argv[1:] or ['guroori-gurooin-days']
    for slug in slugs:
        patch(slug)

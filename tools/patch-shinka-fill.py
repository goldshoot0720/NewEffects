#!/usr/bin/env python3
"""修正《ガールフレンド（仮）》「進化系Girl」的逐句時間窗，重算逐字填色與雙語 SRT。

用法：python3 tools/patch-shinka-fill.py [slug ...]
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
    'shinka-kei-girl': {
        1: [0.10, 4.95], 2: [5.00, 6.50], 3: [6.50, 9.50], 4: [9.87, 12.00],
        5: [12.00, 14.50], 6: [14.50, 16.20],
        11: [54.01, 59.85], 12: [59.90, 62.00], 13: [62.00, 63.05], 14: [63.05, 66.00],
        21: [81.61, 84.60], 22: [84.60, 87.40], 23: [87.40, 89.90], 24: [89.90, 91.11],
        30: [127.50, 129.70], 31: [129.70, 131.55], 32: [131.55, 133.80],
        35: [140.20, 142.60], 36: [142.65, 145.69],
        39: [152.53, 154.80], 40: [154.83, 157.30], 41: [157.30, 159.30],
        42: [179.50, 188.80], 43: [188.80, 194.22], 44: [194.23, 200.05],
        45: [200.05, 204.00],
        48: [210.01, 212.00], 49: [212.00, 216.00], 54: [226.62, 228.80],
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
    slugs = sys.argv[1:] or ['shinka-kei-girl']
    for slug in slugs:
        patch(slug)

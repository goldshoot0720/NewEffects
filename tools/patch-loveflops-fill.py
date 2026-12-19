#!/usr/bin/env python3
"""修正 Love Flops 四首歌的逐句時間窗，重算逐字填色與雙語 SRT。

用法：python3 tools/patch-loveflops-fill.py [slug ...]
輸入：.zwork/<slug>/fill-base.json（tools/build-fill.py 的原始輸出）
輸出：assets/ref/loveflops/<slug>.json、subtitles/<slug>.srt
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEAD = 0.20
TAIL = 0.45

# 1 起算的行號 → [開始, 結束]（秒）。只列出需要修正的句子。
OVERRIDES = {
    'love-reason-why': {
        1: [4.76, 6.02], 2: [6.02, 9.82], 3: [9.82, 16.42], 4: [16.42, 18.44],
        5: [18.44, 20.74], 6: [20.74, 24.99], 7: [24.99, 26.05], 8: [26.05, 28.15],
        9: [28.15, 32.40], 10: [32.40, 34.38], 11: [34.38, 35.70], 12: [35.70, 37.99],
        13: [37.99, 41.00], 14: [41.00, 44.54], 15: [44.54, 50.06],
        19: [54.52, 56.27], 23: [67.10, 68.48],
        28: [96.30, 98.00], 29: [98.00, 100.00], 30: [100.00, 104.00],
        31: [104.00, 106.00], 32: [106.00, 108.00], 33: [108.00, 110.00],
        34: [110.00, 112.00], 35: [112.00, 116.00], 36: [116.00, 122.82],
        37: [122.82, 124.54], 38: [124.54, 128.50], 39: [128.50, 129.69],
        40: [129.69, 130.74], 41: [130.74, 132.57], 42: [132.57, 135.77],
        43: [135.77, 139.31], 44: [139.31, 143.33], 45: [143.33, 144.77],
        46: [144.77, 146.51], 47: [146.51, 149.79], 48: [149.79, 154.10],
        49: [154.10, 158.00],
        50: [172.00, 174.97], 51: [174.97, 180.01], 52: [180.01, 185.00],
        53: [185.00, 189.30], 54: [189.30, 191.80], 55: [191.80, 192.90],
        56: [192.90, 194.70], 57: [194.70, 197.90], 58: [197.90, 201.32],
        59: [201.32, 205.41], 60: [205.41, 206.91], 61: [206.91, 208.53],
        62: [208.53, 211.99], 63: [211.99, 217.08], 64: [217.08, 219.72],
        65: [219.72, 222.22],
    },
    'flop-around': {
        4: [10.00, 13.50], 5: [18.00, 21.00],
        12: [40.82, 43.31], 13: [43.31, 46.49],
        18: [63.27, 74.30], 19: [74.30, 77.74],
        23: [92.46, 94.70], 24: [94.70, 98.00],
        35: [131.12, 138.20], 36: [138.20, 148.34], 37: [148.34, 151.00],
        38: [151.00, 153.64], 39: [153.64, 157.17], 40: [157.17, 160.00],
        46: [189.07, 194.01], 47: [194.01, 197.68], 48: [197.68, 200.41],
        50: [206.02, 213.50], 51: [215.38, 219.80], 52: [219.80, 223.50],
        53: [223.50, 226.08], 54: [226.08, 230.50],
    },
    'lost-in-the-white': {
        12: [67.78, 73.00], 13: [73.00, 80.01], 14: [80.01, 88.58],
        15: [89.00, 97.60], 16: [98.80, 110.00],
        32: [223.00, 228.76],
        34: [234.66, 235.90], 35: [235.90, 240.52],
        39: [273.00, 278.70], 40: [278.70, 285.30],
    },
    'with-you': {
        1: [12.22, 22.00], 2: [22.52, 29.49], 3: [30.16, 35.48], 4: [36.08, 40.38],
        5: [41.31, 44.07], 6: [44.56, 49.50], 7: [50.77, 58.48], 8: [59.60, 66.22],
        9: [67.02, 75.06], 10: [75.06, 81.52], 11: [82.03, 88.86], 12: [89.60, 92.55],
        13: [92.60, 99.40], 14: [111.40, 117.40], 15: [117.45, 122.25],
        16: [122.25, 125.39], 17: [125.39, 129.57], 18: [129.57, 140.51],
        19: [140.51, 148.17], 20: [178.50, 185.00], 21: [185.00, 191.60],
        22: [192.00, 197.40], 23: [197.48, 207.00], 24: [208.01, 214.01],
        25: [214.01, 220.04], 26: [220.04, 226.60], 27: [227.04, 229.50],
        28: [230.04, 236.50],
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
    zh = [l.rstrip('\n') for l in open(os.path.join(ROOT, f'assets/ref/loveflops/{slug}-lyrics-zh.txt'), encoding='utf-8') if l.strip()]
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

    fill_path = os.path.join(ROOT, f'assets/ref/loveflops/{slug}.json')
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
    slugs = sys.argv[1:] or ['love-reason-why', 'flop-around', 'lost-in-the-white', 'with-you']
    for slug in slugs:
        patch(slug)

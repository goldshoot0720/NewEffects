#!/usr/bin/env python3
"""把逐字中位數（tools/consensus-rirura-riruha.py）修成可以直接對到歌詞的時間軸。

whisper 在搖滾副歌會把英文的「REAL LIFE / REAL HEART」聽成日文的リルマ／リルハ，
長音符「ー」與「こころ」也常常對不上；這裡用逐段重測（tools/probe-rirura-riruha-lines.mjs）
的結果補回那些字，並把少數互相重疊的字格修成單調遞增。

輸入：
  .zwork/rirura-riruha/asr-consensus.json   逐字中位數（少數字缺漏）
  .zwork/rirura-riruha/fill.json            句子清單（決定字的順序）
輸出：
  .zwork/rirura-riruha/asr-final.json       每列一個歌詞字，build-fill.py 可直接對齊

用法：/usr/bin/python3 tools/patch-rirura-riruha-fill.py
"""
import json
import os
import unicodedata

WORK = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.zwork/rirura-riruha')


def skippable(c):
    return c.isspace() or unicodedata.category(c)[0] in ('P', 'S')


def norm(c):
    n = unicodedata.normalize('NFKC', c)
    c = n if len(n) == 1 else unicodedata.normalize('NFC', c)
    if 'ァ' <= c <= 'ヺ':
        c = chr(ord(c) - 0x60)
    return c


def spread(start, end, count):
    """把 [start, end] 均分成 count 段。"""
    step = (end - start) / count
    return [(round(start + step * i, 3), round(start + step * (i + 1), 3)) for i in range(count)]


# (行號 0 起算, 字序 0 起算, 起, 訖)　手動校正的字
OVERRIDES = {
    # 第二段主歌的「私のお守り」三個視窗各說各話，取中間值後排成單調
    (15, 0): (123.00, 123.30), (15, 1): (123.30, 123.90), (15, 2): (123.90, 124.45),
    (15, 3): (124.45, 125.05), (15, 4): (125.05, 125.65),
    # 「お花 マーガレット」的長音符在「ま」與「が」之間
    (1, 2): (17.76, 18.10), (1, 3): (18.10, 18.44),
    # 「とまどいが 訪れる」兩個視窗差了一拍
    (4, 3): (42.59, 43.10), (4, 4): (43.10, 43.60),
    # 「あなた次第で」
    (12, 2): (90.34, 91.20), (12, 5): (92.99, 93.70),
    # 副歌一的英文：REAL LIFE 94.20–97.27、REAL HEART 101.44–104.33
    (13, 0): (94.20, 94.58), (13, 1): (94.58, 94.96), (13, 2): (94.96, 95.35),
    (13, 3): (95.35, 95.73), (13, 4): (95.73, 96.11), (13, 5): (96.11, 96.31),
    (13, 6): (96.31, 96.69), (13, 7): (96.69, 97.27),
    (14, 0): (101.44, 101.76), (14, 1): (101.76, 102.08), (14, 2): (102.08, 102.40),
    (14, 3): (102.40, 102.72), (14, 4): (102.72, 103.04), (14, 5): (103.04, 103.37),
    (14, 6): (103.37, 103.69), (14, 7): (103.69, 104.01), (14, 8): (104.01, 104.33),
    (14, 9): (104.33, 105.30), (14, 10): (105.30, 106.10), (14, 11): (106.10, 106.80),
    (14, 12): (106.80, 107.55), (14, 13): (107.55, 108.30),
    # 「私の支え」與「こころが 強くなる」在兩個視窗裡互相蓋住
    (19, 0): (138.96, 139.60), (19, 1): (139.60, 140.10),
    (19, 2): (140.10, 140.80), (19, 3): (140.80, 141.50),
    (20, 0): (141.50, 141.90), (20, 1): (141.90, 142.30), (20, 2): (142.30, 142.73),
    # 第二段副歌的「今できるでしょう？」
    (23, 0): (162.60, 163.20), (23, 1): (163.20, 163.80), (23, 2): (163.80, 164.40),
    (23, 3): (164.40, 165.00), (23, 4): (165.00, 165.60), (23, 5): (165.60, 166.30),
    (23, 6): (166.30, 166.80), (23, 7): (166.80, 167.40),
    # 副歌二的英文：REAL LIFE 181.50–184.47、REAL HEART 188.50–193.54
    (26, 0): (181.50, 181.87), (26, 1): (181.87, 182.24), (26, 2): (182.24, 182.61),
    (26, 3): (182.61, 182.98), (26, 4): (182.98, 183.35), (26, 5): (183.35, 183.61),
    (26, 6): (183.61, 183.98), (26, 7): (183.98, 184.47),
    (27, 0): (188.50, 189.06), (27, 1): (189.06, 189.62), (27, 2): (189.62, 190.18),
    (27, 3): (190.18, 190.74), (27, 4): (190.74, 191.30), (27, 5): (191.30, 191.86),
    (27, 6): (191.86, 192.42), (27, 7): (192.42, 192.98), (27, 8): (192.98, 193.54),
    (27, 9): (193.54, 194.45), (27, 10): (194.45, 195.30), (27, 11): (195.30, 196.15),
    (27, 12): (196.15, 197.02), (27, 13): (197.02, 197.92),
}


def main():
    fill = json.load(open(os.path.join(WORK, 'fill.json'), encoding='utf-8'))
    cons = json.load(open(os.path.join(WORK, 'asr-consensus.json'), encoding='utf-8'))
    rows = []
    ci = 0
    for li, line in enumerate(fill['lines']):
        chars = [norm(c) for c in line['jp'] if not skippable(c)]
        for xi, ch in enumerate(chars):
            matched = ci < len(cons) and cons[ci]['text'] == ch
            if (li, xi) in OVERRIDES:
                s, e = OVERRIDES[(li, xi)]
            elif matched:
                s, e = cons[ci]['start'], cons[ci]['end']
            else:
                raise SystemExit(f'第 {li + 1} 句第 {xi + 1} 字「{ch}」對不上中位數')
            # 手動校正的字若在中位數裡有對應就一起吃掉，避免游標錯位
            if matched:
                ci += 1
            rows.append({'start': round(s, 3), 'end': round(e, 3), 'text': ch,
                         'words': [{'w': ch, 's': round(s, 3), 'e': round(e, 3)}]})

    # 逐句檢查：字格必須單調、句框不能互相重疊
    problems = []
    for li, line in enumerate(fill['lines']):
        chars = [norm(c) for c in line['jp'] if not skippable(c)]
        base = len(rows) - sum(1 for l2 in fill['lines'][:li + 1]
                               for c in l2['jp'] if not skippable(c))
        for xi in range(len(chars) - 1):
            a = rows[base + xi]
            b = rows[base + xi + 1]
            if b['start'] < a['start'] - 0.001 or b['end'] < b['start'] - 0.001:
                problems.append(f'第 {li + 1} 句第 {xi + 2} 格不單調：{a} → {b}')
    for li in range(len(fill['lines']) - 1):
        a = rows[sum(len([c for c in l["jp"] if not skippable(c)]) for l in fill['lines'][:li + 1]) - 1]
        b = rows[sum(len([c for c in l["jp"] if not skippable(c)]) for l in fill['lines'][:li + 2]) - 1]
        if b['start'] < a['end'] - 0.001:
            problems.append(f'第 {li + 1} 句與第 {li + 2} 句重疊：{a["end"]:.2f} > {b["start"]:.2f}')

    for p in problems:
        print('  !', p)
    print(f'{len(rows)} 字；{len(problems)} 個問題')

    with open(os.path.join(WORK, 'asr-final.json'), 'w', encoding='utf-8') as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
    print('→ .zwork/rirura-riruha/asr-final.json')


if __name__ == '__main__':
    main()

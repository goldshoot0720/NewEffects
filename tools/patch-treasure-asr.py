#!/usr/bin/env python3
"""修正〈Treasure Chest〉整首 ASR 的聽錯字。

整首跑的 DTW 對齊把三處都聽錯了：

  ・副歌最後的「MOVE ON！」聽成「手を」（第 1 遍）與「目を」（最後一遍）
  ・橋段開頭「水溜まりに 映り込んだ」聽成「まったまりに 移り込んだ」
  ・最後一遍副歌的「宝物は 今 そばで笑うキミだ」整段聽成「宝物は 今 止まって笑う君だ」

所以用切窗重跑（tools/probe-window.mjs，提示詞帶該段歌詞）的 token 取代這些區間；
最後一遍副歌的「手を」是 MOVE ON！ 的誤聽，直接改成 MOVE／ON。

用法：python3 tools/patch-treasure-asr.py
"""
import json
import os

WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.zwork/treasure')
ASR = os.path.join(WORK, 'asr.json')
OUT = os.path.join(WORK, 'asr-fixed.json')

# (切窗檔, 取代區間起, 取代區間訖)
REGIONS = [
    ('win-80-92p.json', 84.0, 86.2),     # 第 1 遍副歌的 MOVE ON！
    ('win-72-81p.json', 73.0, 80.2),     # 第 1 遍副歌的「宝物は 今 そばで笑うキミだ」
    ('win-128-146p.json', 133.4, 136.3),  # 第 2 遍副歌的 GOES ON！
    ('win-128-146p.json', 136.2, 139.0),  # 水溜まりに 映り込んだ
    ('win-208-232p.json', 210.0, 217.3),  # 宝物は 今 そばで笑うキミだ
    ('win-219-227p.json', 219.2, 220.4),  # こんな風に僕ら（整首聽成「こんなふうに」）
    ('win-219-227p.json', 220.4, 223.1),  # 最後一遍副歌的 MOVE ON！
]
# 聽錯的英文字：整首都唱 MOVE ON！
# 「ピュアな本音(ひかり)」的「本音」整首被聽成「光」
RELABEL = {'手': 'MOVE', '目': 'MOVE', '光': '本音'}


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def main():
    segs = load(ASR)
    tokens = [(s['words'][0]['w'], s['words'][0]['s'], s['words'][0]['e']) for s in segs]

    kept = [t for t in tokens
            if not any(lo <= t[1] < hi for (_, lo, hi) in REGIONS)]

    for name, lo, hi in REGIONS:
        path = os.path.join(WORK, name)
        if not os.path.exists(path):
            raise SystemExit(f'缺少切窗結果：{name}（先跑 tools/probe-window.mjs）')
        for w in load(path):
            if lo <= w['s'] < hi:
                text = w['w']
                kept.append((RELABEL.get(text, text), w['s'], w['e']))

    merged = sorted(kept, key=lambda t: t[1])
    out = [{'start': s, 'end': e, 'text': w, 'words': [{'w': w, 's': s, 'e': e}]}
           for (w, s, e) in merged]
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ asr-fixed.json（{len(out)} tokens）')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""修正〈Tapestry〉整首 ASR 的前奏幻聽。

whisper-cli 整首跑一次時，0–18 秒的器樂被幻聽成「作詞・作曲・編曲　初音ミク」
這種標題卡，把真正唱到的頭兩句蓋掉；同時第 3 句的起唱時間也整段偏移。
這裡用切窗重跑（tools/probe-window.mjs 0 34，提示詞帶第 1–4 句）
的 token 取代前 33.5 秒，其餘沿用整首 ASR。

用法：python3 tools/patch-tapestry-asr.py
"""
import json
import os

WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.zwork/tapestry')
ASR = os.path.join(WORK, 'asr.json')
WINDOW = os.path.join(WORK, 'win-0-34p.json')
OUT = os.path.join(WORK, 'asr-fixed.json')

CUT = 33.5          # 整首 ASR 在這秒之後的 token 仍然可靠
WIN_FROM = 18.0    # 切窗結果從真正起唱的位置開始


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def main():
    segs = load(ASR)
    window = load(WINDOW)

    tokens = []
    for s in segs:
        w = s['words'][0]
        tokens.append((w['w'], w['s'], w['e']))

    patched = [t for t in tokens if t[1] >= CUT]
    head = [(w['w'], w['s'], w['e']) for w in window
            if WIN_FROM <= w['s'] < CUT]
    merged = sorted(head + patched, key=lambda t: t[1])

    out = [{'start': s, 'end': e, 'text': w, 'words': [{'w': w, 's': s, 'e': e}]}
           for (w, s, e) in merged]
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ asr-fixed.json（{len(out)} tokens，頭 {len(head)} 個來自切窗）')


if __name__ == '__main__':
    main()

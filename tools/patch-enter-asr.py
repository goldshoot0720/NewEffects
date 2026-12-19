#!/usr/bin/env python3
"""修正〈Enter〉整首 ASR 的幻聽迴圈與聽錯的字。

whisper-cli 整首跑的 DTW 對齊有三種問題：

  ・139–151 秒：模型在尾聲前陷入「It's not the limit」的迴圈幻聽，
    把〈朽ちることなく輝け〉到〈導き出してきた答え〉四句的時間整段吃掉。
    這裡用切窗重跑（tools/probe-enter-windows.mjs 134 154 prompt 43-46）
    的 token 取代該區間。
  ・副歌第一句把 alone 聽成「a lonely」、light 聽成 night、
    a way 聽成 the way，四段副歌都有同樣的問題。
  ・「世界の果はてへ」只聽到「世界の果て」，漏掉 は 與 へ。

所以先換掉幻聽區間，再修正聽錯的字（時間不變），漏掉的字則按同一個
token 的時間長度攤開。

用法：python3 tools/patch-enter-asr.py
"""
import json
import os

WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.zwork/enter')
ASR = os.path.join(WORK, 'asr.json')
WINDOW = os.path.join(WORK, 'win-134-154p.json')
OUT = os.path.join(WORK, 'asr-fixed.json')

# 幻聽區間：整首 ASR 在這段是「It's not the limit」迴圈，要換成切窗結果
HALLUC_FROM, HALLUC_TO = 139.0, 151.0


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def to_segments(tokens):
    return [{'start': s, 'end': e, 'text': w, 'words': [{'w': w, 's': s, 'e': e}]}
            for (w, s, e) in tokens]


def main():
    segs = load(ASR)
    tokens = [(s['words'][0]['w'], s['words'][0]['s'], s['words'][0]['e']) for s in segs]

    # ---- 1. 換掉幻聽區間 -----------------------------------------------------
    win = load(WINDOW)
    win_tokens = []
    for w in win:
        if not (HALLUC_FROM <= w['s'] < HALLUC_TO):
            continue
        text = w['w']
        if text == 'little':
            # 「ありのままで」被聽成 little mind まで：把 little 攤成 あ り の，
            # 刪掉 mind，剩下 的 まで 照原樣。
            span = w['e'] - w['s']
            win_tokens += [('あ', w['s'], w['s'] + span / 3),
                           ('り', w['s'] + span / 3, w['s'] + span * 2 / 3),
                           ('の', w['s'] + span * 2 / 3, w['e'])]
        elif text == 'mind':
            continue
        elif text == 'まで':
            win_tokens += [('ま', w['s'], (w['s'] + w['e']) / 2),
                           ('で', (w['s'] + w['e']) / 2, w['e'])]
        else:
            win_tokens.append((text, w['s'], w['e']))

    out_tokens = []
    for (w, s, e) in tokens:
        if HALLUC_FROM <= s < HALLUC_TO:
            continue
        out_tokens.append((w, s, e))
    # 依時間排序後，把切窗 token 插回它在的位置
    win_tokens.sort(key=lambda x: x[1])
    merged = sorted(out_tokens + win_tokens, key=lambda x: x[1])

    # ---- 2. 副歌的英文誤聽 ----------------------------------------------------
    fixed = []
    for i, (w, s, e) in enumerate(merged):
        nxt = merged[i + 1][0] if i + 1 < len(merged) else ''
        if w == 'lonely':
            w = 'alone'
        elif w == 'night':
            w = 'light'
        elif w == 'the' and nxt == 'way':
            w = 'a'
        fixed.append((w, s, e))

    # ---- 3. 「世界の果はてへ」漏掉的 は 與 へ ---------------------------------
    out = []
    for i, (w, s, e) in enumerate(fixed):
        nxt = fixed[i + 1][0] if i + 1 < len(fixed) else ''
        if w == 'て' and nxt == 'There':
            # 世界の果 | て (There…)：把 て 攤成 は て へ
            span = e - s
            out += [('は', s, s + span / 3), ('て', s + span / 3, s + span * 2 / 3),
                    ('へ', s + span * 2 / 3, e)]
        else:
            out.append((w, s, e))

    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(to_segments(out), f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ {os.path.relpath(OUT, os.path.join(WORK, "..", ".."))}（{len(out)} tokens）')


if __name__ == '__main__':
    main()

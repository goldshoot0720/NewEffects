#!/usr/bin/env python3
"""修正整首 ASR 裡被 whisper 聽錯的字，時間戳維持不變。

whisper-cli 對唱歌的辨識本來就零散，這裡只改「聽起來不像歌詞」的地方：
  ・整首帶歌詞提示詞跑，結尾副歌的 "Hold me tight" 被誤聽成 "Fly with me"
    （另外用 176–236 秒的切窗（帶／不帶提示詞各一次）交叉確認過）。
  ・"ら""彼方""ジュヴナイル""ふたり" 等詞被聽成同音或近音的字。

用法：python3 tools/patch-natsu-asr.py
"""
import json
import os

WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.zwork/natsu')

src = json.load(open(os.path.join(WORK, 'asr.json'), encoding='utf-8'))
words = [dict(w['words'][0]) for w in src]

# (起, 訖) → 新 token 文字與時間。時間沿用被替換掉的那幾個 token 的範圍。
FIXES = [
    # 8月の風を　両手で抱きしめたら：最后的「ら」被聽成「な」
    ((29.60, 29.90), [('ら', 29.60, 29.90)]),
    # 輝く銀色のセスナは　ふたりを乗せ：「二人」「乗せて」→「ふたり」「乗せ」
    ((38.90, 41.87), [('ふたり', 38.90, 40.00), ('乗せ', 41.13, 41.87)]),
    # ほら蜃気楼の彼方に消えてく：「あなた」→「彼方」
    ((60.53, 61.22), [('彼方', 60.53, 61.22)]),
    # 心の中のジュヴナイル：「十分がいる」→「ジュヴナイル」
    ((127.80, 128.80), [('ジュヴナイル', 127.80, 128.80)]),
    # 飛びたつの　ふたりのサヴァンナへ：「二人」→「ふたり」
    ((188.80, 189.46), [('ふたり', 188.80, 189.46)]),
    # 結尾副歌：「Hold me tight darling」被誤聽成「Fly with me, darling」
    ((179.80, 181.80), [('Hold', 179.80, 180.30), ('me', 180.30, 180.45),
                        ('tight', 180.45, 180.60), (',', 180.60, 180.80),
                        ('darling', 180.80, 181.80)]),
    ((192.80, 194.80), [('Hold', 192.80, 193.30), ('me', 193.30, 193.45),
                        ('tight', 193.45, 193.60), (',', 193.60, 193.80),
                        ('darling', 193.80, 194.80)]),
]

out = []
i = 0
while i < len(words):
    w = words[i]
    hit = None
    for (lo, hi), repl in FIXES:
        if lo - 0.05 <= w['s'] <= hi + 0.05:
            hit = (lo, hi, repl)
            break
    if hit:
        lo, hi, repl = hit
        out.extend({'w': t, 's': s, 'e': e} for t, s, e in repl)
        # 跳過被這條修正涵蓋掉的後續 token
        while i < len(words) and words[i]['s'] <= hi + 0.05:
            i += 1
        continue
    out.append({'w': w['w'], 's': w['s'], 'e': w['e']})
    i += 1

# 單調化：whisper 的 DTW 偶爾會給出倒退的時間戳，這裡夾住避免對齊時錯位。
for i, w in enumerate(out):
    if w['e'] < w['s']:
        w['e'] = w['s']
    if i and w['s'] < out[i - 1]['s']:
        w['s'] = out[i - 1]['s']
        w['e'] = max(w['e'], w['s'])

rows = [{'start': w['s'], 'end': w['e'], 'text': w['w'], 'words': [w]} for w in out]
json.dump(rows, open(os.path.join(WORK, 'asr-fixed.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
print(f'{len(out)} tokens → asr-fixed.json')
for w in out:
    if w['w'] in ('Hold', 'tight', '彼方', 'ジュヴナイル', 'ふたり', '乗せ', 'ら'):
        print(f"  {w['s']:7.2f} {w['w']}")

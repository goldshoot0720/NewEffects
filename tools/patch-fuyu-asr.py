#!/usr/bin/env python3
"""把「冬がくれた予感」兩份 whisper 結果合併成一份乾淨的詞級時間戳。

兩次轉錄各有缺點：
  ・整首一次轉錄（asr.json）：0–62 秒卡在「作詞／作曲／編曲／初音ミク」的幻聽迴圈，
    62 秒之後才正常對到歌詞。
  ・12 秒分段轉錄（asr-chunks.json）：開頭 0–62 秒正確，但 64–76、112–124、
    136–148、216–252 秒又掉進幻聽或漏掉整段。

所以這裡以整首那次的 token 為底（62 秒之後最可靠），把 0–62 秒換成分段那次的
token，再修掉兩邊都聽錯的字，最後丟掉純幻聽的 token（沒有歌詞字可對上的那些）。

輸出格式同 tools/build-fill.py 吃得下的 faster-whisper 詞級 JSON：
  [{"start":..,"end":..,"text":..,"words":[{"w":..,"s":..,"e":..}]}]
"""
import json
import os

WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.zwork', 'fuyu')

full = json.load(open(os.path.join(WORK, 'asr.json'), encoding='utf-8'))
chunks = json.load(open(os.path.join(WORK, 'asr-chunks.json'), encoding='utf-8'))['words']

full_words = [dict(w['words'][0]) for w in full]
chunk_words = [dict(w) for w in chunks]

# 0–62 秒用分段那次，62 秒以後用整首那次。
SWAP_FROM = 62.0

merged = []
for w in chunk_words:
    if w['s'] < SWAP_FROM:
        merged.append(w)
for w in full_words:
    if w['s'] >= SWAP_FROM:
        merged.append(w)
merged.sort(key=lambda w: w['s'])

# 幻聽 token：whisper 在純器樂段落會聽成「ご視聴ありがとうございました」或
# 「作詞・作曲・編曲・初音ミク」，在片尾也會聽成「聆聽了謝謝」。
DROP = [
    # 開頭 0–4.5 秒的「ご視聴ありがとうございました」與 10–13 秒的「フ ァ ン」
    ((0.0, 4.6), None),
    ((9.8, 13.0), None),
    # 210 秒「오ー！」迴圈（整首轉錄）
    ((210.6, 212.0), None),
    # 240–243 秒「え？おー！」迴圈（整首轉錄）
    ((239.7, 243.7), None),
    # 311.5 秒後的「ご視聴ありがとうございました」幻聽（整首轉錄）
    ((311.5, 333.5), None),
]

# 聽錯的字：(時間, 原本聽到的字) → 正確文字（時間不變）。
# 時間用「原本 token 的時間 ±0.3 秒」比對，避免浮點尾數對不上。
REPLACE = [
    # 「窓にきらめく飾りが落ちて」：「窓」被聽成「間」、「きら」被聽成「煌」
    (135.9, '間', '窓'),
    (138.5, '煌', 'きら'),
    # 「駆け出したら」：「出」被聽成「足」（兩處；足音那幾個不動）
    (248.4, '足', '出'),
    (272.0, '足', '出'),
    # 「寄りそって歩いてみたいこの気持ち」：「みたい」被聽成「見たい」
    (305.1, '見', 'み'),
    # 「おんなじ気持ちで駆けてくる」：「おんなじ」被聽成「同じ」
    (307.4, '同', 'おんなじ'),
]

# 漏掉的字：插回正確的位置。
INSERT = [
    # 「熱くなるほっぺたと胸の鼓動が」漏了一個「な」
    (258.3, 'な', 258.3, 258.7),
    # 「おんなじ気持ちで駆けてくる」漏了一個「て」
    (310.6, 'て', 310.6, 310.9),
]

out = []
for w in merged:
    dropped = False
    for (lo, hi), _ in DROP:
        if lo <= w['s'] <= hi:
            dropped = True
            break
    if dropped:
        continue
    for at, old, new in REPLACE:
        if abs(w['s'] - at) <= 0.3 and w['w'] == old:
            w = dict(w, w=new)
            break
    out.append(w)

for at, text, s, e in INSERT:
    out.append({'w': text, 's': s, 'e': e})
out.sort(key=lambda w: w['s'])

# 單調化：whisper 的 DTW 偶爾會給出倒退的時間戳
for i, w in enumerate(out):
    if w['e'] < w['s']:
        w['e'] = w['s']
    if i and w['s'] < out[i - 1]['s']:
        w['s'] = out[i - 1]['s']
        w['e'] = max(w['e'], w['s'])

rows = [{'start': w['s'], 'end': w['e'], 'text': w['w'], 'words': [w]} for w in out]
out_path = os.path.join(WORK, 'asr-fixed.json')
with open(out_path, 'w', encoding='utf-8') as f:
    json.dump(rows, f, ensure_ascii=False, indent=1)

print(f'{len(rows)} tokens → {out_path}')
print(' '.join(f"{w['s']:.1f}:{w['w']}" for w in out))

#!/usr/bin/env python3
"""把〈カントリー・ロード covered by 午前二時のねむ〉的 ASR 結果修成可對齊的版本。

whisper-cli 對這首歌會出三種問題，都用整首重跑（帶歌詞提示詞／不帶）與 30 秒視窗
交叉比對後人工修正：

  1. 副歌那句「Country road」是用英文唱的，歌詞是「カントリー・ロード」��日文，
     文字對不上，整句會被當成沒有對上任何字的句子而落在前後兩句之間。
     → 把每一段英文 hook 換成八個片假名（カ ン ト リ ー ロ ー ド），
       時間平均分配在那一段英文的起訖之間。
  2. 79–85 秒的 hook 之後，whisper 多聽出一段 85.12–89.00 的「Country road」
     （MV 在 86、88 秒都沒有歌詞卡，證明那段沒有唱）。
     → 刪掉。
  3. 137–152 秒是 hook 的器樂反覆，MV 只有在 138.5 秒亮出「カントリー・ロード」，
     也就是只有第一段有歌詞；後面的反覆全刪。
  4. 152–168 秒是間奏，whisper 卻把「どんな挫けそうな時だって」攤在這段空白上；
     MV 在 168 秒還是空白、168.5 秒才亮出歌詞卡，單獨辨識 160–172 秒
     也只聽到 168 秒之後才有聲音。→ 刪掉攤開的部分，
     補上 168.5–175.0 的正確逐字時間。
  5. 247 秒之後 whisper 幻聽出「チャンネル登録をお願いします」，整段刪掉。
  6. 尾聲那兩句 hook：整首重跑把 217.5–222.8 併成一句，但 204–224 秒單獨辨識
     聽到的是兩句（217.0–220.0、220.0–223.0），MV 在 219 秒與 222.5 秒也各有一張
     hook 歌詞卡。→ 改成兩段。

用法：/usr/bin/python3 tools/fix-country-roads-asr.py
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(ROOT, '.zwork/country-roads')
SRC = os.path.join(WORK, 'asr-full-np.json')
DST = os.path.join(WORK, 'asr-fixed.json')

HOOK_KANA = list('カントリー・ロード')          # 歌詞裡的 hook 去掉中點後的九個字
HOOK_KANA = [c for c in HOOK_KANA if c != '・']

# (丟棄的時間區間起, 訖)
DROP = [
    (85.00, 89.05),      # 多聽出來的 hook
    (139.05, 152.00),    # hook 的器樂反覆（只留第一段）
    (152.00, 168.50),    # 間奏被攤成歌詞
    (247.20, 999.0),     # 結尾的幻聽
]

# 168.5–175.0 的「どんな挫けそうな時だって」：單獨辨識 166–176 秒得到的逐字時間
VERSE3 = [
    ('ど', 168.50, 169.30), ('ん', 169.30, 169.70), ('な', 169.70, 170.00),
    ('く', 170.00, 170.50), ('じ', 170.50, 171.00), ('け', 171.00, 171.50),
    ('そ', 171.50, 172.00), ('う', 172.00, 172.50), ('な', 172.50, 173.00),
    ('時', 173.00, 173.50), ('だ', 173.50, 174.00), ('っ', 174.00, 174.40),
    ('て', 174.40, 175.00),
]


def dropped(t):
    return any(a <= t < b for a, b in DROP)


def hook_tokens(s, e, times=1):
    """把一段英文 hook 的時間平均分配給片假名（times=2 時是主歌加和聲兩份）。"""
    chars = HOOK_KANA * times
    span = (e - s) / len(chars)
    return [{'w': ch, 's': round(s + span * k, 3), 'e': round(s + span * (k + 1), 3)}
            for k, ch in enumerate(chars)]


def is_hook_word(text):
    return text.strip().lower() in ('c', 'ount', 'ry', 'road')


def main():
    segs = json.load(open(SRC, encoding='utf-8'))
    tokens = []
    for seg in segs:
        w = seg.get('words') or []
        if not w:
            continue
        tokens.append({'w': seg['text'], 's': seg['start'], 'e': seg['end']})

    out = []
    i = 0
    while i < len(tokens):
        t = tokens[i]
        # 一段英文 hook：c / ount / ry / road（四個 token 就是一句，
        # 兩句 hook 之間的間隔比一句裡面的間隔還短，只能靠字串切開）
        if is_hook_word(t['w']) and t['w'].strip().lower() == 'c':
            expect = ['ount', 'ry', 'road']
            group = [t]
            j = i + 1
            for want in expect:
                if j >= len(tokens):
                    break
                nxt = tokens[j]
                if nxt['w'].strip().lower() != want or nxt['s'] - group[-1]['e'] > 2.0:
                    break
                group.append(nxt)
                j += 1
            texts = [x['w'].strip().lower() for x in group]
            if texts[:3] == ['c', 'ount', 'ry']:
                s, e = group[0]['s'], group[-1]['e']
                if not dropped(s):
                    span = (e - s) / len(HOOK_KANA)
                    for k, ch in enumerate(HOOK_KANA):
                        out.append({'w': ch, 's': round(s + span * k, 3),
                                    'e': round(s + span * (k + 1), 3)})
                i = j
                continue
        if not dropped(t['s']):
            out.append(t)
        i += 1

    for ch, s, e in VERSE3:
        out.append({'w': ch, 's': s, 'e': e})
    # 尾聲的兩句 hook：整首重跑併成一句，改成兩段；第二句是主歌加和聲，
    # 所以給十六個片假名，歌詞的「(カントリー・ロード)」才有時間可以填。
    out = [t for t in out if not (216.90 <= t['s'] < 223.00)]
    out.extend(hook_tokens(217.00, 220.00))
    out.extend(hook_tokens(220.00, 223.00, times=2))
    # 刪掉剛才連帶刪掉的「明日は」三個字
    out.extend([{'w': '明', 's': 223.00, 'e': 223.93},
                {'w': '日', 's': 223.93, 'e': 224.92},
                {'w': 'は', 's': 224.92, 'e': 225.98}])
    out.sort(key=lambda t: t['s'])

    rows = [{'start': t['s'], 'end': t['e'], 'text': t['w'], 'words': [t]} for t in out]
    with open(DST, 'w', encoding='utf-8') as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
    print(f'{len(tokens)} → {len(rows)} tokens → {DST}')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""修正整首 ASR 裡被 whisper 聽錯的字，時間戳維持不變（除非該處整段被壓在一起）。

whisper-cli 對唱歌的辨識本來就零散，這裡只改「聽起來不像歌詞」的地方：
  ・「だってふとした笑顔から」的「ふと」被聽成「愛」。
  ・三段副歌的「一寸のスキマ」被聽成「一瞬の隙間」（讀音幾乎一樣，-whisper 選了常見的說法）。
  ・第一段副歌尾巴（69–83 秒）整段被 DTW 壓在 72.56 秒：S・O・S！、私はまだまだ、
    踏みきれなさそうです、真夏の…… 全部同一個時間戳，另外還多出「真夏の恋心」的幻聽。
    這段改用 66.5–82 秒、帶歌詞提示詞的單獨切窗結果（tools/probe-paradise-sos.mjs 的同一種切窗）。

用法：python3 tools/patch-paradise-sos-asr.py
"""
import json
import os

WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.zwork/paradisesos')
SRC = os.path.join(WORK, 'asr-whole.json')
OUT = os.path.join(WORK, 'asr-fixed.json')


def load_rows():
    rows = json.load(open(SRC, encoding='utf-8'))
    out = []
    for r in rows:
        w = r['words'][0]
        out.append({'w': w['w'], 's': w['s'], 'e': w['e']})
    return out


def word(rows, text, lo, hi):
    """找出時間落在 [lo, hi] 且文字相同的 token。"""
    hits = [r for r in rows if r['w'] == text and lo - 0.05 <= r['s'] <= hi + 0.05]
    if len(hits) != 1:
        raise SystemExit(f'「{text}」在 {lo}–{hi} 秒找到 {len(hits)} 個，無法唯一替換')
    return hits[0]


def split(rows, token, pieces):
    """把一個 token 依比例切成幾個字，時間總長不變。"""
    span = token['e'] - token['s']
    out = []
    for i, ch in enumerate(pieces):
        out.append({'w': ch, 's': round(token['s'] + span * i / len(pieces), 3),
                    'e': round(token['s'] + span * (i + 1) / len(pieces), 3)})
    return out


def main():
    rows = load_rows()

    # 1)「ふと」被聽成「愛」
    ai = word(rows, '愛', 35.0, 35.8)
    rows = [r for r in rows if r is not ai]
    rows += split(rows, ai, ['ふ', 'と']) if False else [
        {'w': 'ふ', 's': round(ai['s'], 3), 'e': round(ai['s'] + (ai['e'] - ai['s']) / 2, 3)},
        {'w': 'と', 's': round(ai['s'] + (ai['e'] - ai['s']) / 2, 3), 'e': round(ai['e'], 3)},
    ]

    # 2) 三段副歌的「一寸のスキマ」
    for lo, hi in ((63.0, 67.5), (145.0, 149.5), (168.5, 172.5)):
        suns = [r for r in rows if r['w'] == '瞬' and lo - 0.05 <= r['s'] <= hi + 0.05]
        if len(suns) != 2:
            raise SystemExit(f'{lo}–{hi} 秒的「瞬」找到 {len(suns)} 個，應為兩個')
        sun = suns[1]                     # 第二個「瞬」其實是「寸」
        skip = word(rows, '隙', lo, hi)   # 「隙間」其實是「スキマ」
        ma = word(rows, '間', lo, hi)     # 「間」其實是「キ」與「マ」
        rows = [r for r in rows if r not in (sun, skip, ma)]
        rows.append({'w': '寸', 's': sun['s'], 'e': sun['e']})
        rows.append({'w': 'ス', 's': skip['s'], 'e': skip['e']})
        rows += split(rows, ma, ['キ', 'マ'])

    # 3) 第一段副歌尾巴：整段被壓在 72.56 秒，改用 66.5–82 秒的單獨切窗結果
    tail = json.load(open(os.path.join(WORK, 'tail-window.json'), encoding='utf-8'))
    rows = [r for r in rows if not (67.05 <= r['s'] < 84.7)]
    for t in tail:
        rows.append({'w': t['w'], 's': round(t['s'] + 0.6, 3), 'e': round(t['e'] + 0.6, 3)})

    rows.sort(key=lambda r: r['s'])

    # 省略號「…」在 NFKC 會展開成三個點，build-fill.py 的逐字對齊會因此出錯；
    # 省略號本來就不填色，直接去掉這個 token。
    rows = [r for r in rows if '…' not in r['w']]

    # 單調化：whisper 的 DTW 偶爾會給出倒退的時間戳，這裡夾住避免對齊時錯位。
    for i, r in enumerate(rows):
        if r['e'] < r['s']:
            r['e'] = r['s']
        if i and r['s'] < rows[i - 1]['s']:
            r['s'] = rows[i - 1]['s']
            r['e'] = max(r['e'], r['s'])

    out = [{'start': r['s'], 'end': r['e'], 'text': r['w'], 'words': [r]} for r in rows]
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(out)} tokens → asr-fixed.json')
    for r in rows:
        if r['w'] in ('ふ', 'と', '寸', 'ス', 'キ', 'マ'):
            print(f"  {r['s']:7.2f} {r['w']}")


if __name__ == '__main__':
    main()

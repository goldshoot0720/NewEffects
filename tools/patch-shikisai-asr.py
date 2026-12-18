#!/usr/bin/env python3
"""修正《色彩》的 ASR token：去重、砍掉幻聽、把聽錯的字改回歌詞。

whisper-cli 對唱歌的辨識本來就零散，這裡做三件事：
  1. 分段轉錄的視窗彼此重疊 8 秒，接縫處同一個 token 會出現兩份（起時間相差
     0.01～0.09 秒），先把重複的那份刪掉；判定門檻取 0.10 秒，才不會誤刪
     「かかりきり」這種真的唱得很快的重複字。
  2. 器樂段與片尾的幻聽（開頭「次回予告」、119 秒附近的「の血が」、片尾
     「ありがとうございました」）直接砍掉。
  3. 其餘聽錯的字改成歌詞裡正確的字，時間戳沿用原本的範圍。

用法：python3 tools/patch-shikisai-asr.py
"""
import json
import os

WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.zwork/shikisai')

src = json.load(open(os.path.join(WORK, 'asr.json'), encoding='utf-8'))
words = [dict(w['words'][0]) for w in src]


def dedupe(tokens, window=0.10, span=3):
    """接縫重複：文字相同且起時間相差不到 window 的 token 只留最早的。"""
    kept = []
    for t in tokens:
        dup = False
        for prev in reversed(kept[-span:]):
            if prev['w'] == t['w'] and abs(t['s'] - prev['s']) <= window:
                dup = True
                break
        if not dup:
            kept.append(t)
    return kept


def apply(tokens, patches):
    """依 (起, 訖) 區間替換或刪除 token；同一區間內的 token 一次處理完。"""
    out = []
    i = 0
    while i < len(tokens):
        t = tokens[i]
        hit = None
        for patch in patches:
            if patch[0] - 0.02 <= t['s'] <= patch[1] + 0.02:
                hit = patch
                break
        if hit is None:
            out.append(t)
            i += 1
            continue
        lo, hi, texts = hit
        group = []
        while i < len(tokens) and lo - 0.02 <= tokens[i]['s'] <= hi + 0.02:
            group.append(tokens[i])
            i += 1
        if texts is None:            # 刪除
            continue
        span = max(1e-3, hi - lo)
        for k, text in enumerate(texts):
            out.append({'w': text,
                        's': round(lo + span * k / len(texts), 3),
                        'e': round(lo + span * (k + 1) / len(texts), 3)})
    return out


# ── 幻聽與誤聽 ────────────────────────────────────────────────────────────
# (起, 訖, 文字串)：把區間內的 token 換成這些字，依區間長度平均分配。
# (起, 訖, None)：直接刪掉區間內的 token。
PATCHES = [
    (0.00, 1.40, None),        # 開頭器樂：幻聽的「次回予告」
    (2.40, 2.60, ['機微']),     # 君 → 機微
    (13.10, 13.45, ['欠片']),  # かけら → 欠片
    (18.38, 18.46, ['なか']),  # 中 → なか
    (18.94, 19.10, ['廻る']),  # もう → 廻る
    (19.40, 19.60, None),      # ある（多出來的字）
    (20.50, 20.60, ['だ']),    # さ → だ
    (29.33, 29.45, ['実']),    # 跡 → 実
    (29.95, 30.10, ['は奇']),  # Z → は奇
    (31.70, 31.90, ['跡の']),  # の → 跡の
    (42.18, 43.28, ['あたた', 'か']),  # 温か → あたたか
    (47.20, 47.35, ['しょう']),  # しょ → しょう
    (48.70, 48.90, ['さ']),    # 冴 → さ
    (49.10, 49.30, ['え']),    # え → え
    (49.30, 49.45, ['多']),    # た → 多
    (49.45, 49.60, ['彩']),    # 冴 → 彩
    (49.90, 50.05, None),      # え（多出來的字）
    (55.72, 55.85, ['事']),    # こと → 事
    (56.85, 57.00, None),      # まで（接縫重複）
    (58.28, 58.40, None),      # いや（多出來的字）
    (58.60, 58.72, ['産']),    # 生 → 産
    (58.88, 59.20, ['れ', 'た']),  # まれた → れた
    (72.40, 72.50, ['は']),    # を → は
    (72.60, 72.90, ['そ', 'れ']),  # 恐れ → それ
    (75.20, 75.36, None),      # るの（多出來的字）
    (78.15, 78.40, ['真', '珠']),  # 心中 → 真珠
    (79.55, 79.70, ['無価値']),   # 昔 → 無価値
    (81.15, 81.30, None),      # り（多出來的字）
    (83.15, 83.30, ['く']),    # こ → く
    (84.58, 85.10, ['廻', 'る']),  # まわる → 廻る
    (85.35, 85.50, None),      # 僕（接縫重複）
    (85.62, 85.75, None),      # ら（接縫重複）
    (85.78, 86.25, ['命', 'だ']),  # のよさ → 命だ
    (86.40, 86.60, ['あぁ']),  # ああ → あぁ
    (88.05, 88.20, ['いない']),   # ない → いない
    (88.90, 89.00, ['喜']),    # 悲 → 喜
    (90.95, 91.10, ['立']),    # だ → 立
    (92.95, 93.10, None),      # ああ（多出來的字）
    (102.73, 102.90, ['意味']),   # 君 → 意味
    (104.86, 105.20, ['大人', 'は']),  # 音の → 大人は
    (105.26, 105.42, ['そ']),  # さ → そ
    (112.45, 112.60, ['無価値']),   # 昔 → 無価値
    (115.45, 116.40, ['か', 'ら', 'く', 'り']),  # カラクリ → からくり
    (119.08, 119.25, ['命だ']),   # の → 命だ
    (119.35, 119.80, None),     # 血が（幻聽）
    (135.55, 135.70, ['機微']),   # 君 → 機微
    (137.95, 138.12, ['それ']),  # それ → それ
    (138.78, 138.90, None),     # しく（接縫重複）
    (139.15, 139.25, None),     # する（接縫重複）
    (145.20, 145.40, ['無価値']),   # 昔 → 無価値
    (148.23, 149.20, ['か', 'ら', 'く', 'り']),  # カラクリ → からくり
    (149.63, 149.78, ['なか']),  # 中 → なか
    (150.21, 150.40, ['廻']),  # 回 → 廻
    (151.75, 151.95, ['なり']),   # ない → なり
    (154.55, 158.95, ['挿', '絵', 'の', 'よ', 'う', 'な', '幸', 'せ', 'を', '求', 'め', 'て', 'い', 'る']),
    (159.55, 163.20, ['感', '性', 'は', '絵', 'の', '具', '混', 'ざ', 'り', '合', 'え', 'る']),
    (164.75, 165.00, None),     # ち（多出來的字）
    (165.20, 165.33, None),     # れ（多出來的字）
    (166.12, 166.30, ['に', '今']),  # には → に今
    (169.15, 169.40, ['いて', 'い']),  # いて → いてい
]


def main():
    tokens = dedupe(words)
    print(f'dedupe: {len(words)} → {len(tokens)}')

    # 先刪幻聽再做替換，避免替換區間把幻聽一起捲進來。
    drops = [(lo, hi, None) for lo, hi, texts in PATCHES if texts is None]
    replacements = [(lo, hi, texts) for lo, hi, texts in PATCHES if texts is not None]

    tokens = apply(tokens, drops)
    tokens = apply(tokens, replacements)

    # 單調化：whisper 的 DTW 偶爾會給出倒退的時間戳，這裡夾住避免對齊時錯位。
    for i, t in enumerate(tokens):
        if t['e'] < t['s']:
            t['e'] = t['s']
        if i and t['s'] < tokens[i - 1]['s']:
            t['s'] = tokens[i - 1]['s']
            t['e'] = max(t['e'], t['s'])

    rows = [{'start': t['s'], 'end': t['e'], 'text': t['w'], 'words': [t]} for t in tokens]
    json.dump(rows, open(os.path.join(WORK, 'asr-fixed.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print(f'{len(tokens)} tokens → asr-fixed.json')


if __name__ == '__main__':
    main()

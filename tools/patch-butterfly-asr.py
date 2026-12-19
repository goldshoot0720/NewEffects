#!/usr/bin/env python3
"""把「バタフライエフェクト」可信的 whisper token 合成一份整首 ASR。

整首一次跑 whisper-cli 會陷入幻聽迴圈（反覆輸出「作詞・作曲・編曲 初音ミク」），
所以改用 tools/probe-butterfly-windows.mjs 切窗跑。切窗結果有三個問題：

  1. 0–40 秒那窗前面 26 秒是純器樂，模型整窗幻聽，把 25–41 秒真正唱到的
     開頭四句一起吞掉 → 用 tools/probe-window.mjs 重跑 25–41（不帶提示詞）覆蓋。
  2. 152–190 秒是器樂段（最後一段副歌 176 秒才進來），那窗同樣整窗幻聽 →
     用帶歌詞提示詞重跑 176–212，只取 204 秒以前的乾淨 token。
  3. 結尾 220 秒以後 whisper 的英日文夾雜、間隔被拉開 → 用不帶提示詞的
     220–234、234–248 兩窗覆蓋，248 秒以後是器樂與尾奏，不掛歌詞。

每一段的時間都以實際唱聲為準：開頭 25–41 秒那窗在 41 秒截斷，最後一段副歌
以 176–212 的提示詞版為準，其餘段落用切窗無提示詞版。

用法：/usr/bin/python3 tools/patch-butterfly-asr.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, '.zwork/butterfly')
WIN = os.path.join(WORK, 'win')


def load(name):
    """兩種格式都收：tools/probe-window.mjs 的 [{w,s,e}] 與切窗整首的 [{start,end,text,words}]。"""
    with open(os.path.join(WIN, name), encoding='utf-8') as f:
        raw = json.load(f)
    out = []
    for item in raw:
        if 'w' in item:
            w, s, e = item['w'], item['s'], item['e']
        else:
            for word in item.get('words') or []:
                w, s, e = word['w'], word['s'], word['e']
                if not w or w.startswith('_') or w.startswith('['):
                    continue
                out.append({'w': w, 's': s, 'e': e})
            continue
        if not w or w.startswith('_') or w.startswith('['):
            continue
        out.append({'w': w, 's': s, 'e': e})
    return out


def take(tokens, lo, hi):
    return [t for t in tokens if lo <= t['s'] < hi]


def main():
    merged = load('merged-windows.json')          # tools/probe-butterfly-windows.mjs 的整首切窗結果
    parts = []
    # 開頭：25–41 秒，無提示詞重跑。
    parts += take(load('25-41.json'), 25.0, 41.0)
    # 主歌一：41–152 秒，切窗無提示詞版。
    parts += take(merged, 41.0, 152.0)
    # 最後一段副歌：176–204 秒，帶歌詞提示詞重跑（無提示詞版在這裡是幻聽）。
    parts += take(load('176-212.json'), 176.0, 204.0)
    # 尾聲：220–243 秒，無提示詞重跑。
    parts += take(load('220-234.json'), 220.0, 234.0)
    parts += take(load('234-248.json'), 234.0, 243.0)

    parts.sort(key=lambda t: (t['s'], t['e']))
    out = []
    for t in parts:
        # whisper 的 DTW token 是連續的時間區間（前一字結束就是下一字開始），
        # 只有真正重疊或起點相同的才是切窗重複。
        if out and (t['s'] < out[-1]['s'] + 0.02 or t['s'] < out[-1]['e'] - 0.25):
            continue
        out.append(t)

    path = os.path.join(WORK, 'asr-fixed.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump([{'start': t['s'], 'end': t['e'], 'text': t['w'], 'words': [t]} for t in out],
                  f, ensure_ascii=False, indent=1)
    print(f'→ {os.path.relpath(path, ROOT)}（{len(out)} tokens）')
    print(' '.join(f'{t["s"]:.1f}{t["w"]}' for t in out))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""把重點複聽的視窗接回整首的 ASR，產出單一條時間軸。

whisper.cpp 的 DTW 在「上一句唱完、下一句才開唱」的中間樂器段會把下一句的字
往前攤開：這首歌裡
  ・主歌第一句「もう気づいてるかもしれないけど言うわ」被攤成 15.4→26.6 秒，
    實際上是 27 秒才開口（10–32、16–40、20–42 三個視窗都對在 26–27 秒）；
  ・第二段第一句「さすがに失恋直後は」被攤成 84.1→95.3 秒，
    實際上 84.0–90.0 是間奏，90.0 秒才開唱（76–100、78–98、80–100 三個視窗一致）。
這裡把這兩段的 token 換成重點複聽視窗的結果，其餘沿用一般視窗。

輸入： .zwork/saijoukyuuni-kawaiino/asr-merged.json   一般視窗
       .zwork/saijoukyuuni-kawaiino/spot-multi.json   重點複聽視窗
輸出： .zwork/saijoukyuuni-kawaiino/hybrid-asr.json   faster-whisper 格式
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(ROOT, '.zwork/saijoukyuuni-kawaiino')

# (起, 訖, 重點複聽視窗的起點秒)　—— 這個區間用複聽視窗的 token 蓋掉
# 25.5 前的「まあ 気づいてるかもしれない…」是 15–45 秒視窗把同一句攤在間奏上的幻聽，
# 一併蓋掉；15.35 才動到，是為了留下上一句「これが乙女の逆襲だ！」的最後一個「だ」。
REGIONS = [
    (15.35, 33.5, 20),
    (83.5, 95.0, 80),
]


def load_tokens(path):
    data = json.load(open(path, encoding='utf-8'))
    words = []
    for seg in data:
        for w in seg.get('words') or []:
            words.append(w)
    words.sort(key=lambda w: w['s'])
    return words


def main():
    base = load_tokens(os.path.join(WORK, 'asr-merged.json'))
    spots = load_tokens(os.path.join(WORK, 'spot-multi.json'))

    out = []
    for w in base:
        if not any(lo <= w['s'] < hi for lo, hi, _ in REGIONS):
            out.append(w)
    for lo, hi, origin in REGIONS:
        # 只收錄落在區間內的 token，而且該字要在一般視窗的同一段也出現過：
        # 複聽視窗在間奏上會幻聽出「エンディング」這種音（20–42 秒視窗就有），
        # 那種字一般視窗不會聽到，用這個條件濾掉。
        heard = {w['w'] for w in base if lo <= w['s'] < hi}
        picked = [w for w in spots if lo <= w['s'] < hi and w['w'] in heard]
        out.extend(picked)
        print(f'區間 {lo}-{hi}s：換上複聽視窗（起點 {origin}s）的 {len(picked)} 個 token')

    out.sort(key=lambda w: w['s'])
    # 移除重複的 token（同一個字、同一個時間只留一個）
    clean = []
    for w in out:
        if any(abs(w['s'] - c['s']) < 0.02 and abs(w['e'] - c['e']) < 0.02 for c in clean):
            continue
        clean.append(w)
    clean.sort(key=lambda w: w['s'])

    payload = [{'start': w['s'], 'end': w['e'], 'text': w['w'], 'words': [w]} for w in clean]
    with open(os.path.join(WORK, 'hybrid-asr.json'), 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ {len(payload)} tokens → .zwork/saijoukyuuni-kawaiino/hybrid-asr.json')


if __name__ == '__main__':
    main()

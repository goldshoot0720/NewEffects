#!/usr/bin/env python3
"""逐句開小視窗、帶該句歌詞跑 whisper-cli，取回 token 的逐字時間。

整首一次轉錄時，間奏（114–133 秒）會被幻聽成重複的歌詞，整體時間軸也會被拉走。
所以改成：先用整首轉錄的段落邊界當種子，逐句開視窗重新認一次，
每句用自己那句歌詞當提示，token 再跟歌詞逐字對齊，取出每個字的起唱與唱完。

輸出 assets/ref/blitzwing/asr-line.json：每句的 {i, jp, start, end, t:[[s,e], ...]}。
用法：python3 tools/retime-hana-lines.py
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/blitzwing')
AUDIO = os.path.join(ROOT, '.zwork/hana/source.mp3')
FFMPEG = '/opt/homebrew/bin/ffmpeg'
WCLI = '/opt/homebrew/bin/whisper-cli'
MODEL = os.path.expanduser('~/.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin')
PAD = 2.0

# 整首轉錄（帶歌詞提示）的段落邊界，以及每段對應到哪幾句歌詞。
# 段落邊界來自 whisper 自己切的段落，落在樂句換氣處，比均分可靠。
SEGMENTS = [
    (30.00, 52.80, [0, 1, 2, 3]),
    (52.80, 62.50, [4, 5]),
    (62.50, 72.50, [6, 7]),
    (72.50, 82.20, [8, 9]),
    (82.20, 91.90, [10, 11]),
    (91.90, 113.60, [12, 13, 14, 15, 16]),
    (133.30, 143.00, [17, 18]),
    (143.00, 152.70, [19, 20]),
    (152.70, 162.40, [21, 22]),
    (162.40, 172.10, [23, 24]),
    (172.10, 181.80, [25, 26]),
    (181.80, 191.50, [27, 28]),
    (191.50, 204.50, [29, 30, 31]),
    (204.50, 214.20, [32, 33]),
    (214.20, 224.00, [34, 35]),
    (224.00, 234.00, [36, 37]),
]

SKIP = re.compile(r'[\s、。,.!?！？☆★…「」『』()（）\[\]［］《》\-—~〜♪＆&·・“”"\'’]')


def norm_char(c):
    c = unicodedata.normalize('NFKC', c)
    if 'ァ' <= c <= 'ヺ':
        c = chr(ord(c) - 0x60)
    return c


def norm_chars(text):
    out = []
    for c in text:
        c = norm_char(c)
        if SKIP.match(c):
            continue
        out.append(c)
    return out


def align(lyric, asr):
    """回傳對上的 (歌詞索引, ASR 索引)。"""
    n, m = len(asr), len(lyric)
    prev = list(range(m + 1))
    back = []
    for i in range(1, n + 1):
        cur = [i] + [0] * m
        row = bytearray(m + 1)
        a = asr[i - 1]
        for j in range(1, m + 1):
            cost = 0 if a == lyric[j - 1] else 1
            best, step = prev[j - 1] + cost, 0
            if prev[j] + 1 < best:
                best, step = prev[j] + 1, 1
            if cur[j - 1] + 1 < best:
                best, step = cur[j - 1] + 1, 2
            cur[j] = best
            row[j] = step
        back.append(row)
        prev = cur
    pairs = []
    i, j = n, m
    while i > 0 and j > 0:
        step = back[i - 1][j]
        if step == 0:
            if asr[i - 1] == lyric[j - 1]:
                pairs.append((j - 1, i - 1))
            i -= 1
            j -= 1
        elif step == 1:
            i -= 1
        else:
            j -= 1
    pairs.reverse()
    return pairs


def probe(a, b, prompt):
    """在 [a, b] 視窗跑 whisper-cli，回傳 token 的逐字時間。"""
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, 'w.wav')
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}',
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav], check=True)
        out = os.path.join(d, 'o')
        subprocess.run([WCLI, '-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np',
                        '-dtw', 'large.v3.turbo', '--prompt', prompt, '-of', out],
                       check=True, capture_output=True)
        j = json.load(open(out + '.json', encoding='utf-8'))
    chars, spans = [], []
    for s in j.get('transcription', []):
        for t in s.get('tokens', []):
            txt = (t.get('text') or '').strip()
            if not txt or txt.startswith('[_'):
                continue
            o = t.get('offsets') or {}
            cs = norm_chars(txt)
            if not cs:
                continue
            span = max(1e-3, (o.get('to', 0) - o.get('from', 0)) / 1000)
            base = a + o.get('from', 0) / 1000
            for k, c in enumerate(cs):
                chars.append(c)
                spans.append((base + span * k / len(cs), base + span * (k + 1) / len(cs)))
    return chars, spans


def main():
    lines = [l.rstrip('\n') for l in open(os.path.join(REF, 'lyrics-ja.txt'), encoding='utf-8') if l.strip()]
    # 種子：段落內按字數比例分配
    seeds = {}
    for s, e, idxs in SEGMENTS:
        weights = [max(1, len(norm_chars(lines[i]))) for i in idxs]
        total = sum(weights)
        cur = s
        for i, w in zip(idxs, weights):
            dur = (e - s) * w / total
            seeds[i] = (cur, cur + dur)
            cur += dur
    out = []
    for i, jp in enumerate(lines):
        seed_s, seed_e = seeds.get(i, (0.0, 0.0))
        a = max(0.0, seed_s - PAD)
        b = min(282.45, seed_e + PAD)
        try:
            chars, spans = probe(a, b, jp)
        except Exception as exc:
            print(f'{i + 1:2d} 失敗 {exc}', flush=True)
            continue
        lcs = norm_chars(jp)
        pairs = align(lcs, chars) if chars else []
        times = [None] * len(lcs)
        for lj, ai in pairs:
            s, e = spans[ai]
            if times[lj] is None or s < times[lj][0]:
                times[lj] = [s, e]
            elif e > times[lj][1]:
                times[lj][1] = e
        hit = sum(1 for t in times if t)
        if hit == 0:
            print(f'{i + 1:2d} 對不上（維持種子）  {jp[:24]}', flush=True)
            continue
        # 對不上的字用前後有對上的字內插
        known = [k for k, t in enumerate(times) if t]
        for k in range(len(times)):
            if times[k] is not None:
                continue
            before = max((x for x in known if x < k), default=None)
            after = min((x for x in known if x > k), default=None)
            if before is not None and after is not None:
                b0 = times[before][1]
                a0 = times[after][0]
                mid = (b0 + a0) / 2
                times[k] = [mid, mid]
            elif before is not None:
                times[k] = [times[before][1], times[before][1]]
            else:
                times[k] = [times[after][0], times[after][0]]
        start = min(t[0] for t in times)
        end = max(t[1] for t in times)
        out.append({'i': i, 'jp': jp, 'start': round(start, 3), 'end': round(end, 3),
                    'hits': hit, 't': [[round(s, 3), round(e, 3)] for s, e in times]})
        print(f'{i + 1:2d} {start:7.2f}-{end:7.2f} hit={hit:2d}/{len(lcs):2d}  {jp[:26]}', flush=True)
    json.dump(out, open(os.path.join(REF, 'asr-line.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'→ assets/ref/blitzwing/asr-line.json（{len(out)} 句）')


if __name__ == '__main__':
    main()

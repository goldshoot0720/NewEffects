#!/usr/bin/env python3
"""蓮ノ空女学院スクールアイドルクラブ「夏色えがおで1,2,Jump!」（μ's カバー）的逐字填色時間軸與日中雙語字幕。

素材：
  assets/ref/natsuiro-egao/lyrics-ja.txt   日文原文（55 句，含前奏的 Summer wing 回聲）
  assets/ref/natsuiro-egao/lyrics-zh.txt   繁體中文翻譯（55 句）

對時方式：
  1. Demucs 分離人聲（.zwork/natsuiro-egao/demucs/htdemucs/natsuiro-egao/vocals.wav），
     faster-whisper large-v3-turbo（word_timestamps）取得日語逐詞時間
     （中間檔 .zwork/natsuiro-egao/asr-vocals.json），句首再依人聲 RMS 校正。
  2. 一般句子以詞為單位指定起訖（TOKENS），詞內各字均分；句尾與下句相接處保留原時間。
  3. 括號和聲（如「(キラキラキラってまぶしい気分)」「(Summer wing)」）與主旋律同時唱，
     無法單獨切出時間，整句改以人聲實際起訖（UNIFORM）平均填色。
  4. 歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
  5. 0–0.30 秒前奏、4.0–5.95／9.55–14.45／18.25–22.72 秒間奏、100.70–110.24 秒間奏、
     176.70–199.74 秒間奏、246.12–285.61 秒尾奏不列歌詞卡。

用法：python3 tools/build-natsuiro-egao-subtitles.py
"""
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/natsuiro-egao')
FILL = os.path.join(ROOT, 'assets/ref/timings/natsuiro-egao.json')
SRT = os.path.join(ROOT, 'subtitles/natsuiro-egao.srt')
TITLE = '夏色えがおで1,2,Jump!'
LEAD = 0.20
TAIL = 0.45

RUBY = re.compile(r'([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]')

# 每句：('T', [(文字, 起, 訖), ...]) 以詞為單位；('U', 起, 訖) 整句均分（括號和聲與主旋律重疊時）。
SPECS = [
    ('T', [('Summer', 0.30, 1.15), ('wing', 1.15, 3.90)]),
    ('T', [('飛んで', 5.95, 6.85), ('Summer', 6.85, 7.70), ('wing', 7.70, 9.50)]),
    ('T', [('Summer', 14.45, 15.35), ('wing', 15.35, 18.10)]),
    ('T', [('なぜか', 22.72, 23.60), ('見えた', 23.60, 24.52), ('明日の', 24.74, 25.70), ('ときめき', 25.70, 26.38), ('どうしようかな', 26.38, 27.80)]),
    ('T', [('つかまえて', 27.80, 29.20), ('もっと', 29.20, 29.74), ("Shinin", 29.74, 30.62), ('もっと', 30.62, 31.16), ("Dreamin", 31.16, 31.82)]),
    ('T', [('楽しく', 31.88, 32.76), ('しちゃうよ', 32.76, 34.08)]),
    ('T', [('羽が生えて', 34.08, 35.72), ('私の', 36.24, 37.00), ('こころは', 37.00, 37.76), ('雲の上', 37.76, 39.10)]),
    ('T', [('さそわれて', 39.46, 40.50), ('遠い空', 40.50, 41.50), ('遠い海', 41.82, 42.96)]),
    ('T', [('スピード', 43.32, 43.88), ('だして', 43.88, 44.24), ('FLY', 44.24, 45.50)]),
    ('U', 45.50, 51.88),
    ('U', 52.02, 56.06),
    ('T', [('この', 56.06, 57.12), ('たった', 57.12, 57.98), ('一度の', 57.98, 59.18), ('季節を', 59.18, 60.46), ('探して', 60.46, 61.80), ('いたんだ', 61.80, 63.40)]),
    ('T', [('真夏の', 65.58, 66.66), ('せいだよ', 66.66, 67.48), ('12Jump', 67.48, 68.60)]),
    ('T', [('光の', 68.68, 69.46), ('シャワー', 69.46, 70.04), ('はじける', 70.04, 70.94)]),
    ('T', [('気持ちが', 70.94, 72.36), ('いいね', 72.36, 72.82), ('いいよね', 72.82, 74.08)]),
    ('U', 74.42, 76.92),
    ('T', [('夏色えがおで', 76.92, 78.72), ('12Jump', 78.72, 79.88)]),
    ('T', [('ぴかぴか', 79.88, 80.74), ('フェイス', 80.74, 81.28), ('あげたい', 81.28, 82.16)]),
    ('T', [('一緒が', 82.16, 83.64), ('いいね', 83.64, 84.12), ('いいよね', 84.12, 85.36)]),
    ('U', 85.36, 87.44),
    ('U', 87.44, 92.04),
    ('U', 92.04, 97.96),
    ('T', [('Summer', 97.96, 99.36), ('day', 99.36, 100.70)]),
    ('T', [('すれ違って', 110.24, 112.02), ('互いに', 112.24, 113.30), ('ときめく', 113.30, 113.94), ('どうしたんだろう', 113.94, 115.50)]),
    ('T', [('おいかける', 115.50, 116.74), ('そうだ', 116.74, 117.28), ("Shinin", 117.28, 118.00), ('そうだ', 118.00, 118.76), ("Dreamin", 118.76, 119.32)]),
    ('T', [('ふしぎな', 119.34, 120.40), ('予感で', 120.40, 121.68)]),
    ('T', [('通りすぎた', 121.80, 123.40), ('風から', 123.58, 124.50), ('感じる', 124.50, 125.24), ('懐かしさ', 125.24, 126.70)]),
    ('T', [('みあげれば', 126.70, 128.06), ('遠い空', 128.06, 129.06), ('遠い海', 129.48, 130.52)]),
    ('T', [('夢中になって', 130.74, 132.00), ('TRY', 132.00, 132.88)]),
    ('U', 132.88, 138.06),
    ('U', 138.38, 143.86),
    ('T', [('熱い胸の', 143.86, 145.30), ('なかで', 145.30, 146.76), ('奇跡を', 147.18, 147.98), ('探して', 147.98, 149.24), ('いたんだ', 149.24, 150.76)]),
    ('T', [('星よりたしかな', 153.20, 154.88), ('12Love', 154.88, 156.10)]),
    ('T', [('光が', 156.24, 157.00), ('夜を', 157.00, 157.58), ('照らせば', 157.58, 158.60)]),
    ('T', [('未来が', 158.60, 159.88), ('あるよ', 159.88, 160.36), ('あるよね', 160.36, 161.60)]),
    ('U', 161.86, 164.32),
    ('T', [('星までだれかの', 164.32, 166.24), ('12Love', 166.24, 167.50)]),
    ('T', [('どきどき', 167.52, 168.28), ('ハート', 168.28, 168.80), ('うちあげ', 168.80, 169.82)]),
    ('T', [('希望が', 169.82, 171.14), ('あるよ', 171.14, 171.66), ('あるよね', 171.66, 172.92)]),
    ('T', [('願いを', 173.10, 174.06), ('言って', 174.06, 174.70)]),
    ('T', [('星よりたしかな', 199.74, 201.46), ('12Love', 201.46, 202.86)]),
    ('T', [('光が', 202.86, 203.60), ('夜を', 203.60, 204.20), ('照らせば', 204.20, 205.16)]),
    ('T', [('未来が', 205.16, 206.48), ('あるよ', 206.48, 206.96), ('あるよね', 206.96, 208.15)]),
    ('U', 208.25, 211.05),
    ('T', [('真夏の', 211.10, 212.10), ('せいだよ', 212.10, 212.88), ('12Jump', 212.88, 214.04)]),
    ('T', [('光の', 214.22, 214.88), ('シャワー', 214.88, 215.48), ('はじける', 215.48, 216.30)]),
    ('T', [('気持ちが', 216.34, 217.76), ('いいね', 217.76, 218.24), ('いいよね', 218.24, 219.42)]),
    ('U', 219.42, 222.34),
    ('T', [('夏色えがおで', 222.34, 224.14), ('12Jump', 224.14, 225.26)]),
    ('T', [('ぴかぴか', 225.28, 226.16), ('フェイス', 226.16, 226.68), ('あげたい', 226.68, 227.56)]),
    ('T', [('一緒が', 228.10, 229.04), ('いいね', 229.04, 229.52), ('いいよね', 229.52, 230.78)]),
    ('U', 230.78, 232.82),
    ('U', 232.82, 237.50),
    ('U', 237.50, 243.20),
    ('T', [('Summer', 243.82, 245.22), ('day', 245.22, 246.12)]),
]


def counted_chars(line):
    """歌詞中實際需要填色的字：去掉讀音標註、空白與標點符號，保留長音符與小假名。"""
    base = RUBY.sub(lambda m: m.group(1), line)
    return [c for c in base if not c.isspace() and unicodedata.category(c)[0] not in ('P', 'S')]


def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def spans_for(spec):
    mode = spec[0]
    if mode == 'T':
        out = []
        for text, a, b in spec[1]:
            step = (b - a) / len(text)
            for k, ch in enumerate(text):
                out.append((ch, round(a + step * k, 3), round(a + step * (k + 1), 3)))
        return out
    if mode == 'U':
        a, b = spec[1], spec[2]
        return ('U', a, b)
    raise ValueError(spec)


def main():
    ja = [l.strip() for l in open(os.path.join(REF, 'lyrics-ja.txt'), encoding='utf-8') if l.strip()]
    zh = [l.strip() for l in open(os.path.join(REF, 'lyrics-zh.txt'), encoding='utf-8') if l.strip()]
    if len(ja) != len(zh) or len(ja) != len(SPECS):
        raise SystemExit(f'歌詞 {len(ja)} / 翻譯 {len(zh)} / 規格 {len(SPECS)} 行數不一致')

    lines = []
    for i, (line, spec) in enumerate(zip(ja, SPECS)):
        want = counted_chars(line)
        got = spans_for(spec)
        if got[0] == 'U':
            _, a, b = got
            step = (b - a) / len(want)
            t = [[round(a + step * k, 3), round(a + step * (k + 1), 3)] for k in range(len(want))]
        else:
            text = [c for c, _, _ in got]
            if text != want:
                raise SystemExit(f'第 {i + 1} 行字元不符：{"".join(text)} != {"".join(want)}（{line}）')
            t = [[s, e] for _, s, e in got]
        for j, (s, e) in enumerate(t):
            if e <= s:
                raise SystemExit(f'第 {i + 1} 行第 {j + 1} 字時間反轉：{s}-{e}')
            if j and s < t[j - 1][1] - 1e-9:
                raise SystemExit(f'第 {i + 1} 行第 {j + 1} 字與前字重疊：{s} < {t[j - 1][1]}')
        start, end = t[0][0], t[-1][1]
        lines.append({'i': i, 'jp': line, 'start': round(start, 3), 'end': round(end, 3), 't': t})

    for i in range(1, len(lines)):
        if lines[i]['start'] < lines[i - 1]['end'] - 1e-6:
            raise SystemExit(f'第 {i + 1} 句起點 {lines[i]["start"]} 早於上一句結束 {lines[i - 1]["end"]}')

    os.makedirs(os.path.dirname(FILL), exist_ok=True)
    with open(FILL, 'w', encoding='utf-8') as f:
        json.dump({'song': TITLE, 'lines': lines}, f, ensure_ascii=False, indent=1)
        f.write('\n')

    with open(SRT, 'w', encoding='utf-8') as f:
        prev_end = 0.0
        for i, d in enumerate(lines):
            start = max(prev_end, d['start'] - LEAD)
            nxt = lines[i + 1]['start'] if i + 1 < len(lines) else d['end'] + 1.0
            end = max(d['end'], min(nxt - 0.001, d['end'] + TAIL))
            if end <= start + 0.3:
                end = max(d['end'], start + 0.9)
            prev_end = end
            f.write(f'{i + 1}\n{ts(start)} --> {ts(end)}\n{d["jp"]}\n{zh[i]}\n\n')

    for i, d in enumerate(lines):
        print(f'{i + 1:2d} {d["start"]:7.2f}-{d["end"]:7.2f} ({len(d["t"]):2d}字) {d["jp"]}')
    print(f'{len(lines)} 句 → {os.path.relpath(FILL, ROOT)} / {os.path.relpath(SRT, ROOT)}')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""いきづらい部！「REGAIN AGAIN LLLLOVE」（イキヅライブ！ LOVELIVE! BLUEBIRD）的逐字填色時間軸與日中雙語字幕。

素材：
  assets/ref/regain-again/lyrics-ja.txt   日文原文（34 行，使用者提供；此為 1:50 試聽版實際演唱的段落）
  assets/ref/regain-again/lyrics-zh.txt   繁體中文翻譯（34 行）

對時方式：
  1. Demucs 分離人聲（.zwork/regain-again/demucs/htdemucs/regain-again/vocals.wav），
     faster-whisper large-v3-turbo（word_timestamps，.zwork/regain-again/asr.json）取得日語逐詞時間，
     large-v3 複核副歌前後「Wow wow love is all」段落（.zwork/regain-again/asr-big.py）。
  2. 每句的逐字錨點寫在下方 ANCHORS：以空白分隔的詞組「字:開始-結束」，詞組內各字均分區間；
     英文逐字母、日文逐假名填色。l-l-l-love 依播放器清理規則計為 llllove 七個字母。
  3. 依人聲能量包絡修正 ASR 偏差：0.68 秒「Ooh, hah」；5.4–7.84 秒為無歌詞的開場和聲，不列卡；
     7.84 秒起四次「Wow wow…」與 96.00 秒起尾奏四次「Wow wow…」旋律相同（頻譜互相關對齊 88.16 秒），
     段落切分與官方歌詞影片一致。0–0.68 秒前奏、2.40–7.84 秒、21.00–21.30 秒、61.0 秒後的延音、
     109.16 秒後尾奏不另列卡。
  4. 歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
     括號中的應和 (hoo)、(hoo, hoo)、(go!) 依人聲位置排在主句尾端。

用法：python3 tools/build-regain-again-subtitles.py
"""
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/regain-again')
FILL = os.path.join(ROOT, 'assets/ref/timings/regain-again.json')
SRT = os.path.join(ROOT, 'subtitles/regain-again.srt')
TITLE = 'REGAIN AGAIN LLLLOVE'
LEAD = 0.20
TAIL = 0.45

RUBY = re.compile(r'([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]')

# 每句的逐字錨點：以空白分隔，每項為「詞:開始-結束」；詞內各字均分區間。
ANCHORS = [
    # 開場
    'Ooh:0.68-1.45 hah:1.45-2.40',
    'Wow:7.84-9.17 wow:9.17-10.50 love:10.50-10.90 is:10.90-11.20 all:11.20-11.64',
    'Wow:11.64-12.50 wow:12.50-13.36 lost:13.36-13.66 love:13.66-13.94 なんで:13.94-14.44',
    'Wow:14.44-15.66 wow:15.66-16.88 love:16.88-17.30 is:17.30-17.65 all:17.65-18.16',
    '取り戻せよ:18.16-20.04 llllove:20.04-21.00',
    # 第一段主歌
    'あんなに:21.30-22.10 夢見てた:22.10-23.18 心が:23.18-24.65',
    '凍りついて:24.85-26.08 しまったの:26.08-27.75',
    'ああ:27.85-28.85 もう:28.95-29.30 声が:29.35-29.90 届かない:29.90-30.92',
    '今は:31.40-31.95 遠いんだ:31.95-33.05 llllove:33.05-34.28',
    # 預備副歌
    '触れあった:34.52-35.16 想いが:35.16-36.02 錯覚:36.02-36.62 なら:36.62-37.20',
    'あきらめよう:37.22-39.18 違うよ:39.28-40.24 違う:40.24-40.56',
    '愛なんだ:41.18-42.10 愛だった:42.44-42.96 絶対に:43.20-43.82 愛なんだ:43.92-44.50',
    '消えない:44.62-45.88 ときめき:45.88-46.98',
    'どうなっちゃった:46.98-48.50 わからない:48.65-49.74',
    'どうしましょう:49.74-51.42 答えは:51.80-52.68 ひとつだ:52.68-53.18 ひとつ:53.18-53.76',
    'この手に:53.76-54.58 取り戻せ:54.58-55.96 取り戻せ:56.06-57.02',
    'なんどだって:57.02-58.92 よみがえるってさ:59.30-62.10',
    # 副歌
    '1行目に:62.50-63.34 書いとけば:63.34-64.16 叶いそう:64.16-65.42',
    '胸の:65.42-66.66 リマインダーに:66.66-67.48 書いときました:67.48-68.34',
    '会いたくなってよ:68.84-69.80 lonely:69.80-70.10 day:70.10-70.38 hoo:70.38-70.66',
    '会えない:70.66-71.08 lonely:71.08-71.40 night:71.40-71.68 hoo:71.68-71.84 hoo:71.84-72.02',
    '本当の:72.02-72.70 恋は:72.70-73.28 試練が:73.28-73.96 お好きな:73.96-74.76 ようです:74.76-75.52',
    '会いたくなっても:75.52-76.36 lonely:76.36-76.64 day:76.64-76.90 hoo:76.90-77.18',
    '会えない:77.18-77.58 lonely:77.58-77.92 night:77.92-78.20 hoo:78.20-78.42 hoo:78.42-78.66',
    'まだまだ:78.66-79.22 転調:79.22-80.04 しそうな:80.04-80.78 曲みたいな:80.78-81.68 日々が:81.68-82.40',
    'いつまで:82.40-83.26 続くのかなんて:83.26-84.82 予感は:84.82-85.52 あてにならない:85.52-87.00',
    '取り戻せ:87.00-88.30 love:88.30-88.66',
    '取り戻せ:88.66-89.84 love:89.84-90.38',
    '一緒に:90.38-91.18 いたいって:91.18-91.88 気持ちは:91.88-92.30 いつも:92.30-92.74 純粋だ:92.74-93.48',
    '願いよ届け:93.48-95.25 regain:95.25-95.52 again:95.52-95.78 go:95.78-96.00',
    # 尾奏
    'Wow:96.00-97.33 wow:97.33-98.66 love:98.66-99.06 is:99.06-99.36 all:99.36-99.80',
    'Wow:99.80-100.66 wow:100.66-101.52 lost:101.52-101.82 love:101.82-102.10 なんで:102.10-102.60',
    'Wow:102.60-103.82 wow:103.82-105.04 love:105.04-105.44 is:105.44-105.78 all:105.78-106.32',
    '取り戻せよ:106.32-108.20 llllove:108.20-109.16',
]


def counted_chars(line):
    """歌詞中實際需要填色的字：去掉讀音標註、空白與標點符號，保留長音符與小假名。"""
    base = RUBY.sub(lambda m: m.group(1), line)
    return [c for c in base if not c.isspace() and unicodedata.category(c)[0] not in ('P', 'S')]


def expand(spec):
    out = []
    for token in spec.split():
        text, span = token.rsplit(':', 1)
        a, b = (float(x) for x in span.split('-'))
        step = (b - a) / len(text)
        for k, ch in enumerate(text):
            out.append((ch, round(a + step * k, 3), round(a + step * (k + 1), 3)))
    return out


def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def main():
    ja = [l.strip() for l in open(os.path.join(REF, 'lyrics-ja.txt'), encoding='utf-8') if l.strip()]
    zh = [l.strip() for l in open(os.path.join(REF, 'lyrics-zh.txt'), encoding='utf-8') if l.strip()]
    if len(ja) != len(zh) or len(ja) != len(ANCHORS):
        raise SystemExit(f'歌詞 {len(ja)} / 翻譯 {len(zh)} / 錨點 {len(ANCHORS)} 行數不一致')

    lines = []
    for i, (line, spec) in enumerate(zip(ja, ANCHORS)):
        want = counted_chars(line)
        got = expand(spec)
        text = [c for c, _, _ in got]
        if text != want:
            raise SystemExit(f'第 {i + 1} 行錨點字元不符：{text} != {want}（{line}）')
        t = [[s, e] for _, s, e in got]
        for j, (s, e) in enumerate(t):
            if e <= s:
                raise SystemExit(f'第 {i + 1} 行第 {j + 1} 字時間反轉：{s}-{e}')
            if j and s < t[j - 1][1] - 1e-9:
                raise SystemExit(f'第 {i + 1} 行第 {j + 1} 字與前字重疊：{s} < {t[j - 1][1]}')
        start, end = t[0][0], t[-1][1]
        lines.append({'i': i, 'jp': line, 'start': round(start, 3), 'end': round(end, 3), 't': t})

    os.makedirs(os.path.dirname(FILL), exist_ok=True)
    with open(FILL, 'w', encoding='utf-8') as f:
        json.dump({'song': TITLE, 'lines': lines}, f, ensure_ascii=False, indent=1)
        f.write('\n')

    with open(SRT, 'w', encoding='utf-8') as f:
        prev_end = 0.0
        for i, d in enumerate(lines):
            start = max(prev_end, d['start'] - LEAD)
            nxt = lines[i + 1]['start'] if i + 1 < len(lines) else d['end'] + 1.0
            # 句與句在詞級時間軸上常常直接相接，句尾至少要涵蓋最後一格填色。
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

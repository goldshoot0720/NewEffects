#!/usr/bin/env python3
"""僕らのLIVE 君とのLIFE / 蓮ノ空女学院スクールアイドルクラブ（μ's カバー）的逐字填色時間軸與日中雙語字幕。

素材：
  assets/ref/bokura-no-live/lyrics-ja.txt   日文原文（16 句，音檔為 2:45 短版，只唱到第一次副歌）
  assets/ref/bokura-no-live/lyrics-zh.txt   繁體中文翻譯（16 句）

對時方式：
  1. Demucs 分離人聲（.zwork/bokura-no-live/demucs/htdemucs/bokura-no-live/vocals.wav），
     faster-whisper large-v3-turbo（word_timestamps）取得日語逐詞時間
     （中間檔 .zwork/bokura-no-live/asr.json），句首再依人聲 RMS 包絡校正。
  2. 音檔 0–28.0 秒前奏、117.4–165.42 秒尾奏為純伴奏，不列歌詞卡；
     只唱第一段主歌（確かな今よりも…君が!）與第一次副歌（答えなくていいんだ…ダイスキ!），
     第二段主歌與第二次副歌（歌詞後半 16 句）不在此短版音檔中。
  3. ASR 把句首的「確かな」標到 26.98 秒（人聲 28.00 秒才起音）、把「大胆に」標到 35.34 秒
     （36.85 秒起音）等處，以包絡的實際起音重寫整句錨點；「望みは大きくね」「背のびだってば」
     「まぶしいあした…」「全部叶えよう」「そうだよ…」的起訖同樣依包絡修正。
  4. 副歌結尾「だいすき…」在 112.90 秒收尾，隔 3.65 秒伴奏後 116.55 秒才唱「ダイスキ!」，
     另立一句歌詞卡，畫面顯示的就是正在唱的那一句。
  5. 歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。

用法：python3 tools/build-bokura-no-live-subtitles.py
"""
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/bokura-no-live')
FILL = os.path.join(ROOT, 'assets/ref/timings/bokura-no-live.json')
SRT = os.path.join(ROOT, 'subtitles/bokura-no-live.srt')
TITLE = '僕らのLIVE 君とのLIFE'
LEAD = 0.20
TAIL = 0.45

RUBY = re.compile(r'([一-鿿々〆ヶ]+|[A-Za-z]+(?: +[A-Za-z]+)*)[(（]([ぁ-ゟ゠-ヿ]+)[)）]')

# 每句的逐字錨點：字串以空白分隔，每項為「字:開始-結束」；多字詞內各字均分區間。
ANCHORS = [
    '確かな:28.00-28.86 今:28.86-29.52 より:29.52-30.12 も:30.12-30.78 新しい:31.15-32.05 夢:32.05-33.15 つかまえ:33.50-34.35 たい:34.40-35.95',
    '大胆に:36.85-38.00 飛び出せば:38.25-40.50 OK:40.85-41.15 マイライフ:41.15-43.35',
    '望みは:46.30-47.20 大きく:47.20-48.05 ね:48.05-49.25',
    '背のび:49.45-50.40 だってば:50.40-51.50 高く:51.75-52.35 遠く:52.35-54.25',
    'まぶしい:55.15-56.15 あした:56.15-57.05 抱きしめに:57.25-58.45 行こう:58.45-59.20',
    '全部:59.65-60.90 叶えよう:61.05-63.30',
    'そうだよ:63.95-64.85 信じる:65.15-66.29 だけ:66.29-66.74 で:66.74-67.85',
    'ぐんぐん:68.55-69.40 前に:69.70-70.75 進むよ:70.75-72.20 君:72.55-73.70 が:73.75-75.20',
    '答え:75.70-77.22 なくて:77.22-77.86 いい:77.86-78.30 んだ:78.30-78.77 わかる:78.77-79.53 から:79.53-79.90',
    '胸:80.20-80.96 に:80.96-81.36 えがく:81.36-82.16 場所:82.16-82.94 は:82.94-83.30 同じ:83.30-84.05',
    '何:84.50-85.63 度:85.63-86.04 でも:86.04-86.80 諦め:86.80-87.95 ずに:87.95-89.25 探す:89.75-90.84 ことが:90.84-91.84 僕ら:91.84-92.84 の:92.84-93.22 挑戦:93.22-94.05',
    '元:94.35-95.04 気:95.04-95.42 の:95.42-95.73 温:95.73-96.29 度:96.29-96.61 は:96.61-96.88 下:96.88-97.15 が:97.15-97.42 ら:97.42-97.69 な:97.69-97.97 い:97.97-98.25',
    '熱い:98.60-99.36 ままで:99.36-100.26 羽ばたいてく:100.26-102.35',
    'あこがれ:102.90-104.71 を:104.71-105.29 語る:105.29-105.94 君:105.94-106.34 の:106.34-107.35',
    'ゆず:107.70-108.65 ら:108.65-109.15 ない:109.15-110.05 瞳:110.05-110.91 が:110.91-111.49 だいすき:111.49-112.90',
    'ダイスキ:116.55-117.30',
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

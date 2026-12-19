#!/usr/bin/env python3
"""把多視窗的 ASR 對到歌詞上，逐字取中位數，產出單一條時間軸。

整首跑一次 whisper-cli 會在 96–118 秒的間奏整段幻聽（「メモリーズ」反覆出現），
把「あたたかいMemories」這句拉長成近 30 秒；短視窗又會在純器樂段亂猜。
所以改成照逐句校正過的時間窗切出分段視窗，逐段轉寫。

每段視窗裡的 token 先依時間歸到某一句，再「一句一句」各自對齊歌詞：
整首歌一次對齊時，視窗裡的幻聽會把整句的字對到別的句子上，
一句一句對就不會互相干擾。最後每句取對到字最多的那一段，缺���的字在句內內插。

粗略的句時間窗是手動校正過的值：whisper 整首跑出來的窗口有兩處明顯偏移
（副歌前那句被拉長 29 秒、「大きな 明日を信じて行く」只剩 0.7 秒）。

輸入：
  .zwork/hikarie/asr-sections.json  每個視窗各自的 token
  .zwork/hikarie/lyrics-ja.txt      歌詞
輸出：
  .zwork/hikarie/asr-hikarie.json   faster-whisper 格式，一列一個歌詞字

用法：python3 tools/align-hikarie.py
"""
import json
import os
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import importlib.util

spec = importlib.util.spec_from_file_location('build_fill', os.path.join(HERE, 'build-fill.py'))
build_fill = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_fill)

WORK = os.path.join(ROOT, '.zwork/hikarie')

# 逐句校正過的時間窗（秒）：來自 tools/asr-window.mjs 分段重跑 + 手動對照歌詞。
WINDOWS = [
    (2.07, 23.00),    # 遠く 私は 今 旅立ちます
    (23.02, 34.00),   # まぶた 閉じれば 溢れる思い出
    (34.01, 46.00),   # 出会い 別れて 心で感じて
    (46.00, 62.00),   # 笑顔咲く 涙輝く あの日々を忘れない
    (60.01, 66.20),   # 命の美しさ そして儚さと
    (66.44, 72.00),   # 人々の優しさ ありがとう
    (72.00, 79.42),   # ノート そっと 閉じるように
    (79.42, 84.03),   # 光へと 歩き出そう
    (84.03, 89.00),   # さよなら またね
    (88.00, 99.99),   # あたたかいMemories
    (119.04, 132.90), # 空が 呼んでる 新しい場所へ
    (132.90, 142.00), # 高く 知らない 階段を登る
    (142.00, 153.71), # あの日 初めて 踏み出したように 歩く
    (153.71, 167.00), # 大きな 明日を信じて行く
    (167.00, 174.50), # 門出は潔く 今日という時を
    (174.50, 179.00), # 仲間と祝い合おう おめでとう
    (179.00, 189.99), # 迷い 歌い 夢を見た 青春よ 永遠に
    (190.04, 196.00), # さよなら、みんな
    (196.04, 205.90), # 大切なDiary
]


# 少數 whisper 認不出來的地方，用人工校正的時間：
#   「遠い」的第一個字：整首跑時把開頭的鋼琴幻聽成「遠」，開頭的實際人聲在 2.07 秒。
#   「Diary」：日文唱成「ダイアリー」，whipisper 只認出片假名，改用片假名的時間。
OVERRIDES = {
    0: {0: (2.07, 3.63)},
    18: {3: (197.44, 197.94), 4: (198.44, 198.94), 5: (199.44, 199.94),
         6: (200.44, 200.94), 7: (201.61, 202.61)},
}


def lyric_char(line):
    """一句歌詞去掉空白與標點後的字。"""
    return [build_fill.norm_char(c) for c in line if not build_fill.is_skippable(c)]


def token_chars(word):
    """一個 token 拆成單字，並把時間平均分給每個字。"""
    cs = [build_fill.norm_char(c) for c in word['w']]
    cs = [c for c in cs if c and not build_fill.is_skippable(c)]
    if not cs:
        return []
    span = max(1e-3, word['e'] - word['s'])
    return [(c, word['s'] + span * i / len(cs), word['s'] + span * (i + 1) / len(cs))
            for i, c in enumerate(cs)]


def main():
    lines = [l.rstrip('\n') for l in open(os.path.join(WORK, 'lyrics-ja.txt'),
                                          encoding='utf-8') if l.strip()]
    if len(lines) != len(WINDOWS):
        raise SystemExit(f'歌詞 {len(lines)} 句，時間窗 {len(WINDOWS)} 組')

    spans = []
    index = 0
    for line, (start, end) in zip(lines, WINDOWS):
        chars = lyric_char(line)
        spans.append({'from': index, 'to': index + len(chars), 'start': start, 'end': end,
                      'chars': chars})
        index += len(chars)
    total = index
    FILL_CHARS = []
    for span in spans:
        FILL_CHARS.extend(span['chars'])

    src = 'asr-sections.json'
    if not os.path.exists(os.path.join(WORK, src)):
        src = 'asr-multi.json'
    windows = json.load(open(os.path.join(WORK, src), encoding='utf-8'))
    # 整首跑的那一次也當成一個視窗：它連續聽完整首，句子之間的位置比單段準，
    # 只是開頭與間奏會幻聽（靠下面的時間窗把它濾掉）。
    full = json.load(open(os.path.join(WORK, 'asr.json'), encoding='utf-8'))
    windows = [{'from': 0, 'to': 0, 'words': [w['words'][0] for w in full if w.get('words')]}] + windows

    # 每句每個視窗各自的對齊結果：obs[視窗][句][字] = (起, 訖)
    obs = []
    for win in windows:
        per_line = [{} for _ in spans]
        grouped = [[] for _ in spans]
        for word in win.get('words') or []:
            if word['e'] - word['s'] < 0.05:
                continue                      # whisper 補齊用的空字，時間長度為零
            chars = token_chars(word)
            if not chars:
                continue
            # 這個 token 屬於哪一句：時間要落在那句附近，而且那一句要有這些字。
            # （相鄰兩句的時間窗會重疊，靠字來分才不會把「あ」記到上一句。）
            best_line = None
            best_score = 0.0
            for si, span in enumerate(spans):
                if not (span['start'] - 1.5 <= word['s'] <= span['end'] + 1.5):
                    continue
                score = sum(1 for c, _s, _e in chars if c in span['chars']) / len(chars)
                if score > best_score:
                    best_score, best_line = score, si
            if best_line is None or best_score < 0.5:
                continue
            span = spans[best_line]
            # 幻聽的 token 常常落在一句的時間窗之外或邊緣，濾掉
            if not (span['start'] - 0.5 <= word['s'] <= span['end'] + 0.5):
                continue
            grouped[best_line].extend(chars)

        # 一句一句各自對齊：整段 token 一起對，順序才對得起來
        # （單獨一個 token 對整句時，重複的字會全部貼到句子的第一個同音字上。）
        for si in range(len(spans)):
            chars = grouped[si]
            if not chars:
                continue
            target = [(c, k) for k, c in enumerate(spans[si]['chars'])]
            for ai, sj in build_fill.align(chars, target):
                if chars[ai][0] != target[sj][0]:
                    continue
                per_line[si][sj] = (chars[ai][1], chars[ai][2])
        obs.append(per_line)

    starts = [[] for _ in range(total)]
    ends = [[] for _ in range(total)]
    for si, span in enumerate(spans):
        idxs = list(range(span['from'], span['to']))
        # 每個視窗各自對到的字都留下來，最後取中位數：
        # 單一視窗有時整段偏移（幻聽重複出來的字），中位數會把它拉回來。
        for per_line in obs:
            picked = per_line[si]
            if not picked:
                continue
            got = sorted(picked)
            times = [picked[j] for j in got]
            span_len = times[-1][1] - times[0][0]
            avg = span_len / max(1, len(got))
            jump = 0.0
            for i in range(len(got) - 1):
                gap = times[i + 1][0] - times[i][1]
                expect = avg * (got[i + 1] - got[i])
                jump = max(jump, gap - expect)
            if jump > max(1.2, avg * 2.5):
                continue                  # 這一段的時間跳太多，不採用
            for j in range(len(span['chars'])):
                if j in picked:
                    starts[span['from'] + j].append(picked[j][0])
                    ends[span['from'] + j].append(picked[j][1])

    # 視窗沒對到的字：在同一句裡用前後已知的字內插
    for span in spans:
        idxs = list(range(span['from'], span['to']))
        known = [k for k in idxs if starts[k]]
        if not known:
            step = (span['end'] - span['start']) / max(1, len(idxs))
            for i, k in enumerate(idxs):
                starts[k].append(span['start'] + step * i)
                ends[k].append(span['start'] + step * (i + 1))
            continue
        for k in idxs:
            if starts[k]:
                continue
            before = [x for x in known if x < k]
            after = [x for x in known if x > k]
            if before and after:
                b, a = before[-1], after[0]
                ratio = (k - b) / (a - b)
                s = starts[b][-1] + (starts[a][0] - starts[b][-1]) * ratio
                e = ends[b][-1] + (ends[a][0] - ends[b][-1]) * ratio
            elif before:
                b = before[-1]
                s, e = ends[b][-1], ends[b][-1]
            else:
                a = after[0]
                s, e = starts[a][0], starts[a][0]
            starts[k].append(s)
            ends[k].append(max(e, s + 0.02))

    for li, override in OVERRIDES.items():
        span = spans[li]
        for j, (s0, e0) in override.items():
            k = span['from'] + j
            starts[k] = [s0]
            ends[k] = [e0]

    rows = []
    for k in range(total):
        if not starts[k]:
            raise SystemExit(f'第 {k} 字「{FILL_CHARS[k]}」沒有時間')
        s = statistics.median(starts[k])
        e = statistics.median(ends[k])
        rows.append({'start': round(s, 3), 'end': round(e, 3), 'text': FILL_CHARS[k],
                     'words': [{'w': FILL_CHARS[k], 's': round(s, 3), 'e': round(e, 3)}]})

    multi = [k for k in range(total) if len(starts[k]) > 1]
    print(f'{total} 字取到時間（其中 {len(multi)} 字有多個視窗的觀測，取中位數）')
    for k in sorted(multi, key=lambda x: -(max(starts[x]) - min(starts[x])))[:6]:
        spread = max(starts[k]) - min(starts[k])
        if spread > 1.0:
            print(f'  第 {k} 字「{FILL_CHARS[k]}」：窗間落差 {spread:.2f} 秒'
                  f'（{min(starts[k]):.2f}–{max(starts[k]):.2f}）')

    with open(os.path.join(WORK, 'asr-hikarie.json'), 'w', encoding='utf-8') as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
    print('→ .zwork/hikarie/asr-hikarie.json')


if __name__ == '__main__':
    main()

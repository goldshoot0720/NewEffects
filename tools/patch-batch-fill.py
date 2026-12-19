#!/usr/bin/env python3
"""為一批已合併 ASR 的歌曲套手動句窗修正，輸出逐字填色 JSON 與雙語 SRT。

用法：python3 tools/patch-batch-fill.py [slug ...]（不帶參數時跑全部）

每個 slug 需要：
  .zwork/<slug>/fill-base.json      tools/build-fill.py 的原始輸出
  assets/ref/<work>/<slug>-zh.txt   繁中翻譯（行數與日文相同）

OVERRIDES 的值是 [開始, 結束]（秒）或完整逐字列表 [[s,e],...]；
逐字列表必須與 build-fill.py 算出的格子數相同（去空白與標點後的字數）。
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEAD = 0.20
TAIL = 0.45

# slug → (輸出資料夾, 繁中歌詞路徑)
REF = {
    'fukanzen-nensho': 'assets/ref/riot/fukanzen-nensho-lyrics-zh.txt',
    'hakari-tai-koufido': 'assets/ref/marikowa/hakari-tai-koufido-zh.txt',
    'migi-hidari': 'assets/ref/riot/migi-hidari-lyrics-zh.txt',
    'whodunit-night': 'assets/ref/milky-holmes/whodunit-night-zh.txt',
}


def tt(when, n, dur=0.28):
    """n 個字從 when 開始，每字 dur 秒。"""
    return [[round(when + dur * i, 3), round(when + dur * (i + 1), 3)] for i in range(n)]


OVERRIDES = {
    # ── 不完全燃焼 ──────────────────────────────────────────────────
    'fukanzen-nensho': {
        # 第 2 句「そうなんだろって? 操縦不可能なんだろ?」：ASR 把「操縦不可能」擠在一起，
        # 手動依 0-45 秒全曲轉寫：4.74 起「そうなんだろって」、5.35 起「操縦不可能なんだろ」
        2: tt(3.42, 7, 0.19) + tt(5.35, 10, 0.115),
        # 第 3 句後半「終われないんだろ?」從 7.51 起
        3: tt(6.60, 5, 0.14) + tt(7.51, 8, 0.16),
        # 第 9 句「なまぬるい水が…」ASR 時間跟句首差太多，整句重排
        9: tt(53.35, 26, 0.32),
        # 第 15 句「バス停に…」100.05 起，ASR 對得差不多，重排避免局部亂序
        15: tt(100.05, 24, 0.258),
        # 第 17、18 句 ASR 時間偏
        17: tt(112.87, 23, 0.365),
        # 第 20 句整句重排
        20: tt(133.02, 22, 0.255),
        # 第 23 句：ASR 亂序，「褒め言葉より」147.15 起、「最大の」148.42、「ディフェンスだ」148.9 兩次
        23: tt(147.15, 4, 0.15) + tt(147.75, 5, 0.15) + tt(148.50, 3, 0.14) + tt(148.92, 5, 0.14) + tt(149.62, 6, 0.13),
        # 第 24 句 Blackness：149.70 起，18 格
        24: tt(149.70, 18, 0.21),
        # 第 25 句「感情の振幅が…」175.00 起 17 格
        25: tt(175.00, 17, 0.36),
        # 第 26 句 21 格
        26: tt(184.00, 21, 0.38),
        # 第 27 句 21 格
        27: tt(195.01, 21, 0.51),
        # 第 28 句 21 格
        28: tt(206.13, 21, 0.20),
        # 第 29 句 18 格
        29: tt(210.71, 18, 0.24),
    },
}

SLUGS = list(REF)


def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def patch(slug):
    base_path = os.path.join(ROOT, '.zwork', slug, 'fill-base.json')
    if not os.path.exists(base_path):
        print(f'跳過 {slug}：找不到 {base_path}')
        return
    data = json.load(open(base_path, encoding='utf-8'))
    zh_path = os.path.join(ROOT, REF.get(slug, '')) if slug in REF else None
    if zh_path and not os.path.exists(zh_path):
        zh_path = os.path.join(ROOT, 'assets/ref/riot', f'{slug}-lyrics-zh.txt')
        if not os.path.exists(zh_path):
            zh_path = os.path.join(ROOT, 'assets/ref/marikowa', f'{slug}-zh.txt')
        if not os.path.exists(zh_path):
            zh_path = os.path.join(ROOT, 'assets/ref/milky-holmes', f'{slug}-zh.txt')
    zh = [l.rstrip('\n') for l in open(zh_path, encoding='utf-8') if l.strip()]
    lines = data['lines']
    assert len(lines) == len(zh), (slug, len(lines), len(zh))
    overrides = OVERRIDES.get(slug, {})

    prev_end = 0.0
    for line in lines:
        n = line['i'] + 1
        if n in overrides:
            ov = overrides[n]
            k = len(line['t'])
            if isinstance(ov[0], (int, float)):
                s, e = ov
                span = max(0.05, (e - s) / max(1, k))
                line['t'] = [[round(s + span * i, 3), round(s + span * (i + 1), 3)] for i in range(k)]
            else:
                assert len(ov) == k, (slug, n, len(ov), k, line['jp'])
                line['t'] = [[round(a, 3), round(b, 3)] for a, b in ov]
        s = line['t'][0][0] if line['t'] else line['start']
        e = line['t'][-1][1] if line['t'] else line['end']
        if s < prev_end:
            shift = prev_end - s
            s = prev_end
            line['t'] = [[round(a + shift, 3), round(b + shift, 3)] for a, b in line['t']]
            e = max(e, line['t'][-1][1])
        if e <= s:
            e = s + 0.4
            line['t'] = [[round(s, 3), round(e, 3)]]
        line['start'], line['end'] = round(s, 3), round(e, 3)
        prev_end = e

    fill_path = os.path.join(ROOT, f'assets/ref/{slug}/{slug}.json')
    os.makedirs(os.path.dirname(fill_path), exist_ok=True)
    with open(fill_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')

    srt_path = os.path.join(ROOT, f'subtitles/{slug}.srt')
    with open(srt_path, 'w', encoding='utf-8') as f:
        prev_srt_end = 0.0
        for i, d in enumerate(lines):
            start = max(prev_srt_end, d['start'] - LEAD)
            nxt = lines[i + 1]['start'] if i + 1 < len(lines) else d['end'] + 1.0
            end = min(nxt - 0.05, d['end'] + TAIL)
            if end <= start + 0.3:
                end = start + 0.9
            prev_srt_end = end
            f.write(f'{i + 1}\n{ts(start)} --> {ts(end)}\n{d["jp"]}\n{zh[i]}\n\n')

    print(f'{slug}: {len(lines)} 句 → {fill_path} / {srt_path}')


if __name__ == '__main__':
    for slug in (sys.argv[1:] or SLUGS):
        patch(slug)

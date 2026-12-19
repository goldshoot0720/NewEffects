#!/usr/bin/env python3
"""把 tools/probe-ashitamo-lines.mjs 聽出來的逐字時間套回《明日も》的填色時間軸。

無提示詞的 ASR 在「月火水木金 学校へ」「仕事も 恋も 勉強も」這幾處會聽錯，
因此對這些行另外跑一次帶歌詞提示詞的窄窗 ASR，再把該行的逐字時間換掉；
對不上的字（提示詞讓 whisper 轉出別的字）用前後的字夾出來。

用法：
    python3 tools/patch-ashitamo-lines.py <fill.json> <lines-multi.json> <out-fill.json>
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('buildfill', os.path.join(ROOT, 'tools', 'build-fill.py'))
bf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bf)


def token_chars(words):
    """tokens → 每個字一格：[(字, 起, 訖)]。"""
    out = []
    for w in sorted(words, key=lambda x: float(x['s'])):
        s, e = float(w['s']), float(w['e'])
        # whisper 的 DTW 有時會給出零長度或整段長的 token，放著會拖垮對齊
        if e - s < 0.01 or e - s > 3.0:
            continue
        cs = [bf.norm_char(c) for c in w.get('w', '')]
        cs = [c for c in cs if c and not bf.is_skippable(c)]
        if not cs:
            continue
        span = e - s
        for i, c in enumerate(cs):
            out.append((c, s + span * i / len(cs), s + span * (i + 1) / len(cs)))
    return out


def main():
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(1)
    fill_path, lines_path, out_path = sys.argv[1:4]
    fill = json.load(open(fill_path, encoding='utf-8'))
    windows = json.load(open(lines_path, encoding='utf-8'))

    for win in windows:
        i = win['i']
        line = fill['lines'][i]
        a = token_chars(win['words'])
        chars = [bf.norm_char(c) for c in line['jp'] if not bf.is_skippable(c)]
        if not a or not chars:
            continue
        pairs = bf.align(a, [(c, 0) for c in chars])
        matched = {lj: (a[ai][1], a[ai][2]) for ai, lj in pairs}
        ratio = len(matched) / len(chars)
        if ratio < 0.8:
            print(f'{i + 1:3d}  只對上 {len(matched)}/{len(chars)}，保留原本時間  {line["jp"]}')
            continue
        # 對上的是哪些 token 也要看：若集中在句尾（提示詞塞在窗尾），這輪不可信
        span_first = min(v[0] for v in matched.values())
        span_last = max(v[1] for v in matched.values())
        if span_first > line['end'] - 0.3 or span_last - span_first < 0.4 * (line['end'] - line['start']):
            print(f'{i + 1:3d}  對到的時間區段不合理（{span_first:.2f}-{span_last:.2f}），保留原本時間  {line["jp"]}')
            continue

        times = []
        for j in range(len(chars)):
            if j in matched:
                times.append(list(matched[j]))
                continue
            prev = next((matched[k] for k in range(j - 1, -1, -1) if k in matched), None)
            nxt = next((matched[k] for k in range(j + 1, len(chars)) if k in matched), None)
            if prev and nxt:
                mid = (prev[1] + nxt[0]) / 2
                times.append([round(prev[1], 3), round(mid, 3)])
            elif prev:
                times.append([round(prev[1], 3), round(prev[1] + 0.12, 3)])
            else:
                times.append([round(max(0.0, nxt[0] - 0.12), 3), round(nxt[0], 3)])
        # 單調遞增
        for j in range(1, len(times)):
            if times[j][0] < times[j - 1][1]:
                times[j] = [round(times[j - 1][1], 3), round(max(times[j - 1][1] + 0.02, times[j][1]), 3)]
            if times[j][1] <= times[j][0]:
                times[j][1] = round(times[j][0] + 0.05, 3)

        # 窗頭往前 2 秒，whisper 有時会把整句提前塞在窗头；整段往後挪回原來的行框。
        first_t, last_t = times[0][0], times[-1][1]
        limit = line['start'] - 0.8
        if first_t < limit:
            shift = round(limit - first_t, 3)
            times = [[round(a + shift, 3), round(b + shift, 3)] for a, b in times]
            first_t, last_t = times[0][0], times[-1][1]
        # 不准越過下一句的起點
        nxt = fill['lines'][i + 1]['start'] if i + 1 < len(fill['lines']) else None
        if nxt and last_t > nxt - 0.15:
            span = (nxt - 0.15) - first_t
            scale = span / max(1e-3, last_t - first_t)
            times = [[round(first_t + (a - first_t) * scale, 3), round(first_t + (b - first_t) * scale, 3)]
                     for a, b in times]
            last_t = times[-1][1]
        start = times[0][0]
        end = times[-1][1]
        old = (line['start'], line['end'])
        line['t'] = times
        line['start'] = round(start, 3)
        line['end'] = round(end, 3)
        print(f'{i + 1:3d}  對上 {len(matched)}/{len(chars)}  {old[0]:7.2f}-{old[1]:7.2f} → '
              f'{line["start"]:7.2f}-{line["end"]:7.2f}  {line["jp"]}')

    # 全部句子做一次整理：逐字時間必須單調遞增，且落在句框內
    for i, line in enumerate(fill['lines']):
        times = [list(t) for t in line['t']]
        for j in range(1, len(times)):
            if times[j][0] < times[j - 1][1]:
                times[j][0] = round(times[j - 1][1], 3)
            if times[j][1] <= times[j][0]:
                times[j][1] = round(times[j][0] + 0.04, 3)
        if times:
            line['t'] = times
            line['start'] = round(times[0][0], 3)
            line['end'] = round(times[-1][1], 3)

    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(fill, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'→ {out_path}')

    # 雙語字幕：規則與 tools/build-fill.py 相同
    # （歌詞卡比人聲早 0.2 秒上卡，唱完再多留 0.45 秒，且不得蓋到下一句）
    if len(sys.argv) > 5:
        zh_path, srt_path = sys.argv[4], sys.argv[5]
        zh = [l.rstrip('\n') for l in open(zh_path, encoding='utf-8') if l.strip()]
        lines = fill['lines']
        if len(zh) != len(lines):
            raise SystemExit(f'翻譯 {len(zh)} 行，歌詞 {len(lines)} 行')

        def ts(t):
            ms = int(round(t * 1000))
            return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'

        prev_end = 0.0
        with open(srt_path, 'w', encoding='utf-8') as f:
            for i, d in enumerate(lines):
                start = max(prev_end, d['start'] - 0.20)
                nxt = lines[i + 1]['start'] if i + 1 < len(lines) else d['end'] + 1.0
                end = min(nxt - 0.05, d['end'] + 0.45)
                if end <= start + 0.3:
                    end = start + 0.9
                prev_end = end
                f.write(f'{i + 1}\n{ts(start)} --> {ts(end)}\n{d["jp"]}\n{zh[i]}\n\n')
        print(f'{len(lines)} 句 → {srt_path}')


if __name__ == '__main__':
    main()

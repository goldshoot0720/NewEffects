#!/usr/bin/env python3
"""把逐字填色時間軸寫成中日雙語 SRT（第一行日文、第二行繁中）。

字幕的時間直接取填色時間軸：歌詞卡在第一個字起唱的時候出現，
填色也從那裡開始，兩者不會差一拍。

用法：
    python3 tools/build-fill-srt.py <fill.json> <繁中歌詞.txt> <out.srt>
"""
import json
import sys


def ts(t):
    ms = int(round(max(0.0, t) * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def main():
    fill_path, zh_path, out_path = sys.argv[1:4]
    doc = json.load(open(fill_path, encoding='utf-8'))
    zh = [l.rstrip('\n') for l in open(zh_path, encoding='utf-8') if l.strip()]
    lines = doc['lines']
    if len(zh) != len(lines):
        raise SystemExit(f'翻譯 {len(zh)} 行，歌詞 {len(lines)} 行')
    with open(out_path, 'w', encoding='utf-8') as f:
        for i, line in enumerate(lines):
            f.write(f'{i + 1}\n{ts(line["start"])} --> {ts(line["end"])}\n{line["jp"]}\n{zh[i]}\n\n')
    print(f'{len(lines)} 句 → {out_path}')


if __name__ == '__main__':
    main()

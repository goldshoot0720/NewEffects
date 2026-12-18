#!/usr/bin/env python3
"""把 whisper-cli 的 JSON（-ojf）轉成 faster-whisper 的格式，方便餵給對齊與填色工具。

whisper.cpp 的 token 已經帶每個字的毫秒偏移（-dtw），比 faster-whisper 的詞級時間戳
在唱歌上可靠得多：整首歌一次對齊時，詞級時間戳常把整段音訊壓成零長度。

用法：
    python3 tools/whisper-cli-to-asr.py <cli.json> <out.json>
"""
import json
import sys


def main():
    src, out = sys.argv[1:3]
    doc = json.load(open(src, encoding='utf-8'))
    rows = []
    for seg in doc.get('transcription', []):
        words = []
        for t in seg.get('tokens', []):
            txt = (t.get('text') or '').strip()
            if not txt or txt.startswith('['):
                continue
            off = t.get('offsets') or {}
            s, e = off.get('from'), off.get('to')
            if s is None or e is None or e < s:
                continue
            words.append({'w': txt, 's': round(s / 1000, 3), 'e': round(e / 1000, 3)})
        if not words:
            continue
        rows.append({
            'start': words[0]['s'],
            'end': words[-1]['e'],
            'text': ''.join(w['w'] for w in words),
            'words': words,
        })
    json.dump(rows, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(rows)} 段 / {sum(len(r["words"]) for r in rows)} 個 token → {out}')


if __name__ == '__main__':
    main()

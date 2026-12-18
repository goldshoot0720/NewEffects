#!/usr/bin/env python3
"""逐句探測「青春ライン」（ハチナイ HUiT カバー）的 whisper-cli token 時間戳。

每一句：切出該句的時間窗 → whisper-cli（ja, DTW large.v3.turbo, prompt=該句歌詞）
→ 取回 token 的文字與起訖（毫秒）→ 轉成音檔的絕對秒數。

用法：
    python3 tools/probe-seishun.py [--jobs 3]
"""
import argparse
import json
import os
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/hachinai/seishun')
AUDIO = os.path.join(ROOT, 'audio/seishun-line.mp3')
LYRICS = os.path.join(REF, 'lyrics-ja.txt')
WINDOWS = os.path.join(REF, 'windows.json')
OUT = os.path.join(REF, 'asr-lines.json')
MODEL = os.path.expanduser('~/.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin')
FFMPEG = '/opt/homebrew/bin/ffmpeg'
WCLI = '/opt/homebrew/bin/whisper-cli'


def probe(item):
    idx, a, b, prompt = item
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, 'w.wav')
        subprocess.run([FFMPEG, '-v', 'error', '-y', '-ss', f'{a}', '-t', f'{b - a}',
                        '-i', AUDIO, '-ac', '1', '-ar', '16000', wav], check=True)
        out = os.path.join(d, 'o')
        subprocess.run([WCLI, '-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np',
                        '-dtw', 'large.v3.turbo', '-t', '8', '--prompt', prompt,
                        '-of', out], check=True, capture_output=True)
        j = json.load(open(out + '.json', encoding='utf-8'))
    words = []
    for seg in j.get('transcription', []):
        for t in seg.get('tokens', []):
            txt = (t.get('text') or '').strip()
            if not txt or txt.startswith('[_'):
                continue
            o = t.get('offsets') or {}
            f, to = o.get('from'), o.get('to')
            if f is None or to is None or to < f:
                continue
            words.append({'w': txt, 's': round(a + f / 1000, 3), 'e': round(a + to / 1000, 3)})
    return {'i': idx, 'words': words}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--jobs', type=int, default=3)
    args = ap.parse_args()

    lyrics = [l.strip() for l in open(LYRICS, encoding='utf-8') if l.strip()]
    windows = json.load(open(WINDOWS, encoding='utf-8'))['lines']
    if len(lyrics) != len(windows):
        raise SystemExit(f'歌詞 {len(lyrics)} 行與時間窗 {len(windows)} 個不一致')

    jobs = []
    for i, (lyric, win) in enumerate(zip(lyrics, windows)):
        a, b = win['window']
        jobs.append((i, a, b, lyric))

    results = [None] * len(jobs)
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        for res in pool.map(probe, jobs):
            results[res['i']] = res
            print(f"{res['i'] + 1:2d} {len(res['words']):3d} tokens", flush=True)

    json.dump({'note': 'whisper-cli large.v3.turbo（DTW token）：逐句開窗、帶該句歌詞提示詞；逐字時間戳',
               'lines': results}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'→ {OUT}')


if __name__ == '__main__':
    main()

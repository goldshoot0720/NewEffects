#!/usr/bin/env python3
"""「添い遂げYO-YO!!」的 whisper-cli 整首轉錄 + 帶歌詞提示詞的切窗轉錄。

輸出：
  assets/ref/jisanbasan/asr-ja.json       整首 token 時間戳（faster-whisper 格式）
  assets/ref/jisanbasan/asr-window-ja.json 逐段視窗重跑後的 token 時間戳
"""
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, 'assets/ref/jisanbasan')
AUDIO = os.path.join(ROOT, 'audio/soi-tosuge-yoyo.mp3')
WCLI = '/opt/homebrew/bin/whisper-cli'
FFMPEG = '/opt/homebrew/bin/ffmpeg'
MODEL = os.path.join(os.path.expanduser('~'), '.cache/whisper-models/ggml-large-v3-turbo-q8_0.bin')


def to_wav(src, dst, ss=None, t=None):
    cmd = [FFMPEG, '-v', 'error', '-y']
    if ss is not None:
        cmd += ['-ss', str(ss)]
    if t is not None:
        cmd += ['-t', str(t)]
    cmd += ['-i', src, '-ac', '1', '-ar', '16000', dst]
    subprocess.run(cmd, check=True)


def run_whisper(wav, prompt=None):
    """跑 whisper-cli，回傳 token 列表 [{w,s,e}]"""
    with tempfile.TemporaryDirectory() as d:
        base = os.path.join(d, 'o')
        args = [WCLI, '-m', MODEL, '-f', wav, '-l', 'ja', '-ojf', '-np', '-dtw',
                'large.v3.turbo', '-of', base]
        if prompt:
            args += ['--prompt', prompt]
        subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with open(base + '.json', encoding='utf-8') as f:
            doc = json.load(f)
    toks = []
    for seg in doc.get('transcription', []):
        for t in seg.get('tokens', []):
            txt = (t.get('text') or '').strip()
            if not txt or txt.startswith('['):
                continue
            off = t.get('offsets') or {}
            s, e = off.get('from'), off.get('to')
            if s is None or e is None or e < s:
                continue
            toks.append({'w': txt, 's': round(s / 1000, 3), 'e': round(e / 1000, 3)})
    return toks


def main():
    os.makedirs(REF, exist_ok=True)
    lyrics = open(os.path.join(REF, 'lyrics-ja.txt'), encoding='utf-8').read().strip()

    # 1) 整首帶歌詞提示詞
    wav = os.path.join(tempfile.gettempdir(), 'jbs-full.wav')
    to_wav(AUDIO, wav)
    print('整首轉錄中…', flush=True)
    toks = run_whisper(wav, prompt=lyrics[:900])
    json.dump(toks, open(os.path.join(REF, 'asr-ja.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'  → {len(toks)} 個 token', flush=True)

    # 2) 依實際歌唱區間切窗重跑
    # 視窗由整首 token 的段落推導：相鄰 token 間隔超過 1.2 秒視為換句或停頓。
    windows = []
    cur_start = 0.0
    last = None
    for t in toks:
        if last is not None and t['s'] - last['e'] > 1.2:
            windows.append((cur_start, last['e']))
            cur_start = t['s']
        last = t
    if last:
        windows.append((cur_start, last['e']))
    windows = [(round(a, 2), round(b, 2)) for a, b in windows if b - a > 0.4]
    json.dump({'note': '依整首轉錄推導的歌唱區間切窗', 'windows': windows},
              open(os.path.join(REF, 'windows.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'  → {len(windows)} 個視窗', flush=True)

    # 3) 每個視窗帶自己的歌詞重跑
    out = []
    for i, (a, b) in enumerate(windows):
        w = os.path.join(tempfile.gettempdir(), f'jbs-w{i}.wav')
        to_wav(AUDIO, w, ss=max(0, a - 1.0), t=(b - a) + 2.0)
        off = max(0, a - 1.0)
        tk = run_whisper(w, prompt=lyrics[:900])
        for t in tk:
            t['s'] += off
            t['e'] += off
        out.extend(tk)
        print(f'  視窗 {i+1}/{len(windows)}  {a:.2f}-{b:.2f}  {len(tk)} token', flush=True)
    json.dump(out, open(os.path.join(REF, 'asr-window-ja.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'→ asr-window-ja.json（{len(out)} 個 token）')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""用音量包絡找出歌聲的樂句：把整首切成「有聲段」，空白的地方就是樂句之間的換氣。

用法：python3 tools/vocal-segments.py <wav> [起] [訖] [最小空白秒]
輸出：每個有聲段的起訖與長度，方便把歌詞逐句對上去。
"""
import sys
import wave

import numpy as np

path = sys.argv[1]
start = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
end = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
gap = float(sys.argv[4]) if len(sys.argv) > 4 else 0.55

with wave.open(path, 'rb') as w:
    rate = w.getframerate()
    n = w.getnframes()
    raw = w.readframes(n)
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0

if w.getnchannels() > 1:
    data = data.reshape(-1, w.getnchannels()).mean(axis=1)

win = int(rate * 0.02)
n_win = len(data) // win
rms = np.sqrt((data[:n_win * win].reshape(n_win, win) ** 2).mean(axis=1))
t = np.arange(n_win) * win / rate

floor = np.percentile(rms, 12)
peak = np.percentile(rms, 97)
thr = max(floor * 2.6, floor + (peak - floor) * 0.16)
voiced = rms > thr

seg_start = None
segs = []
for i, v in enumerate(voiced):
    if v and seg_start is None:
        seg_start = t[i]
    elif not v and seg_start is not None:
        if t[i] - seg_start >= 0.12:
            segs.append([seg_start, t[i]])
        seg_start = None
if seg_start is not None:
    segs.append([seg_start, t[-1]])

# 把中間短於 gap 的空白併回同一段（換氣太短不算分句）
merged = []
for s in segs:
    if merged and s[0] - merged[-1][1] < gap:
        merged[-1][1] = s[1]
    else:
        merged.append(s)

print(f'門檻 {thr:.4f}（地板 {floor:.4f} 峰值 {peak:.4f}）')
for i, (s, e) in enumerate(merged):
    if e < start or s > end:
        continue
    print(f'{i:3d}  {s:7.2f} → {e:7.2f}  ({e - s:5.2f}s)')

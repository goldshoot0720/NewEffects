#!/usr/bin/env python3
"""用頻譜通量算音節起始點，用來分辨「念白」與「唱歌」。

念白（作詞・作曲・編曲）一秒約 0.5～1 個音節，歌唱的日文一句話大約每秒 4～6 個。
只要數出某個時間窗的起始點密度，就能判斷那裡是念白還是歌詞。

用法：python3 tools/onset-rate.py <wav> [起] [訖]
"""
import sys
import wave

import numpy as np

path = sys.argv[1]
start = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
end = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9

with wave.open(path, 'rb') as w:
    rate = w.getframerate()
    raw = w.readframes(w.getnframes())
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if w.getnchannels() > 1:
        data = data.reshape(-1, w.getnchannels()).mean(axis=1)

hop = int(rate * 0.01)
win = int(rate * 0.04)
n = (len(data) - win) // hop
frames = np.lib.stride_tricks.as_strided(
    data, shape=(n, win), strides=(data.strides[0] * hop, data.strides[0]))
spec = np.abs(np.fft.rfft(frames * np.hanning(win), axis=1))
freqs = np.fft.rfftfreq(win, 1 / rate)
band = (freqs >= 250) & (freqs <= 4000)
spec = spec[:, band]
log = np.log1p(spec * 400)

flux = np.maximum(0, np.diff(log, axis=0)).sum(axis=1)
times = np.arange(len(flux)) * hop / rate + win / 2 / rate

# 自適應門檻：局部中位數的倍數
local = flux.copy()
k = 150
pad = np.pad(local, (k, k), mode='edge')
for i in range(len(local)):
    local[i] = np.median(pad[i:i + 2 * k])
thr = local * 2.6 + 1.0
peaks = []
i = 0
while i < len(flux):
    if flux[i] > thr[i]:
        j = i
        while j + 1 < len(flux) and flux[j + 1] > thr[j + 1]:
            j += 1
        peaks.append((times[i], flux[i]))
        i = j + 1
    else:
        i += 1

# 同一個音節的最後一個峰值間隔太近就合併
merged = []
for t, v in peaks:
    if merged and t - merged[-1][0] < 0.09:
        continue
    merged.append((t, v))

print(f'起始點 {len(merged)} 個（{start:.0f}–{end:.0f}s）')
for base in range(int(start), int(end), 1):
    hits = [t for t, v in merged if base <= t < base + 1.0]
    print(f'{base:7.1f}s  {len(hits):2d} 音節  ' + ' '.join(f'{t:.2f}' for t in hits))

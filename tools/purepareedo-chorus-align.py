#!/usr/bin/env python3
"""把兩處副歌互相對齊，取得它們之間的時間差。

副歌是英文和聲「Pure! Pure! Pure! Pure parade! / Pure! Pure! Pure!」，
whisper 只有在英文模式、而且只對第二處副歌時聽得出每一聲 Pure 的時間
（第一處副歌會整段幻聽）。因此用聲學比對兩處副歌的包絡，
把第二處已知的 Pure 時間搬到第一處。

比對方式：取兩段人聲頻帶包絡，用正規化相關找出位移；再驗證位移後
兩段包絡的相關係數最高。

用法：/usr/bin/python3 tools/purepareedo-chorus-align.py
輸出： .zwork/purepareedo/chorus-align.json
"""
import json
import os
import subprocess

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, '.zwork/purepareedo')
AUDIO = os.path.join(WORK, 'source.mp3')

HOP = 0.005
BAND = (180, 3200)


def load(lo, hi):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-ss', str(lo), '-t', str(hi - lo), '-i', AUDIO,
         '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32), 16000


def envelope(lo, hi):
    x, rate = load(lo, hi)
    hop = int(rate * HOP)
    n = len(x) // hop
    frames = x[:n * hop].reshape(n, hop) * np.hanning(hop)
    spec = np.abs(np.fft.rfft(frames, axis=1))
    freqs = np.fft.rfftfreq(hop, 1 / rate)
    band = spec[:, (freqs >= BAND[0]) & (freqs <= BAND[1])].sum(axis=1)
    env = np.convolve(band, np.ones(5) / 5, mode='same')
    # 去掉慢速起伏，只留音節等級的節奏
    env = env - np.convolve(env, np.ones(int(0.6 / HOP)) / int(0.6 / HOP), mode='same')
    return env / (np.abs(env).max() + 1e-9)


def main():
    c1 = envelope(12.0, 26.0)
    c2 = envelope(79.0, 93.5)
    n = min(len(c1), len(c2))
    best = None
    for shift in range(-int(2.0 / HOP), int(2.0 / HOP)):
        if shift >= 0:
            a, b = c1[:n - shift], c2[shift:]
        else:
            a, b = c1[-shift:], c2[:n + shift]
        m = min(len(a), len(b))
        if m < int(6.0 / HOP):
            continue
        corr = float(np.dot(a[:m], b[:m]) / (np.linalg.norm(a[:m]) * np.linalg.norm(b[:m]) + 1e-9))
        if best is None or corr > best[1]:
            best = (shift, corr)
    shift, corr = best
    offset = 79.0 - 12.0 + shift * HOP
    print(f'最佳位移 {shift * HOP:+.3f}s，相關係數 {corr:.3f}')
    print(f'→ chorus2 的時間減去 {offset:.3f}s 對應到 chorus1')

    # 第二處副歌的 Pure 時間（英文模式 DTW 結果）
    pure2 = [79.52, 81.51, 83.52, 85.53, 87.54, 89.55]
    pure1 = [round(t - offset, 3) for t in pure2]
    print('chorus2 Pure', pure2)
    print('chorus1 Pure', pure1)
    out = {'offset': round(offset, 3), 'corr': round(corr, 4),
           'pure2': pure2, 'pure1': pure1}
    with open(os.path.join(WORK, 'chorus-align.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('→', os.path.join(WORK, 'chorus-align.json'))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""分析「プレパラレード」兩處副歌的結構：切出音節核心、找出兩段之間的停頓，
並用兩處副歌互相對齊，確認兩次的節奏是否一致。

副歌是快板的英文和聲「Pure! Pure! Pure! Pure parade! / Pure! Pure! Pure!」，
whisper 對著日文歌詞提示詞聽不出來，只有羅馬字提示詞能聽到 "Pure"，
但 DTW 會把重複的 Pure 擠在同一秒，所以這裡改用聲學分析。

用法：/usr/bin/python3 tools/purepareedo-chorus.py
輸出： .zwork/purepareedo/chorus.json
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
MIN_GAP = 0.13


def load(lo, hi):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-ss', str(lo), '-t', str(hi - lo), '-i', AUDIO,
         '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32), 16000


def envelope(lo, hi):
    """人聲頻帶的短時能量包絡（每 HOP 秒一格）。"""
    x, rate = load(lo, hi)
    hop = int(rate * HOP)
    n = len(x) // hop
    frames = x[:n * hop].reshape(n, hop) * np.hanning(hop)
    spec = np.abs(np.fft.rfft(frames, axis=1))
    freqs = np.fft.rfftfreq(hop, 1 / rate)
    band = spec[:, (freqs >= BAND[0]) & (freqs <= BAND[1])].sum(axis=1)
    return np.convolve(band, np.ones(5) / 5, mode='same')


def nuclei(env, lo):
    """在包絡上取音節核心：局部極大、且高於附近的背景中位數。"""
    win = int(0.5 / HOP)
    local = np.empty_like(env)
    for i in range(len(env)):
        a, b = max(0, i - win), min(len(env), i + win)
        local[i] = np.median(env[a:b])
    out = []
    for i in range(2, len(env) - 2):
        if env[i] <= env[i - 1] or env[i] < env[i + 1]:
            continue
        if env[i] < local[i] * 1.30:
            continue
        t = lo + i * HOP
        if out and t - out[-1] < MIN_GAP:
            if env[i] > env[int((out[-1] - lo) / HOP)]:
                out[-1] = t
            continue
        out.append(round(t, 3))
    return out


def split_point(env, lo):
    """找出副歌中間最長的一段低能量（兩句之間的停頓）。"""
    n = len(env)
    win = int(0.25 / HOP)
    # 每 0.1 秒一格的低能量統計
    step = int(0.1 / HOP)
    lows = []
    for i in range(0, n - win, step):
        lows.append((float(env[i:i + win].mean()), lo + i * HOP))
    lows.sort()
    # 只在副歌中段找最低點，避免挑到起頭或結尾
    mid = [v for v in lows if v[1] > lo + 3.0]
    return mid[:1]


def main():
    blocks = [('chorus1', 13.0, 25.2), ('chorus2', 80.0, 93.0)]
    result = {}
    for name, lo, hi in blocks:
        env = envelope(lo, hi)
        marks = nuclei(env, lo)
        result[name] = {'from': lo, 'to': hi, 'nuclei': marks}
        gaps = [round(marks[i + 1] - marks[i], 3) for i in range(len(marks) - 1)]
        print(f'=== {name} {lo}-{hi}s：{len(marks)} 個音節核心 ===')
        print(marks)
        print('間隔', gaps)
        quiet = split_point(env, lo)
        print('最低能量點', quiet)
    with open(os.path.join(WORK, 'chorus.json'), 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print('→', os.path.join(WORK, 'chorus.json'))


if __name__ == '__main__':
    main()

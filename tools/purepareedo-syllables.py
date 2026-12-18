#!/usr/bin/env python3
"""找出「プレパラレード」兩處副歌的音節核心（syllable nuclei）。

副歌是快板的英文和聲「Pure! Pure! Pure! Pure parade! / Pure! Pure! Pure!」，
whisper 對著日文歌詞提示詞聽不出來，只有羅馬字提示詞能聽到 "Pure"，
但 DTW 仍會把重複的 Pure 擠在同一秒。

這裡改用聲學：取 200–3500 Hz 的人聲頻帶，算短時能量與平滑包絡，
在包絡的局部極大（高於局部中位數）上取音節核心，並用最小間隔去重。
輸出的核心時間就是副歌每一個音節的起唱點。

用法：/usr/bin/python3 tools/purepareedo-syllables.py
輸出： .zwork/purepareedo/syllables.json
"""
import json
import os
import subprocess

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, '.zwork/purepareedo')
AUDIO = os.path.join(WORK, 'source.mp3')

# 兩處副歌的範圍：第一段 13.0–23.7 秒，第二段 79.3–89.5 秒。
REGIONS = [('chorus1', 13.0, 23.7), ('chorus2', 79.3, 89.5)]
HOP = 0.005          # 分析窗跳動 5 毫秒
BAND = (200, 3500)   # 人聲頻帶
MIN_GAP = 0.115      # 音節核心之間的最小間隔


def load(lo, hi):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-ss', str(lo), '-t', str(hi - lo), '-i', AUDIO,
         '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32), 16000


def nuclei(lo, hi):
    x, rate = load(lo, hi)
    hop = int(rate * HOP)
    n = len(x) // hop
    frames = x[:n * hop].reshape(n, hop) * np.hanning(hop)
    spec = np.abs(np.fft.rfft(frames, axis=1))
    freqs = np.fft.rfftfreq(hop, 1 / rate)
    band = spec[:, (freqs >= BAND[0]) & (freqs <= BAND[1])].sum(axis=1)
    # 先用移動平均抹掉單一音節的振幅起伏，再在平滑包絡上取極大。
    k = np.ones(9) / 9
    env = np.convolve(band, k, mode='same')
    # 局部基準：每 0.5 秒窗的中位數，音節核心要比當地背景高出一定幅度。
    win = int(0.5 / HOP)
    local = np.empty_like(env)
    for i in range(len(env)):
        a, b = max(0, i - win), min(len(env), i + win)
        local[i] = np.median(env[a:b])
    out = []
    for i in range(2, len(env) - 2):
        if env[i] <= env[i - 1] or env[i] < env[i + 1]:
            continue
        if env[i] < local[i] * 1.35:
            continue
        t = lo + i * HOP
        if out and t - out[-1] < MIN_GAP:
            if env[i] > env[int((out[-1] - lo) / HOP)]:
                out[-1] = t
            continue
        out.append(t)
    return out


def main():
    result = {}
    for name, lo, hi in REGIONS:
        marks = nuclei(lo, hi)
        result[name] = marks
        gaps = [round(marks[i + 1] - marks[i], 3) for i in range(len(marks) - 1)]
        print(f'=== {name} {lo}-{hi}s：{len(marks)} 個音節核心 ===')
        print([round(m, 3) for m in marks])
        print('間隔', gaps)
    with open(os.path.join(WORK, 'syllables.json'), 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print('→', os.path.join(WORK, 'syllables.json'))


if __name__ == '__main__':
    main()

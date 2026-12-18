# 世界に一つだけの花（SMAP 原唱／松永依織 カバー）

這首是 SMAP 為富士電視劇《世界の中心で、愛をさけぶ》寫的主題歌，封面由 RIOT MUSIC 的松永依織演唱。歌詞 PV 收錄索引 127。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `audio/世界に一つだけの花.mp3` | 使用者提供的音源，282.45 秒 |
| `subtitles/世界に一つだけの花.srt` | 38 段日中雙語字幕（第一行日文、第二行繁中） |
| `lyrics-ja.txt` / `lyrics-zh.txt` | 38 行日文原文與繁中翻譯 |
| `asr-ja.json` | whisper-cli 整首轉錄的 token 時間戳（已剔除幻聽區間） |
| `asr-window-ja.json` | 依實際歌唱區間切窗重跑的 token 時間戳 |
| `asr-line.json` | 逐句開視窗重跑後的每句起唱與逐字時間 |
| `timings-ja.json` | 每句的起唱與收尾 |
| `fill-ja.json` | 逐字填色時間軸（pv.js 的卡拉OK填色用） |
| `group.png` | 六位角色的群像主視覺（1920×1080） |

## 對時的做法

整首帶歌詞提示詞跑一次 `whisper-cli`（large-v3-turbo、DTW token 時間戳）時，這首歌有兩個坑：

1. 前奏 0–30 秒與間奏 114–133 秒沒有歌聲，whisper 卻把提示詞裡的歌詞當成幻聽唱出來，時間軸會整段錯位。
2. 段落邊界上的 token 會被壓成同一個時間（例如 162.40 秒同時塞進八個字），逐字填色會整段停住。

因此改成：

- 依實際歌唱區間切成九個 window（28–53／53–73／73–92／92–115／133–153／153–172／172–192／192–215／215–236 秒），每個 window 用自己那段歌詞當提示詞重跑一次，token 存成 `asr-window-ja.json`。
- 把整首 token 與 window token 依文字做 Levenshtein 對齊，整首 token 被壓成零長度的，改用 window 版同一文字的時間。
- 逐句再開小視窗（前後各 2 秒）帶該句歌詞重跑一次，核對每句的起唱與收尾，結果存成 `asr-line.json`。

最後 `node tools/build-hana-subtitles.mjs` 把逐字時間寫成 `fill-ja.json`，並輸出中日雙語 SRT：歌詞卡在人聲進來前 0.25 秒就上，填色則從該句第一個字真正唱到的瞬間才開始。

## 重建

```bash
python3 tools/retime-hana-lines.py   # 逐句視窗重跑 → asr-line.json
node tools/build-hana-subtitles.mjs  # → timings-ja.json / fill-ja.json / subtitles/世界に一つだけの花.srt
```

## 人物

六位 RIOT MUSIC 的官方角色卡（原始圖在 `assets/ref/riot/blitzwing/`）：

| 索引 | 角色 | 卡檔 |
| ---: | --- | --- |
| 0 | 松永依織（主唱） | `iori.png` |
| 1 | 蜜乃木ジル | `jill.png` |
| 2 | 道明寺ここあ | `cocoa.png` |
| 3 | 髑髏てにす | `tenisu.png` |
| 4 | 山ン本のぶり | `noburi.png` |
| 5 | 玉藻なすこ | `nasuko.png` |

`python3 tools/cutout-blitzwing.py` 去背成 `assets/ref/cast/blitzwing-0.png`～`blitzwing-5.png` 並更新 `cast.json`；`node tools/build-blitzwing-group.mjs` 拼出群像 `group.png`（3×2，主唱站前排正中央）。

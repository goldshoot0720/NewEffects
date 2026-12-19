# 上を向いて歩こう covered by 午前二時のねむ

這首是坂本九 1961 年的成名曲〈上を向いて歩こう〉（作詞 永六輔、作曲・編曲 中村八大），
英文圈以〈SUKIYAKI〉之名流通。本目錄保存的是 [午前二時のねむ／Nemu at 2AM](https://www.youtube.com/watch?v=5ZrJcLh2ykM)
的 AI 伴奏封面：Vocal 午前二時のねむ、Arrangement Secret P & AI-assisted、Illust MidJourney。

| 檔案 | 內容 |
| --- | --- |
| `cover.jpg` | 音源 MV 的縮圖（1280×720），版權屬原作者 |
| `frame-01.jpg` | MV 第一秒的定格，沒有歌詞文字，角色切圖的來源 |
| `version-1-mv.jpg` | 同上，使用者提供的參考圖 |
| `version-2-desk.jpg` | 同一首歌的另一支 AI MV（桌面夜景） |
| `version-3-idolpop.jpg` | Idolpop Arrangement 版本的封面 |
| `version-4-reisa.jpg` | 《ブルーアーカイブ》宇沢レイサ的 AI COVER 版本封面 |
| `moon.png` / `star-1.png` / `star-2.png` | 從 MV 原圖去背的月牙與星星 |
| `lyrics-ja.txt` | 日文歌詞原文（22 行 + 末句重複，共 23 段） |
| `translations-zh.json` | 繁體中文對照 |

## 重建流程

```bash
# 角色去背（透明立繪 assets/ref/cast/nemu-0.png）與月牙、星星
node tools/cutout-nemu.mjs
# 主視覺 assets/ref/nemu-group.png（1920×1080 夜空與女孩）
node tools/build-nemu-group.mjs
# 雙語字幕與逐字填色時間軸
node tools/asr-window.mjs "audio/上を向いて歩こう covered by 午前二時のねむ.mp3" 0 170 "" .zwork/nemu/asr.json
node tools/build-sukiyaki-subtitles.mjs
```

對時用 whisper.cpp（large.v3-turbo，DTW token 時間）。整首先跑一次，弱對齊的句子另外切窗
加歌詞提示詞重聽，再由 `tools/build-sukiyaki-subtitles.mjs` 逐句對齊。

# バイバイYESTERDAY（暗殺教室 第2期 新OP）

TVアニメ「暗殺教室 第2期」新オープニング・テーマ。歌：3年E組うた担（渚＆茅野＆業＆磯貝＆前原）、
作詞：藤林聖子、作曲：三原康司（フレデリック）、編曲：フレデリック・本間昭光。2016 年 5 月 25 日單曲發行。

## 音源與歌詞

- 音檔：`audio/bye-bye-yesterday.mp3`（使用者提供，248.80 秒）。
- 日文原文：`bye-bye-yesterday-lyrics-ja.txt`（使用者貼的版本，保留「楽しい時間(とき)も　修了(終わる)」的注音）。
- 繁體中文翻譯：`bye-bye-yesterday-lyrics-zh.txt`。
- 雙語字幕：`subtitles/bye-bye-yesterday.srt`（每段第一行日文、第二行繁中）。
- 逐字填色時間軸：`bye-bye-yesterday.json`（pv.js 與 v2.html 共用）。

## 人物

官方角色頁 [TVアニメ「暗殺教室」公式 キャラクター](https://www.ansatsu-anime.com/2014-2016/character/)
的立繪（535×約1000，自帶 alpha）：

| 索引 | key | 座號 | 姓名 | 聲優 | 官方頁 |
| --- | --- | --- | --- | --- | --- |
| 0 | nagisa | E-11 | 潮田渚 | 渕上舞 | https://www.ansatsu-anime.com/2014-2016/character/chara/chara_e11.php |
| 1 | kaede | E-7 | 茅野カエデ | 洲崎綾 | https://www.ansatsu-classroom.com/… → `chara_e7.php` |
| 2 | karuma | E-1 | 赤羽業 | 岡本信彦 | `chara_e1.php` |
| 3 | yuma | E-2 | 磯貝悠馬 | 逢坂良太 | `chara_e2.php` |
| 4 | haruto | E-22 | 前原陽斗 | 浅沼晋太郎 | `chara_e22.php` |

立繪來源：`https://www.ansatsu-anime.com/2014-2016/character/chara/img/chara_eNN.png`

切圖在 `assets/ref/cast/ansatsu-0.png`～`ansatsu-4.png`（已擺好姿勢，cast.json 標 `intact`），
主視覺群像 `group.png`（1920×1080）。

## 重跑流程

```bash
node tools/fetch-ansatsu.mjs                      # 官方立繪 → assets/ref/ansatsu/
python3 tools/register-ansatsu-cast.py            # 切圖 + cast.json + portraits.webp
node tools/build-ansatsu-group.mjs                # 群像主視覺 + 臉部座標

node tools/probe-bye-bye-yesterday.mjs             # 整首多視窗 whisper-cli
node tools/probe-bye-bye-yesterday-prompt.mjs      # 英文段落帶歌詞提示詞重跑
node tools/merge-bye-bye-yesterday-asr.mjs         # 合併成時間有序的 token
node tools/build-bye-bye-yesterday-fill.mjs        # 逐字填色時間軸 + 雙語字幕
```

## 對時筆記

- 副歌與 YESTERDAY 都是英文，不帶提示詞時 whisper 會聽成片假名（「エスタディ」「クー」「スクール」「タイム」），
  帶歌詞提示詞才轉得出 YE／STE／R／DAY 與原本的英文字母。
- 「バイバイバイ」唱的是 bye bye bye，三個音的區間依帶提示詞的 DTW token 時間寫在
  `tools/build-bye-bye-yesterday-fill.mjs` 的 `PATCH`。
- 「終了(終わる)」的讀音帶著漢字，pv.js 的 `tokenize()` 不會當成注音，
  整句十一格都要時間，逐字時間寫在同一支腳本的 `FULL`。
- 歌詞卡比人聲早 0.2 秒上卡，填色仍從第一個字真正唱到的那一格開始。

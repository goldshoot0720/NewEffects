# 龍ヶ嬢七々々の埋蔵金（TVアニメ 2014 / A-1 Pictures）

本資料夾收錄這部作品的歌詞與時間軸資料，以及官方角色頁圖。

## バタフライエフェクト（OP／私立恵比寿中学）

- 音源：`audio/butterfly-effect.mp3`（使用者提供的 MV 音檔，277.99 秒）。
  2014 年 6 月 4 日發行的單曲主打歌，也是這部作品的片頭曲（作詞・作曲・編曲 U-re:x）。
- 歌詞：`lyrics-ja.txt`（使用者貼的 55 行官方日文原文）與 `lyrics-zh.txt`（繁體中文翻譯，逐行對應）。
- 逐字填色時間軸：`butterfly-effect.json`；日中雙語字幕：`subtitles/butterfly-effect.srt`
  （歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始）。

### 對時流程

整首一次跑 whisper-cli 會整段幻聽（反覆輸出「作詞・作曲・編曲　初音ミク」），帶歌詞提示詞
也一樣；只有切成視窗才轉得準，因此這首歌用切窗跑再挑幾段複核：

1. `node tools/probe-butterfly-windows.mjs` — 每 38 秒切一窗、每窗 40 秒，
   只收每窗中央 38 秒的 token，輸出 `.zwork/butterfly/asr.json`。
2. 幻聽的三段另外複核：`PROBE_AUDIO=.zwork/butterfly/source.mp3 node tools/probe-window.mjs 25 41`
   （開頭四句）、`… probe-window.mjs 176 212 "<最後一段副歌的歌詞>"`（帶提示詞）、
   `… probe-window.mjs 220 234` 與 `… probe-window.mjs 234 248`（結尾三句）。
3. `python3 tools/patch-butterfly-asr.py` — 把上面可信的視窗合成 `.zwork/butterfly/asr-fixed.json`。
4. `node tools/build-butterfly-subtitles.mjs` — 每句的時間窗逐句對過音訊，產生逐字填色時間
   `butterfly-effect.json` 與雙語字幕 `subtitles/butterfly-effect.srt`。

### 這支 MV 的兩個英文段

- 開頭第一句在 MV 裡唱成英文「This morning」，人聲 27.4 秒才進來；
  官方歌詞表寫成片假名「ディス モー二ング…目覚めた瞬間」，字幕照歌詞表走。
- 結尾三句在 MV 裡唱成「信じてよ / Beautiful dreamer / 「私」はここだよ /
  信じたい / Beautiful dreamer」，同樣以官方歌詞表的片假名「ビューティフルドリーマー」顯示。
- 152–176 秒與 204–225 秒是器樂，不掛歌詞。

## 微かな密かな確かなミライ（ED／スフィア）

- 音源：`audio/mokuka-michika-tashikana-mirai.mp3`（使用者提供的 MP3，286.29 秒，178 kbps）。
  錄音開頭有 12.24 秒的靜音，人聲從 12.24 秒才進來；196–218 秒之間是器樂，
  第 27 句〈果てしなくて 永遠じゃなくて 手に入れたい〉自 218 秒起唱。
- 歌詞：`mokuka-michika-tashikana-mirai-ja.txt`（使用者貼的 33 行日文原文）與
  `mokuka-michika-tashikana-mirai-zh.txt`（繁體中文翻譯，逐行對應）。
- 逐字填色時間軸：`mokuka-michika-tashikana-mirai.json`；
  日中雙語字幕：`subtitles/mokuka-michika-tashikana-mirai.srt`（字幕比人聲早 0.2 秒上卡）。

### 對時流程

整首一次跑 ASR 時，兩個引擎都會整段幻聽（whisper.cpp 反覆輸出「作詞・作曲・編曲」
「ご視聴ありがとうございました」，faster-whisper 輸出「次回予告」「お疲れ様でした」）；
只有切成 30 秒視窗才逐句轉得準，因此這首歌用多視窗共識：

1. `node tools/probe-ryugajo.mjs` — whisper.cpp（large-v3-turbo，DTW token 時間）
   每 15 秒開一個 30 秒視窗，輸出 `.zwork/ryugajo/asr-multi.json`。
2. `node tools/probe-ryugajo-prompt.mjs` — 開頭那一句（出逢って目覚めた未来 胸を駆け）
   不帶提示詞會只認到一半，帶歌詞提示詞的 12–42 秒視窗反而轉得準，補進同一個檔案。
3. faster-whisper（large-v3-turbo）跑同一組視窗，輸出 `.zwork/ryugajo/fw-multi.json`。
4. `node tools/merge-ryugajo-asr.mjs both-multi.json` — 合併兩個引擎的視窗（重疊區只留第一次）。
5. `python3 tools/build-fill.py …` 先做粗對齊，產生每句的時間窗。
6. `python3 tools/consensus-ryugajo-asr.py both-multi.json` — 每個視窗各自把歌詞
   逐字對齊（Levenshtein），逐字收所有視窗的觀測再取中位數。
7. `python3 tools/build-fill.py assets/ref/nanana/mokuka-michika-tashikana-mirai-ja.txt
   assets/ref/nanana/mokuka-michika-tashikana-mirai-zh.txt .zwork/ryugajo/asr-consensus.json
   assets/ref/nanana/mokuka-michika-tashikana-mirai.json subtitles/mokuka-michika-tashikana-mirai.srt`

共識時的兩個限制：觀測時間離自己那句的粗時間窗超過 4 秒就不算；12.24 秒以前是靜音，
落在裡面的都是幻聽。

## 角色素材

- 官方角色頁：<https://www.nanana.tv/character/>，人物圖在 `img/main/chara01.png`～`chara15.png`
  （980×700，PNG 已含透明背景，左側是姓名與介紹、右側是站姿全身像）。
  本資料夾的 `chara01.png`～`chara15.png` 就是這些官方圖。
- 去背切圖在 `assets/ref/cast/nanana-0.png`～`nanana-14.png`，登錄於
  `assets/ref/cast/cast.json` 的 `nanana` 群（`tools/register-nanana-cast.py`）。
- 十五人的合圖是 `group.png`（1920×1080），`pv.js` 的 `ARTS.nanana` 用它做主視覺。

| 索引 | 角色 | 官方圖 |
| ---: | --- | --- |
| 0 | 八真重護 | chara01.png |
| 1 | 龍ヶ嬢七々々 | chara02.png |
| 2 | 壱級天災 | chara03.png |
| 3 | 星埜ダルク | chara04.png |
| 4 | 唯我一心 | chara05.png |
| 5 | 茨夕 | chara06.png |
| 6 | 徒然影虎 | chara07.png |
| 7 | 不義雪姫 | chara08.png |
| 8 | 椴松鷲 | chara09.png |
| 9 | 真幌肆季 | chara10.png |
| 10 | 夢路百合香 | chara11.png |
| 11 | 黒須参差 | chara12.png |
| 12 | 辻深鉄之進 | chara13.png |
| 13 | 吉野咲希 | chara14.png |
| 14 | 戦場緋夜 | chara15.png |

©2014 Kazuma Ootorino・Akaringo ©2014 鳳乃一真・eb!刊／七重島総合警備保障

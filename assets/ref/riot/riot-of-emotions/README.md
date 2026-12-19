# One for Everything：道明寺ここあ・芦澤サキ・松永依織・長瀬有花・凪原涼菜

RIOT MUSIC 首張正規迷你專輯《RIOT OF EMOTIONS》（GOOM STUDIO，2021-09-29）的集合曲。
PV 編號 166（依播放器分類與曲目順序），長度 309.38 秒。

## 素材

- 音源：使用者提供的官方 MV 音軌 `audio/one-for-everything.mp3`（7,405,754 bytes，5:09）。
- 日文原文：使用者貼上的歌詞，依實際唱出的樂句拆成 51 句，寫在 `lyrics-ja.txt`；副歌第二次出現也逐句收錄。
- 繁中翻譯：本專案翻譯，逐句對應，寫在 `lyrics-zh.txt`。
- 人物：RIOT MUSIC 官方網站每位藝人的角色視覺（`/_assets/images/pages/artist/detail/<slug>_pc.png`，
  本來就帶透明背景的整張立繪），由 `tools/cutout-riotemotions.py` 裁掉留白、定位頭部，
  輸出 `assets/ref/cast/riotem-0..4.png` 與 `assets/ref/cast/cast.json` 的 `riotemotions` 分頁。
  取材對應：cocoa＝道明寺ここあ、saki＝芦澤サキ、iori＝松永依織、yuka＝長瀬有花、suzuna＝凪原涼菜。
- 專輯封面：<https://riot-music.com/wp-content/uploads/2022/03/jacket-1952x2000.jpg>（Laru 繪製，僅作參考）。

## 卡司

五位主唱各用一張自己的官方立繪：道明寺ここあ（主唱，索引 0）、芦澤サキ、松永依織、長瀬有花、凪原涼菜。
`centers` 設為五人，字卡（typo）分鏡會輪流換人；名牌用官方日文姓名。
這首是五人的合唱，不走 RIOT MUSIC 專屬的共用名單（`riot` 分頁），而是另開 `riotemotions` 分頁，
分類也獨立為「RIOT OF EMOTIONS」，避免把沒唱這首歌的藝人也放進畫面。

## 字幕時間軸

`timings-ja.json` 是整句字幕的共同時間軸；`final: true` 表示輸出 SRT 時不再額外提前或延長。
時間軸由 faster-whisper（large-v3-turbo，帶歌詞提示）對到音訊，再用
`tools/align-lyrics.py` 把日文歌詞逐字對上 ASR 的詞級時間戳得到。

第一句起唱時間是人工校正過的：整首前奏（0–29.7 秒）ASR 會把樂器聲聽成
「ご視聴ありがとうございました」一類的幻覺字串，因此第一句的起點改用實際起唱點 29.72 秒，
結尾 33.20 秒（第二句 33.25 秒起唱，兩句不得重疊）。

```bash
node tools/build-riotemotions-fill.mjs
```

## 逐字填色

`fill-ja.json` 記每句的起唱／唱完，以及每個字（空白與標點不算）唱到的時間，兩個播放器共用。

- 由 `tools/build-riotemotions-fill.mjs` 產生：整首歌一次做單調對齊，避免逐句開視窗時把別句的字配到這句；
  覆蓋率不足的句子退回句框內均勻分配（副歌、拖音與口白多屬這一類）。
- `fill-overrides.json` 留給需要手工重建的句子，目前為空。
- 填色的字數規則跟 `LyricText.clean` 一致：空白、標點與符號（`\p{P}\p{S}`）都沒有時間。

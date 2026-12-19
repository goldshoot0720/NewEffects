# soldier game（rufome 歌ってみた）

## 歌曲

- 原曲是《ラブライブ！School idol project》的形象歌〈soldier game〉，2012 年 7 月 25 日收錄於西木野真姫（CV.Pile）・園田海未（CV.三森すずこ）・絢瀬絵里（CV.南條愛乃）的三人單曲；作詞 畑亜貴，作曲・編曲 若林充。
- 本 PV 使用的是 rufome（五十嵐梨花・倉持みると・ソフィア・ヴァレンタイン）的歌ってみた版，2023 年 11 月 19 日發布於[五十嵐梨花的頻道](https://www.youtube.com/watch?v=HkpORKURwqI)。MV 封面與繪師（れーかるる 様）見 `rufome-cover.png`。
- 音源為使用者提供的 MP3（`audio/soldier-game.mp3`，223.643 秒），音訊內嵌的說明欄保留了原曲、繪師、混音與三位主唱的連結。
- PV 編號 254，第二版播放器 ID `SoldierGameRufome`。歌詞 PV 與人物 PV 都使用 rufome 三人，主唱預設為五十嵐梨花。

## 歌詞與時間軸

- `lyrics-ja.txt` 保存使用者提供的 37 行日文原文（含 `Three,two,one,zero!` 的倒數與英文段落），`lyrics-zh.txt` 是逐句對照的繁體中文翻譯。
- 時間軸以 whisper-cli（large-v3-turbo，DTW token 時間）對到音訊後產生，分兩份取捨：
  - **整首一次跑**（`-mc 0`，不帶上下文）：連續不漂，句子邊界最準。
  - **每句各開一個視窗**：整首跑壞的句子靠它補。
  兩份都以文字完全相同的配對為準，句子各自擇優；`node tools/build-soldier-game.mjs` 產生 `soldier-game.json`（逐字填色）與 `subtitles/soldier-game.srt`（中日雙語字幕），`node tools/test-soldier-fill.mjs` 檢查字數、時間與重疊。
- 兩份 ASR 都對不上的地方用人工句框：
  - **開頭 0–17 秒**是前奏，whisper 會幻聽成「作詞・作曲・編曲」（同樣的幻聽在原曲錄音上也會出現）。倒數 `Three,two,one,zero!` 約在 17.0–25.0 秒，其後「ここで登場」25.0–27.0 秒。
  - **副歌前的倒數**（73.8–90.0 秒）整段聽不出字，只在 90.0–92.0 秒聽得到「つぎの作戦」。
  - **140–149 秒**有 "Come on!" 的喊聲，160.3 秒之後才進「いまが勝負よ!」。
- 字幕比人聲早 0.2 秒上卡、唱完後多留 0.45 秒，逐字填色則跟著每個字真正唱到的時間走。

## 人物素材

- 三張全身立繪取自[にじさんじ官方個人頁](https://www.nijisanji.jp/talents/l/)（`rika-full.png`、`meruto-full.png`、`sophia-full.png`，原圖已含 alpha）。
- `python3 tools/cutout-rufome.py` 依 alpha 取最大連通塊、裁掉透明邊界並補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/rufome-0.png`～`rufome-2.png`，登錄 `cast.json` 的 `rufome` 群（頭像編號 793–795），並把三人並排合成 960×720 的合圖 `cover.png` 當歌詞 PV 的主視覺。

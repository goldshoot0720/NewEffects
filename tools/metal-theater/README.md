# 鋒兄音樂劇場 · Metal 重繪版

這套離線渲染器在 macOS 上輸出二十二支有聲 MP4。角色、服裝、道具、燈光和字幕由程式繪製，僅需劇場的時間表與各片原音。影片不依賴瀏覽器或三視圖的原始路徑。

## 重新繪製

在配備 Metal 的 Apple Silicon Mac 上使用 Xcode Command Line Tools、Node.js、FFmpeg 和 ffprobe。影片編碼使用 FFmpeg 的 h264_videotoolbox。已在 Apple M4 以 Apple Clang 21 與 Node.js 24 實測。中文字型使用蘋方，日文使用 Hiragino Sans。

從專案根目錄執行下列命令。第一行只輸出三張預覽，數字代表從零開始計算的影格。第二行輸出整首歌，第三行輸出全部二十二部。

```bash
bash tools/metal-theater/render.sh third-year 182 2256 6346
bash tools/metal-theater/render.sh gemini
bash tools/metal-theater/render.sh all
```

預設成片放在 ~/Movies/NewEffects-Metal/成片，預覽放在同層的「預覽」。設定環境變數 OUT 可改到其他目錄，建議使用絕對路徑。重新輸出會更新同名影片，既有網站與 GitHub Releases 保持原狀。

| 代號 | 作品 | 規格 |
| --- | --- | --- |
| third-year | 三年的見異思遷 | 1920 × 1080，30 fps |
| gemini | Gemini認為妳出現幻覺 | 1920 × 1080，30 fps |
| minimax | 畫圖拍片找我呀 | 1920 × 1080，30 fps |
| agi | 小大老師・小章魚・AGI | 1920 × 1080，30 fps |
| duet | 請叫我的名字 | 1920 × 1080，30 fps |
| lottery | 統一發票頭獎得主鋒兄・威力彩頭獎得主塗哥 | 1920 × 1080，30 fps |
| taipei | 台北有鋒兄真好 | 1920 × 1080，24 fps |
| penguin | 愛拼不會贏 | 1440 × 1080，30 fps，4:3 |
| exam | 高考三級資訊處理榜首鋒兄小劇場 | 1920 × 1080，24 fps |
| tori | ドライブイン鳥 | 1920 × 1080，30 fps |
| ika | イカの魂無駄にはしない | 1920 × 1080，30 fps |
| rap | DEAD or RAP！！！ | 1920 × 1080，30 fps |
| arcade | サガ・アーケードラップ | 1920 × 1080，30 fps |
| engagement | 退婚流 | 1920 × 1080，30 fps |
| wedding | 最瞎結婚理由 | 1920 × 1080，30 fps |
| evolution | 鋒兄進化 Show！🔥 | 1920 × 1080，30 fps |
| bubu | 喵布布本喵掉的毛 | 1920 × 1080，30 fps |
| plumbing | 水電進化 Show | 1920 × 1080，30 fps |
| century | 鋒塗力百年夢 | 1920 × 1080，30 fps |
| yearbook | 我與國中畢業紀念冊的對話 | 1920 × 1080，30 fps |
| prince | 塗哥水電王子爆紅 | 1920 × 1080，30 fps |
| legend | 鋒兄的傳奇人生 | 1920 × 1080，30 fps |

## 配音版本

《退婚流》、《高考三級資訊處理榜首鋒兄小劇場》和《請叫我的名字》支援 `DUB=zh-TW`（預設國語）、`nan`（台語）、`hak`（客語）、`en`、`ja` 和 `yue`。台語與客語會顯示片尾語音署名。《請叫我的名字》只切換主持人開場、點名和口白，保留日語演唱與繁中歌詞。

```bash
DUB=nan OUT="$PWD/out" bash tools/metal-theater/render.sh engagement
DUB=hak EDITION=art node tools/render-theater-code.cjs exam out
DUB=ja node tools/render-theater-code.cjs duet out
```

## 鋒兄劇場的佐賀故事

`tori`、`ika`、`rap`、`arcade` 各自使用 `theater/<代號>/sound.m4a` 的中文旁白混音。`theater/lyric-story.js` 分開處理旁白與配樂的字幕。修改時間軸後，執行 `node tools/test-tori.cjs` 和 `node tools/test-lyric-stories.cjs` 檢查台詞、歌詞與分鏡。

### 退婚流

`theater/engagement.js` 設定 36 章、70 個舞台分段和 148 句台詞與旁白。程式碼影片和 Metal 版全程由各自的繪圖程式重畫，片尾由六個角色一起謝幕。只有設定 `EDITION=art` 才載入插畫。圖片影片在漫畫 91 格分鏡的基礎上加入來賓鏡頭，共 96 個鏡頭，片尾 65 張圖分成 33 組，每組 1.5 秒。前半段顯示長標題和演員表，後半段顯示編劇與製作資訊，男聲依序朗讀一次。鋒兄的三句心裡話只出現在本篇。2007 年篇在九班教室加入江同學的提問與芷萱的回答。2027 年篇重用開場的十個舞台分段與二十一句台詞，略過三句心裡話及對應時長，從訂婚後的超音波照片開始分岔。兩次穿越前的「完結？！」與片尾「完！！！」都由同一份 `cards` 時間表控制。三個版本共用 `theater/engagement/sound.m4a`，含國語合成配音、音效和配樂。下列指令輸出〈幫妳留了位子〉的獨立音軌及三版成片。配樂需要 Python 和 NumPy，Canvas 影片需要 Node.js 和 `@napi-rs/canvas`。請使用空的輸出目錄。

```bash
node tools/test-engagement.cjs
mkdir -p out
python3 tools/score-engagement.py out/feng-engagement-score.flac
node tools/render-theater-code.cjs engagement out
EDITION=art node tools/render-theater-code.cjs engagement out
OUT="$PWD/out" bash tools/metal-theater/render.sh engagement
```

## 劇情音樂影片

《畫圖拍片找我呀》和《小大老師・小章魚・AGI》的分鏡與歌詞寫在 `theater/catalog.js`。各曲以六張 3×3 圖集依序播放，`scenes` 各列的首個切點也是章節起點。

### 八首有 SRT 字幕的原曲

劇情寫在 tools/episode-plans.cjs。每幕依序指定起始歌詞行號（從一開始，零為片頭，負值代表間奏秒數）、幕名、劇情、場景、演員、道具與道具標題。修改劇情後請先重建時間軸。

## 全部二十二部作品的圖片影片

兩首 MiniMax 劇目依照 `theater/catalog.js` 的切點逐格讀取九格圖。四部佐賀故事與《退婚流》在各自的劇本中設定鏡頭切點。其餘十五部作品在 `theater/storyboards.js` 設定每幕的插畫順序。每列的第一個數字是開場圖片編號，之後每兩個數字依序是全片秒數和圖片編號。負數取絕對值對應各片的 `take-NN.webp`。八部劇情新作的正數對應 `art-NN.webp`，其餘七部的非負數對應原有四格圖中從零開始的格號。變更後請檢查所有分鏡再輸出。

```bash
node tools/build-episodes.cjs
node tools/test-episodes.cjs --assets
node tools/test-storyboards.cjs
EDITION=art bash tools/metal-theater/render.sh bubu
EDITION=art bash tools/metal-theater/render.sh all
```

原有十七部圖片影片的 798 個鏡頭各用一幅插畫。四部佐賀故事另有 63 個鏡頭，共用各片的分鏡圖集。網頁和 MP4 共用取景、章節和字幕時間。《退婚流》發行的圖片版採用上面的 Canvas 指令，保留網頁版的雨景和片尾字卡。以 render.sh 輸出的圖片版 MP4 以 MetalKit 讀入插畫，Metal 負責運鏡、燈光與字幕，輸出到 `成片/歌名-圖片影片.mp4`。未指定 EDITION 時輸出程式繪製的 Metal 版。

如需檢視 Metal 版的無字幕分鏡，可安裝 cwebp 後執行 `bash tools/metal-theater/panels.sh bubu`。指令更新 Metal 封面並將分鏡表寫至 `$OUT/panels/bubu`，保留網站使用的插畫。

## 修改分鏡和人物

- `theater/details.js` 定義程式碼版和 Metal 版共用的前景道具、入場時間和位置。
- prepare.cjs 從 theater/catalog.js 讀取片名、原生影格時間、章節和字幕，以 FFmpeg 解碼音訊來計算每秒 30 次的音量。製作 MP4 時沿用原始 AAC 音軌，八部劇情新作則把 PV 的 MP3 轉為 AAC。
- Show.cpp 依影格時間安排章節與歌詞。已有逐字標記的句子依標記填色，其餘唱詞依句長估算。日文對唱保留繁中翻譯，下方的譯文稍小。拉力賽旁白保留原來的口誤註記。
- Players.hpp 繪製角色，透過關節位置控制抬手、持麥、彈吉他、跳躍和鞠躬。開口幅度依演唱段落與音量變化，並非逐音素對嘴。
- Concerts.hpp 負責兩首對唱及十人問答秀。Festival.hpp、Taipei.hpp、Cards.hpp 和 Rally.hpp 分別負責生日派對、城市走唱、提線木偶與沙漠賽車。
- Draw.hpp 把繪圖指令轉成幾何圖元。Renderer.mm 透過 Objective-C++ 連接 Metal 與 CoreText，以三組共享緩衝區依序輸出影格。Stage.metal 在執行時編譯，負責幾何投影、抗鋸齒、光影和文字遮罩。

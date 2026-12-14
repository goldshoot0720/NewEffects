# 鋒兄音樂劇場 · Metal 重繪版

這套離線渲染器在 macOS 上輸出七支有聲 MP4。角色、服裝、道具、燈光和字幕由程式繪製，僅需劇場的時間表與各片原音。影片不依賴瀏覽器或三視圖的原始路徑。

## 重新繪製

在配備 Metal 的 Apple Silicon Mac 上使用 Xcode Command Line Tools、Node.js、FFmpeg 和 ffprobe。影片編碼使用 FFmpeg 的 h264_videotoolbox。已在 Apple M4 以 Apple Clang 21 與 Node.js 24 實測。中文字型使用蘋方，日文使用 Hiragino Sans。

從專案根目錄執行下列命令。第一行只輸出三張預覽，數字代表從零開始計算的影格。第二行輸出整首歌，第三行輸出全部七部。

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
| duet | 請叫我的名字 | 1920 × 1080，30 fps |
| lottery | 統一發票頭獎得主鋒兄・威力彩頭獎得主塗哥 | 1920 × 1080，30 fps |
| taipei | 台北有鋒兄真好 | 1920 × 1080，24 fps |
| penguin | 愛拼不會贏 | 1440 × 1080，30 fps，4:3 |
| exam | 高考三級資訊處理榜首鋒兄小劇場 | 1920 × 1080，24 fps |

## 修改分鏡和人物

- prepare.cjs 從 theater/catalog.js 讀取片名、原生影格時間、章節和字幕，以 FFmpeg 解碼音訊來計算每秒 30 次的音量。製作 MP4 時直接複製原始 AAC 音軌。
- Show.cpp 依影格時間安排章節與歌詞。已有逐字標記的句子依標記填色，其餘唱詞依句長估算。日文對唱保留繁中翻譯，下方的譯文稍小。拉力賽旁白保留原來的口誤註記。
- Players.hpp 繪製角色，透過關節位置控制抬手、持麥、彈吉他、跳躍和鞠躬。開口幅度依演唱段落與音量變化，並非逐音素對嘴。
- Concerts.hpp 負責兩首對唱及十人問答秀。Festival.hpp、Taipei.hpp、Cards.hpp 和 Rally.hpp 分別負責生日派對、城市走唱、提線木偶與沙漠賽車。
- Draw.hpp 把繪圖指令轉成幾何圖元。Renderer.mm 透過 Objective-C++ 連接 Metal 與 CoreText，以三組共享緩衝區依序輸出影格。Stage.metal 在執行時編譯，負責幾何投影、抗鋸齒、光影和文字遮罩。

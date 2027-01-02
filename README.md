# NewEffects

## 《退婚流》文字冒險遊戲

[開始遊玩](https://neweffects.vercel.app/galgame.html) · [遊戲宣傳片](https://neweffects.vercel.app/about.html#galgame-promo) · [全流程通關影片](https://neweffects.vercel.app/about.html#galgame-walkthrough)

二十年後的同學會，芷萱問鋒兄願不願意交往。你會把桌子併在一起，還是婉拒她？兩次選擇決定結局。點畫面或按空白鍵、Enter、→ 繼續，← 回上句，1 或 2 選擇，Esc 回主畫面。進度與結局相簿儲存在目前瀏覽器，國語配音和配樂〈幫妳留了位子〉預設開啟，右上角可分別切換。點「自動播放」或按 A，語音結束後自動接下一句，遇到選項就等你決定。點姓名旁的回轉箭頭可以重聽。

[原著小說](https://neweffects.vercel.app/theater.html?version=novel&lang=zh-TW&page=1#engagement)裡，兩道雨痕正往窗框滑。芷萱猜左邊的會先到，鋒兄卻在這時開了口。遊戲沿用原片 132 句國語錄音，另有 31 頁可收進回憶手帳。遇到新片段時，右上角的書本會亮起。點書本或按 M，便可重聽、用左右鍵翻頁，或從該頁繼續遊玩。改編自小說的頁面附原章節連結，遊戲原創段落則保留在手帳裡。

<details>
<summary>通關影片章節與四個結局（含劇透）</summary>

| 時間 | 首次選擇 | 第二次選擇 | 結局 |
| --- | --- | --- | --- |
| 0:00 | 婉拒芷萱 | 去咖啡館 | 4　另一個女人（印尼籍） |
| 3:08 | 婉拒芷萱 | 去九班 | 3　初戀江同學 |
| 7:51 | 選擇芷萱 | 守著七年之約 | 1　小企鵝繼母芷萱 |
| 15:00 | 選擇芷萱 | 轉動戒指 | 2　小企鵝媽媽芷萱 |

在結局 4 和結局 1 的故事裡，小企鵝的生母是印尼籍。女兒未滿周歲時，她獨自回到了印尼。

</details>

## NewEffects CLI

在 macOS、Linux、Windows CMD 或 PowerShell 播放 372 首歌曲，跟著音樂看逐字歌詞和翻譯。也可以聽 16 部鋒兄音樂劇場和 6 部鋒兄劇場的音軌，同步看歌詞或台詞。

**1.0.5 安裝與更新**　Windows 可下載 [install.cmd](https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/install.cmd) 後雙擊執行。macOS 與 Linux 可下載 [install.sh](https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/install.sh) 後執行 `sh install.sh`。安裝後請重新啟動播放器。

標有「6 語」的作品可在播放前選語言，播放中按 **L** 切換。進入「鋒兄劇場」可選劇場播放、小說或漫畫。「關於」收錄網頁、手機與電腦宣傳片的國語旁白版，還有兩部劇場的電影、電視劇、DVD 預告語音版和程式碼行數。

請先準備 Node.js 20.3 以上版本、npm 和含 `ffplay` 的 FFmpeg，確認 `node --version` 與 `ffplay -version` 都能執行。

**Windows CMD**

可在任意目錄執行下列指令。若之前出現 `EALLOWREMOTE`，請複製完整的一行，保留 `--allow-remote=root`。這個參數只在本次安裝允許直接指定的套件網址，不會變更 npm 的永久設定。

```bat
npm.cmd install -g --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz
```

安裝成功後，輸入 `neweffects.cmd` 開啟選單，或用 `neweffects.cmd --version` 確認版本。請注意 `neweffects` 結尾的 `s`。

若已[下載 CLI 安裝包 1.0.5](https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz)，也可以在檔案所在的資料夾執行 `npm.cmd install -g .\neweffects-cli-1.0.5.tgz`，不用解壓縮。

**Windows PowerShell**

```powershell
npm.ps1 install -g --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz
neweffects.ps1
```

若執行原則限制 `.ps1`，可直接使用上方的 `npm.cmd` 和 `neweffects.cmd`，無須變更執行原則。

**macOS 終端機**

以下指令會將 CLI 安裝到個人目錄，避免寫入 `/usr/local/bin` 時發生 `EACCES`。不需要 `sudo`。

```sh
npm install -g --prefix "$HOME/.local" --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz
export PATH="$HOME/.local/bin:$PATH"
neweffects
```

若新開終端機後出現 `zsh: command not found: neweffects`，可先用 `~/.local/bin/neweffects --version` 確認安裝，再將上方的 `export PATH` 那一行加入 `~/.zshrc`。

**Linux 終端機（Bash / Zsh）**

Ubuntu 或 Debian 若缺少 `ffplay`，可先執行 `sudo apt update && sudo apt install ffmpeg`。以下指令將 CLI 安裝到個人目錄。

```sh
npm install -g --prefix "$HOME/.local" --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz
export PATH="$HOME/.local/bin:$PATH"
neweffects
```

若新開終端機後找不到指令，將上述 `export PATH` 那行加入 `~/.bashrc` 或 `~/.zshrc`，也可以直接執行 `~/.local/bin/neweffects`。

選「歌詞 PV」後，用 ↑ ↓ 和 Enter 依序選主分類、次分類和歌曲。Esc 回上一層，Q 離開。安裝版會先下載當首音檔再播放。[CLI 說明文件](cli/README.md)提供劇場指令、快捷鍵、連播與離線播放設定。

## 關於 NewEffects

下載 [PDF 簡介](https://neweffects.vercel.app/assets/promo/NewEffects-About.pdf) 或 [PowerPoint 簡報](https://neweffects.vercel.app/assets/promo/NewEffects-About.pptx)。在 CLI 的「關於」選單中也能離線匯出，或執行 `neweffects about pdf` 或 `neweffects about ppt`，檔案會存到目前的資料夾。

## 網頁播放器

[關於 NewEffects](https://neweffects.vercel.app/about.html) 收錄網頁、手機 App 和電腦 App 三支 90 秒宣傳影片。每支都以 [Dannie May〈未完成婚姻論〉](https://neweffects.vercel.app/pv.html?track=169) 配樂，從 9 首中文獨立歌曲帶到兩個劇場，最後由《退婚流》壓軸。兩支 App 影片以網頁操作畫面預覽介面。歌詞 PV 和人物 PV 的歌名旁可直接複製曲名。

[劇情懶人包與預告片](https://neweffects.vercel.app/about.html#previews)收錄《高考三級資訊處理榜首鋒兄小劇場》和《退婚流》的電影海報及簡介。每部作品各有海報開場的 60 秒電影預告、主標題開場的 30 秒電視劇預告，以及 15 秒的 DVD 販售預告。海報和影片都可以下載。

更新程式碼或曲目後，安裝 cloc 並執行 `node tools/build-about-stats.mjs` 重新產生統計。統計包含網頁與工具的原始碼，排除空行、註解、字幕與資料檔。

動態歌詞播放器可用 [第 264 首 Enter](https://neweffects.vercel.app/v2.html?track=264) 這類網址指定曲目。一般模式的舞台維持 16∶9。視窗較矮時，往下捲動可調整歌詞和舞蹈。

首頁會直接開啟歌詞 PV（`pv.html`）。角色圖鑑（`characters.html`）收錄十位角色的全身立繪與三視圖，可從 PV 的「角色圖鑑」連結進入，依分類瀏覽、切換圖片並下載。選擇「旋轉檢視」後，可左右拖曳或使用按鈕切換正面、側面與背面。第二版本 `v2.html` 是動態歌詞播放器：在 YouTube 影片或本機 MP3 上疊加動態歌詞特效，並提供參考人物與 Q 版偶像的「載歌載舞」舞台。

## 鋒兄音樂劇場與鋒兄劇場

[鋒兄音樂劇場](https://neweffects.vercel.app/theater.html#music)共有 16 部音樂影片。從播放清單選擇「[劇情新作](https://neweffects.vercel.app/theater.html?list=episodes#wedding)」可單獨瀏覽十首劇情歌曲。點選「跳到段落」或歌詞，播放器下方的劇情會跟著切換。

| 原曲 | 劇情版 | 故事 |
| --- | --- | --- |
| [Secmon是谁呢](https://www.bilibili.com/video/BV1N8C3zeEBk/) | [畫圖拍片找我呀](https://neweffects.vercel.app/theater.html?list=episodes#minimax) | 牙妹和企鵝女孩把片場搬到徐匯江邊。喵布布跳水時多出來的貓爪，讓剪接室整晚亮著燈。 |
| [观月时雨_sigure](https://www.bilibili.com/video/BV1Sjkxz1EPa/) | [小大老師・小章魚・AGI](https://neweffects.vercel.app/theater.html?list=episodes#agi) | 小章魚幫月亮上的狐狸搬家，改了七版設計圖，終於有時間畫自己的夢。 |
| [PV 44](https://neweffects.vercel.app/pv.html?track=44) | [最瞎結婚理由](https://neweffects.vercel.app/theater.html?list=episodes#wedding) | 牙妹和魚妹各寫了一張號碼單。開獎之夜，兩個人同時去買戒指。 |
| [PV 48](https://neweffects.vercel.app/pv.html?track=48) | [鋒兄進化 Show！🔥](https://neweffects.vercel.app/theater.html?list=episodes#evolution) | 塗哥拿起麥克風，鋒兄從高考榜單一路唱進 2040 年的台北市政府。 |
| [PV 52](https://neweffects.vercel.app/pv.html?track=52) | [喵布布本喵掉的毛](https://neweffects.vercel.app/theater.html?list=episodes#bubu) | 喵布布把一根貓毛送上拍賣台。槌子落下前，牠決定自己收藏。 |
| [PV 56](https://neweffects.vercel.app/pv.html?track=56) | [水電進化 Show](https://neweffects.vercel.app/theater.html?list=episodes#plumbing) | 漏水聲打出第一拍，塗哥把水管接成樂器，帶團員一路演到兩廳院。 |
| [PV 60](https://neweffects.vercel.app/pv.html?track=60) | [鋒塗力百年夢](https://neweffects.vercel.app/theater.html?list=episodes#century) | 鋒兄和塗哥在一張桌上畫下三條線，從第一盞燈，接到一百年後的家。 |
| [PV 64](https://neweffects.vercel.app/pv.html?track=64) | [我與國中畢業紀念冊的對話](https://neweffects.vercel.app/theater.html?list=episodes#yearbook) | 三十三歲的鋒兄翻開舊相簿，四個班號排成六個問題。這次，換紀念冊提問。 |
| [PV 68](https://neweffects.vercel.app/pv.html?track=68) | [塗哥水電王子爆紅](https://neweffects.vercel.app/theater.html?list=episodes#prince) | 畢業紀念冊上的簽名一路跑進電視、課本和電影。塗哥追著自己的名字，發現只差一個字。 |
| [PV 72](https://neweffects.vercel.app/pv.html?track=72) | [鋒兄的傳奇人生](https://neweffects.vercel.app/theater.html?list=episodes#legend) | 一張發票打開四扇時間之門。鋒兄在創業和公職之間，走過一場想像中的人生。 |

劇場預設播放圖片影片。16 首歌曲和高考小劇場共用 798 幅分鏡插畫，每幅只用一次。《最瞎結婚理由》裡，鋒兄向紅髮貓耳的牙妹求婚，塗哥捧著戒指追上深棕長髮的魚妹。《喵布布本喵掉的毛》由穿黑外套、米色帽衫的三花貓喵布布主持拍賣會。

播放器下方的 MP4 下載連結會隨分頁切換。兩首新歌收錄在 [MiniMax 雙曲合輯](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-minimax-2026-12-16)。第 58 首《水電進化 Show》和第 70 首《塗哥水電王子爆紅》收錄在[字幕校正版](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-58-70-sync-2026-12-19)。其餘作品收錄在[程式碼影片合輯](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-theater-code-2026-12-14)和[圖片影片與 Metal 合輯](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-theater-2026-12-14-v2)，每部作品都有三個含字幕的 1080p 版本。

程式碼版透過 [Canvas 輸出工具](tools/render-theater-code.cjs) 逐格繪製。備妥 Node.js、`@napi-rs/canvas`、FFmpeg、ffprobe 和中日文字型後，可執行 `node tools/render-theater-code.cjs all "$HOME/Movies/NewEffects-Code"`。把 `all` 換成 `exam` 或 `yearbook` 等劇場網址中的作品代號即可單獨輸出。

[請叫我的名字](https://neweffects.vercel.app/theater.html#duet)保留日語演唱和繁中歌詞。從「開場與口白」選擇國語、[台語](https://neweffects.vercel.app/theater.html?lang=nan#duet)、[客語](https://neweffects.vercel.app/theater.html?lang=hak#duet)、英語、日語或粵語，塗哥的開場和歌中穿插的口白、人名會一起切換。[六語影片與音訊下載](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-duet-voices-2026-12-19)

劇場也收錄[統一發票頭獎得主鋒兄・威力彩頭獎得主塗哥](https://neweffects.vercel.app/theater.html#lottery)、[台北有鋒兄真好](https://neweffects.vercel.app/theater.html#taipei)、[愛拼不會贏](https://neweffects.vercel.app/theater.html#penguin)、[三年的見異思遷](https://neweffects.vercel.app/theater.html#third-year)與[Gemini認為妳出現幻覺](https://neweffects.vercel.app/theater.html#gemini)。

《三年的見異思遷》由鋒兄（畫面左側）與芷萱（畫面右側）同台演出，保留かなえ先生與犬山たまき的日文對唱，可點選日文歌詞或繁中翻譯跳轉。《Gemini認為妳出現幻覺》由十位角色同台演出。GitHub Releases 提供[三年的見異思遷（鋒兄與芷萱版）](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-third-year-2026-12-14-v2)、[三年的見異思遷（初版）](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-third-year-2026-12-14)與[Gemini認為妳出現幻覺](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-gemini-2026-12-14)的圖片版及程式碼版 MP4。

《愛拼不會贏》保留 4:3 畫面，可從 [GitHub Releases](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-penguin-2026-12-14) 下載原版、重新繪製版、程式碼版和 Metal 版 MP4。

### 鋒兄劇場

[下載 NewEffects 1.0.4](https://github.com/goldshoot0720/NewEffects/releases/tag/apps-v1.0.4) · [所有 App 發行版本](https://github.com/goldshoot0720/NewEffects/releases?q=apps-v) · [安裝與建置說明](app/README.md)

桌面版使用 Avalonia，提供 Windows x64、Linux x64 與 Apple Silicon Mac 版本。Android 提供原生 APK。iOS 採用 SwiftUI，提供模擬器版、Xcode 專案和未簽署的實機 IPA，iPhone 與 iPad 安裝前需自行簽署。兩部作品的繁中小說和漫畫可離線閱讀。原生 Android 和 iOS 提供 App 內影片、音樂和朗讀播放，播放時需要網路。

網站上的小說與漫畫提供國語、英語、日語和粵語朗讀。小說朗讀章名和正文，漫畫逐格朗讀旁白和對白，略過對話框的角色標示。每頁都有獨立的 MP3，播放軸只控制當頁進度。目錄旁可選「只播放單頁」或「自動播放下一頁」。第一次預設只播單頁，瀏覽器會記住之後的選擇。連播到末頁就停止。台語和客語仍可在正片中選用。

朗讀時會標出當前句子，並自動捲動到該句或漫畫格。點句子會從該句開始播放，點漫畫圖片會從該格第一句開始播放，點小說插圖則從正文第一句開始。拖曳播放軸會保留原本的播放或暫停狀態。

| 作品 | 配音與字幕 | 四語逐頁朗讀 | 下載 |
| --- | --- | --- | --- |
| 退婚流 | [國語](https://neweffects.vercel.app/theater.html?lang=zh-TW#engagement) · [台語](https://neweffects.vercel.app/theater.html?lang=nan#engagement) · [客語](https://neweffects.vercel.app/theater.html?lang=hak#engagement) · [英語](https://neweffects.vercel.app/theater.html?lang=en#engagement) · [日語](https://neweffects.vercel.app/theater.html?lang=ja#engagement) · [粵語](https://neweffects.vercel.app/theater.html?lang=yue#engagement) | [18 章小說](https://neweffects.vercel.app/theater.html?version=novel#engagement) · [18 頁漫畫](https://neweffects.vercel.app/theater.html?version=comic#engagement) | [新版圖片影片，六語配音](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-engagement-art-2026-12-22) |
| 高考三級資訊處理榜首鋒兄小劇場 | [國語](https://neweffects.vercel.app/theater.html?lang=zh-TW#exam) · [台語](https://neweffects.vercel.app/theater.html?lang=nan#exam) · [客語](https://neweffects.vercel.app/theater.html?lang=hak#exam) · [英語](https://neweffects.vercel.app/theater.html?lang=en#exam) · [日語](https://neweffects.vercel.app/theater.html?lang=ja#exam) · [粵語](https://neweffects.vercel.app/theater.html?lang=yue#exam) | [16 章小說](https://neweffects.vercel.app/theater.html?version=novel#exam) · [16 頁漫畫](https://neweffects.vercel.app/theater.html?version=comic#exam) | [台語與客語](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-exam-voices-2026-12-19) · [多語影片、音訊與字幕](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-exam-languages-2026-12-19) |

同一個瀏覽器會分別記住兩個劇場上次選的作品，以及手動選擇的配音、影片版本和清單篩選。直接開啟[劇場](https://neweffects.vercel.app/theater.html)時，會回到上次選的作品，從頭開始。指定作品、曲號、語言或版本的連結優先。

正片切換配音會保留播放時間。切換到小說或漫畫時會開啟對應章節。變更朗讀語言或閱讀版本時，會從當頁開頭朗讀。觸控螢幕可左右滑動翻頁，也能用鍵盤方向鍵或頁首、頁尾按鈕。連結中的 `page=3` 代表第三章或第三頁。

朗讀稿由 `tools/book-script.cjs` 直接讀取網頁使用的章節內容。安裝 Node、Python 3.10 以上、edge-tts、FFmpeg 與 ffprobe 後，可執行 `python3 tools/render-book-audio.py` 逐頁產生語音，加上 `--cached` 則只核對及匯出已有錄音。製作和測試順序為國語、英語、日語、粵語。同一語言每頁依序完成《高考三級》小說、《退婚流》小說、《高考三級》漫畫及《退婚流》漫畫，再往下一頁。《高考三級》共 16 頁，第 17、18 頁只有《退婚流》。

執行 `node tools/test-theater-editions.cjs` 檢查台詞、音訊長度和分鏡。安裝 Playwright 與 Chrome、以 `python3 tools/serve-local.py 18631` 啟動網站後，可用 `node tools/test-book-audio.cjs` 逐頁核對朗讀稿、音檔與播放。`node tools/test-theater-reader.cjs` 檢查句子和圖片點播、自動捲動及翻頁，`node tools/test-theater-mobile.cjs` 檢查觸控版面與收合操作，`node tools/test-theater-preferences.cjs` 檢查重新開啟分頁及切換劇場後的選擇。

兩個劇場的「逐句歌詞」和「逐句台詞」預設收合。按影片左側的按鈕可展開清單，點選其中一句即可跳轉。窄螢幕的按鈕位於影片下方。展開與收合都不會中斷播放。

[鋒兄劇場](https://neweffects.vercel.app/theater.html#story) 收錄六部已發行短片，另有一部本機試映作品。四部佐賀故事以中文旁白搭配原曲，畫面上方顯示日文歌詞與繁中翻譯，下方顯示旁白。點選「逐句台詞」可跳到對應段落。

啟動本機伺服器後，開啟 [我與國中畢業紀念冊的對話](http://127.0.0.1:18631/theater.html?version=art#yearbook-talk)。鋒兄翻到小毛的班，發現四個班各有 33 位學生。一本會說話的紀念冊，陪他把四個班號配成六組。圖片、程式碼和 Metal 影片都有國語、英語、日語、粵語、台語、客語配音與字幕，切換語言時會對應到同一句台詞。十章小說和 45 格漫畫提供國語、英語、日語、粵語逐頁朗讀。本機 MP4 放在 `pv/yearbook-talk/`。

| 線上播放 | 故事 | MP4 下載 |
| --- | --- | --- |
| [退婚流](https://neweffects.vercel.app/theater.html#engagement) | 訂婚第七年，鋒兄和芷萱因沒能生育而退婚。多年後，小企鵝為芷萱留了第一排的位子。第一次回到 2027 年，重逢和訂婚一如當年，這回芷萱生下了小企鵝。戒指再一轉，芷萱回到 2007 年，在九班教室向江同學亮出戒指。 | [新版圖片影片](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-engagement-art-2026-12-22) · [新版程式碼影片、Metal 與遊戲影片](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-engagement-stage-2026-12-22) |
| [高考三級資訊處理榜首鋒兄小劇場](https://neweffects.vercel.app/theater.html#exam) | 高考三級變成越野拉力賽，跟著名次和賽道看鋒兄如何超車。 | [程式碼](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-theater-code-2026-12-14)・[圖片與 Metal](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-feng-theater-2026-12-14-v2) |
| [ドライブイン鳥](https://neweffects.vercel.app/theater.html#tori) | 三位單車旅人循著炭火的香氣，走進佐賀路邊的烤雞小店。 | [三版本](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-drive-in-tori-story-zh) |
| [イカの魂無駄にはしない](https://neweffects.vercel.app/theater.html#ika) | 老師傅咬下一口魷魚絲，想起小魷魚告別家鄉的那一天。 | [三版本](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-ika-no-tamashii-story-zh) |
| [DEAD or RAP！！！](https://neweffects.vercel.app/theater.html#rap) | 兩位歌手爭奪麥克風，最後一排的銀髮觀眾也站起來接唱。 | [三版本](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-dead-or-rap-story-zh) |
| [サガ・アーケードラップ](https://neweffects.vercel.app/theater.html#arcade) | 深夜的商店街，三個男孩和背吉他的女孩把試音變成街頭演唱會。 | [三版本](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-saga-arcade-rap-story-zh) |

《退婚流》的原創配樂〈幫妳留了位子〉用六個音串起重逢、女兒的邀請和婚禮，婚戒倒轉時旋律也跟著逆行。純配樂與影片等長，可下載 [M4A](https://github.com/goldshoot0720/NewEffects/releases/download/pv-feng-engagement-2026-12-19-v7/feng-engagement-score.m4a) 或 [無損 FLAC](https://github.com/goldshoot0720/NewEffects/releases/download/pv-feng-engagement-2026-12-19-v7/feng-engagement-score.flac)。

### 播放與切換版本

《退婚流》的[程式碼影片](https://neweffects.vercel.app/theater.html?version=code&t=121#engagement)與 [Metal 版](https://neweffects.vercel.app/theater.html?version=metal&t=121#engagement)各自繪製角色、教室、毛線鞋和雨夜的行李箱，片尾由六個角色謝幕。[圖片影片](https://neweffects.vercel.app/theater.html?version=art&t=121#engagement)保留插畫分鏡和片尾相簿。

在歌詞 PV 控制列選擇劇場，播放中可切換「程式碼影片」、「圖片影片」和「Metal」，接續目前進度。點選段落、歌詞或台詞即可跳轉。《請叫我的名字》的「開場與口白」可切換六種語言，日語演唱和繁中歌詞保持不變。

[音樂劇場 Metal 版](https://neweffects.vercel.app/theater.html?version=metal#gemini)與[小劇場 Metal 版](https://neweffects.vercel.app/theater.html?version=metal#exam)播放由 [C++ 與 Metal](tools/metal-theater/README.md) 預先繪製的 MP4，字幕已嵌入畫面。程式碼影片與 Metal 版同步加入劇情道具。《我與國中畢業紀念冊的對話》隨歌詞顯示班號推算，高考小劇場以賽道路線和名次呈現鋒兄的超車過程。

使用 `./serve.sh` 即可在本機觀看。三個版本共用章節與逐句時間。四部佐賀故事的分鏡、旁白和配樂歌詞分別收錄在 `theater/tori.js`、`theater/ika.js`、`theater/rap.js` 和 `theater/arcade.js`。程式碼影片與圖片影片由瀏覽器即時繪製，可開關字幕。Metal 版需連線至 GitHub Releases 載入影片。

## 歌曲清單

**共 442 個可播放版本，涵蓋 441 個不同曲名，總時長 28:43:47。** 各版本按播放器的分類與曲目順序編為 01–442，點選歌名即可播放。

歌詞 PV 與歌詞播放器的播放清單都會顯示每首歌的時長。歌詞 PV 會依分類或搜尋結果重新計算總時長，先加總秒數再四捨五入。新增或替換音檔後，請安裝 FFmpeg（含 ffprobe）並在專案根目錄執行 `node tools/build-track-durations.mjs` 更新時長。
| 曲號 | 歌曲 | 演唱或版本 |
| ---: | --- | --- |
| 01 | [SUNRISE](https://neweffects.vercel.app/pv.html?track=1) | 小日向理瀬 ver. |
| 02 | [HELLO HERO](https://neweffects.vercel.app/pv.html?track=2) | 御社 智 ver. |
| 03 | [大好きだよって叫ぶんだ](https://neweffects.vercel.app/pv.html?track=3) | 小日向理瀬 ver. |
| 04 | [明日へのBreakShoot](https://neweffects.vercel.app/pv.html?track=4) | 葉山陽和 ver. |
| 05 | [インフィニット](https://neweffects.vercel.app/pv.html?track=5) | 岡咲美保 |
| 06 | [全力Challenger](https://neweffects.vercel.app/pv.html?track=6) | RISE |
| 07 | [Happy Shiny Stories](https://neweffects.vercel.app/pv.html?track=7) | RISE |
| 08 | [無限大の魔法](https://neweffects.vercel.app/pv.html?track=8) | ミシェル・イェーガー（CV.市ノ瀬加那） |
| 09 | [Hydrangea](https://neweffects.vercel.app/pv.html?track=9) | Snow Wolf |
| 10 | [Buzz Everyday](https://neweffects.vercel.app/pv.html?track=10) | May-Bee |
| 11 | [Rise up Dream](https://neweffects.vercel.app/pv.html?track=11) | RISE |
| 12 | [Dreaming Soda](https://neweffects.vercel.app/pv.html?track=12) | LINK@Doll |
| 13 | [青空に逢えるよ](https://neweffects.vercel.app/pv.html?track=13) | 葉山陽和（CV.野口瑠璃子） |
| 14 | [名もなき花](https://neweffects.vercel.app/pv.html?track=14) | 葉山陽和（CV.野口瑠璃子） |
| 15 | [Forever＆ever](https://neweffects.vercel.app/pv.html?track=15) | 彩音 |
| 16 | [DAYS!](https://neweffects.vercel.app/pv.html?track=16) | Aooo |
| 17 | [ユラリユレル](https://neweffects.vercel.app/pv.html?track=17) | NOMELON NOLEMON |
| 18 | [Chase the Light!](https://neweffects.vercel.app/pv.html?track=18) | Fear, and Loathing in Las Vegas |
| 19 | [未来は僕等の手の中](https://neweffects.vercel.app/pv.html?track=19) | 逆境無頼カイジ |
| 20 | [負け犬たちのレクイエム](https://neweffects.vercel.app/pv.html?track=20) | 逆境無頼カイジ |
| 21 | [CからはじまるABC](https://neweffects.vercel.app/pv.html?track=21) | 忘れらんねえよ |
| 22 | [TRAIN-TRAIN](https://neweffects.vercel.app/pv.html?track=22) | THE ROLLING GIRLS |
| 23 | [STONES](https://neweffects.vercel.app/pv.html?track=23) | THE ROLLING GIRLS |
| 24 | [人にやさしく](https://neweffects.vercel.app/pv.html?track=24) | THE ROLLING GIRLS |
| 25 | [月の爆撃機](https://neweffects.vercel.app/pv.html?track=25) | THE ROLLING GIRLS |
| 26 | [英雄にあこがれて](https://neweffects.vercel.app/pv.html?track=26) | THE ROLLING GIRLS |
| 27 | [1000のバイオリン](https://neweffects.vercel.app/pv.html?track=27) | THE ROLLING GIRLS |
| 28 | [脳天気](https://neweffects.vercel.app/pv.html?track=28) | THE ROLLING GIRLS |
| 29 | [シャララ](https://neweffects.vercel.app/pv.html?track=29) | THE ROLLING GIRLS |
| 30 | [夕暮れ](https://neweffects.vercel.app/pv.html?track=30) | THE ROLLING GIRLS |
| 31 | [終わらない歌](https://neweffects.vercel.app/pv.html?track=31) | THE ROLLING GIRLS |
| 32 | [INSIDE IDENTITY](https://neweffects.vercel.app/pv.html?track=32) | Black Raison d’être |
| 33 | [PLAY THE GAME](https://neweffects.vercel.app/pv.html?track=33) | ロードオブメジャー |
| 34 | [さらば碧き面影](https://neweffects.vercel.app/pv.html?track=34) | V西2025 カバー |
| 35 | [心絵](https://neweffects.vercel.app/pv.html?track=35) | 鳴海星來 カバー |
| 36 | [風の中は走るっきゃないっ！](https://neweffects.vercel.app/pv.html?track=36) | 三月のパンタシア |
| 37 | [ぴ](https://neweffects.vercel.app/pv.html?track=37) | ナナヲアカリ |
| 38 | [私は、わたしの事が好き。](https://neweffects.vercel.app/pv.html?track=38) | かぐや(cv.夏吉ゆうこ) |
| 39 | [カニ☆Do-Luck!](https://neweffects.vercel.app/pv.html?track=39) | あいうらぶ |
| 40 | [月に向かって撃て](https://neweffects.vercel.app/pv.html?track=40) | 星街すいせい |
| 41 | [声の軌跡](https://neweffects.vercel.app/pv.html?track=41) | Soala |
| 42 | [$・¥・€](https://neweffects.vercel.app/pv.html?track=42) | ドル・円・ユーロ |
| 43 | [FX戦士くるみちゃん](https://neweffects.vercel.app/pv.html?track=43) | 福賀くるみ(CV.鈴木愛奈) |
| 44 | [完璧じゃないわたし](https://neweffects.vercel.app/pv.html?track=44) | 前島亜美 |
| 45 | [最最最高級のお世話して](https://neweffects.vercel.app/pv.html?track=45) | angela |
| 46 | [光と影のラプラス](https://neweffects.vercel.app/pv.html?track=46) | 亜咲花 |
| 47 | [逆転Winner](https://neweffects.vercel.app/pv.html?track=47) | WEST. |
| 48 | [人生は素晴らしい](https://neweffects.vercel.app/pv.html?track=48) | WEST. |
| 49 | [U・N・M・E・Iライブ](https://neweffects.vercel.app/pv.html?track=49) | 春日未来・最上静香・箱崎星梨花 |
| 50 | [統一發票頭獎得主鋒兄威力彩頭獎得主塗哥](https://neweffects.vercel.app/pv.html?track=50) | Suno v6 |
| 51 | [統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(英文歌詞)](https://neweffects.vercel.app/pv.html?track=51) | Suno v6 |
| 52 | [統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(日文歌詞)](https://neweffects.vercel.app/pv.html?track=52) | Suno v6 |
| 53 | [統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=53) | Suno v6 |
| 54 | [最瞎結婚理由](https://neweffects.vercel.app/pv.html?track=54) | Suno v6-mini |
| 55 | [最瞎結婚理由(英文歌詞)](https://neweffects.vercel.app/pv.html?track=55) | Suno v6-mini |
| 56 | [最瞎結婚理由(日文歌詞)](https://neweffects.vercel.app/pv.html?track=56) | Suno v6-mini |
| 57 | [最瞎結婚理由(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=57) | Suno v6-mini |
| 58 | [鋒兄進化 Show！🔥](https://neweffects.vercel.app/pv.html?track=58) | Suno |
| 59 | [鋒兄進化 Show！🔥(英文歌詞)](https://neweffects.vercel.app/pv.html?track=59) | Suno v6-mini |
| 60 | [鋒兄進化 Show！🔥(日文歌詞)](https://neweffects.vercel.app/pv.html?track=60) | Suno v6-mini |
| 61 | [鋒兄進化 Show！🔥(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=61) | Suno v6-mini |
| 62 | [喵布布本喵掉的毛](https://neweffects.vercel.app/pv.html?track=62) | Suno |
| 63 | [喵布布本喵掉的毛(英文歌詞)](https://neweffects.vercel.app/pv.html?track=63) | Suno v6-mini |
| 64 | [喵布布本喵掉的毛(日文歌詞)](https://neweffects.vercel.app/pv.html?track=64) | Suno v6-mini |
| 65 | [喵布布本喵掉的毛(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=65) | Suno v6-mini |
| 66 | [水電進化 Show](https://neweffects.vercel.app/pv.html?track=66) | Suno |
| 67 | [水電進化 Show(英文歌詞)](https://neweffects.vercel.app/pv.html?track=67) | Suno v6-mini |
| 68 | [水電進化 Show(日文歌詞)](https://neweffects.vercel.app/pv.html?track=68) | Suno v6-mini |
| 69 | [水電進化 Show(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=69) | Suno v6-mini |
| 70 | [鋒塗力百年夢](https://neweffects.vercel.app/pv.html?track=70) | Suno |
| 71 | [鋒塗力百年夢(英文歌詞)](https://neweffects.vercel.app/pv.html?track=71) | Suno v6-mini |
| 72 | [鋒塗力百年夢(日文歌詞)](https://neweffects.vercel.app/pv.html?track=72) | Suno v6-mini |
| 73 | [鋒塗力百年夢(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=73) | Suno v6-mini |
| 74 | [我與國中畢業紀念冊的對話](https://neweffects.vercel.app/pv.html?track=74) | Suno |
| 75 | [我與國中畢業紀念冊的對話(英文歌詞)](https://neweffects.vercel.app/pv.html?track=75) | Suno v6-mini |
| 76 | [我與國中畢業紀念冊的對話(日文歌詞)](https://neweffects.vercel.app/pv.html?track=76) | Suno v6-mini |
| 77 | [我與國中畢業紀念冊的對話(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=77) | Suno v6-mini |
| 78 | [塗哥水電王子爆紅](https://neweffects.vercel.app/pv.html?track=78) | Suno |
| 79 | [塗哥水電王子爆紅(英文歌詞)](https://neweffects.vercel.app/pv.html?track=79) | Suno v6-mini |
| 80 | [塗哥水電王子爆紅(日文歌詞)](https://neweffects.vercel.app/pv.html?track=80) | Suno v6-mini |
| 81 | [塗哥水電王子爆紅(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=81) | Suno v6-mini |
| 82 | [鋒兄的傳奇人生](https://neweffects.vercel.app/pv.html?track=82) | Suno |
| 83 | [鋒兄的傳奇人生(英文歌詞)](https://neweffects.vercel.app/pv.html?track=83) | Suno v6-mini |
| 84 | [鋒兄的傳奇人生(日文歌詞)](https://neweffects.vercel.app/pv.html?track=84) | Suno v6-mini |
| 85 | [鋒兄的傳奇人生(粵文歌詞)](https://neweffects.vercel.app/pv.html?track=85) | Suno v6-mini |
| 86 | [葛飾ラプソディー](https://neweffects.vercel.app/pv.html?track=86) | 音ノ乃のの＆セレナーデ・オックスブラッド |
| 87 | [おいでよ亀有](https://neweffects.vercel.app/pv.html?track=87) | 両津勘吉とこち亀うぃ～ん少年合唱団 |
| 88 | [Everybody Can Do!](https://neweffects.vercel.app/pv.html?track=88) | TOKIO |
| 89 | [淑女の夢は万華鏡](https://neweffects.vercel.app/pv.html?track=89) | 奥菜恵 |
| 90 | [いいことあるさ](https://neweffects.vercel.app/pv.html?track=90) | THE COLLECTORS |
| 91 | [ブウェーのビヤビヤ](https://neweffects.vercel.app/pv.html?track=91) | 所ジョージ |
| 92 | [ジュゲム（こち亀バージョン）](https://neweffects.vercel.app/pv.html?track=92) | 両津勘吉and大江戸台風族 |
| 93 | [ナイスな心意気](https://neweffects.vercel.app/pv.html?track=93) | 嵐 |
| 94 | [おはよう。](https://neweffects.vercel.app/pv.html?track=94) | 千代浦蝶美 |
| 95 | [そばかす](https://neweffects.vercel.app/pv.html?track=95) | セレナーデ・オックスブラッド |
| 96 | [ヒカリへ](https://neweffects.vercel.app/pv.html?track=96) | 巫てんり |
| 97 | [青い栞](https://neweffects.vercel.app/pv.html?track=97) | YuNi＆ChumuNote |
| 98 | [嘘の火花](https://neweffects.vercel.app/pv.html?track=98) | 朝ノ瑠璃＆久遠たま |
| 99 | [平行線](https://neweffects.vercel.app/pv.html?track=99) | 松永依織 |
| 100 | [君色シグナル](https://neweffects.vercel.app/pv.html?track=100) | 久遠たま |
| 101 | [光るなら](https://neweffects.vercel.app/pv.html?track=101) | よしか⁂ |
| 102 | [七色シンフォニー](https://neweffects.vercel.app/pv.html?track=102) | 天羽しろっぷ |
| 103 | [フィクション](https://neweffects.vercel.app/pv.html?track=103) | 天羽しろっぷ＆よしか⁂ |
| 104 | [LIKE YOU o (ᐳᐸ = ᐳᐸ) o LOVE YOU?](https://neweffects.vercel.app/pv.html?track=104) | 紫雲寺家の子供たち |
| 105 | [ハニーレモン](https://neweffects.vercel.app/pv.html?track=105) | NACHERRY |
| 106 | [ヒャクニチソウ](https://neweffects.vercel.app/pv.html?track=106) | 長野県一刻館高校ボウリング部 |
| 107 | [もしも](https://neweffects.vercel.app/pv.html?track=107) | 太陽と踊れ月夜に唄え |
| 108 | [Don’t think, スマイル!!](https://neweffects.vercel.app/pv.html?track=108) | KiRaRe |
| 109 | [憧れFuture Sign](https://neweffects.vercel.app/pv.html?track=109) | KiRaRe |
| 110 | [キライキライCЯY](https://neweffects.vercel.app/pv.html?track=110) | 市杵島瑞葉＆長谷川みい |
| 111 | [キラメキFuture](https://neweffects.vercel.app/pv.html?track=111) | KiRaRe |
| 112 | [Yes, We Are!!!](https://neweffects.vercel.app/pv.html?track=112) | オルタンシア |
| 113 | [ファンファーレ](https://neweffects.vercel.app/pv.html?track=113) | BRADIO |
| 114 | [いつものスープ](https://neweffects.vercel.app/pv.html?track=114) | Peel the Apple |
| 115 | [未来サイダー](https://neweffects.vercel.app/pv.html?track=115) | BRADIO |
| 116 | [メタモルフォーゼ](https://neweffects.vercel.app/pv.html?track=116) | 氷渡香名江 |
| 117 | [自己肯定感爆上げ↑↑しゅきしゅきソング](https://neweffects.vercel.app/pv.html?track=117) | 藤田ことね |
| 118 | [Agitato](https://neweffects.vercel.app/pv.html?track=118) | 花海咲季・葛城リーリヤ・花海佑芽 |
| 119 | [世界一可愛い私](https://neweffects.vercel.app/pv.html?track=119) | 藤田ことね |
| 120 | [Love & Joy](https://neweffects.vercel.app/pv.html?track=120) | 紫雲清夏 |
| 121 | [プラネタリウム](https://neweffects.vercel.app/pv.html?track=121) | LiGHTs |
| 122 | [私たちのSTARTRAIL](https://neweffects.vercel.app/pv.html?track=122) | ラピスリライツ・スターズ |
| 123 | [700,000,000,000,000,000,000,000の空で](https://neweffects.vercel.app/pv.html?track=123) | LiGHTs |
| 124 | [BAD SURPRISE](https://neweffects.vercel.app/pv.html?track=124) | 天狼群 |
| 125 | [すーぱーびっぐらぶ！](https://neweffects.vercel.app/pv.html?track=125) | 天狼群 |
| 126 | [Another World](https://neweffects.vercel.app/pv.html?track=126) | A応P |
| 127 | [純情エモーショナル](https://neweffects.vercel.app/pv.html?track=127) | 全員歌唱ver. |
| 128 | [恥ずかしいか青春は](https://neweffects.vercel.app/pv.html?track=128) | ゆう。 |
| 129 | [キミに100パーセント](https://neweffects.vercel.app/pv.html?track=129) | 虹深°ぬふ |
| 130 | [Zzz](https://neweffects.vercel.app/pv.html?track=130) | 虹深°ぬふ |
| 131 | [ミカヅキ](https://neweffects.vercel.app/pv.html?track=131) | ゆらぎゆら |
| 132 | [ロックンロールは鳴り止まないっ](https://neweffects.vercel.app/pv.html?track=132) | メーメントヴァニタス |
| 133 | [チェリー](https://neweffects.vercel.app/pv.html?track=133) | 朱名 |
| 134 | [だから僕は音楽を辞めた](https://neweffects.vercel.app/pv.html?track=134) | 朱名 |
| 135 | [POP STAR](https://neweffects.vercel.app/pv.html?track=135) | 白河しらせ |
| 136 | [奏](https://neweffects.vercel.app/pv.html?track=136) | 白河しらせ |
| 137 | [アイマイモコ](https://neweffects.vercel.app/pv.html?track=137) | 白河しらせ |
| 138 | [明日の私に幸あれ](https://neweffects.vercel.app/pv.html?track=138) | 白河しらせ |
| 139 | [ハッピー☆マテリアル](https://neweffects.vercel.app/pv.html?track=139) | 松永依織・道明寺ここあ・芦澤サキ |
| 140 | [未完成 (incomplete)](https://neweffects.vercel.app/pv.html?track=140) | 凪原涼菜 |
| 141 | [スターチス](https://neweffects.vercel.app/pv.html?track=141) | 道明寺ここあ |
| 142 | [世界に一つだけの花](https://neweffects.vercel.app/pv.html?track=142) | 松永依織 カバー |
| 143 | [アイデンティティ](https://neweffects.vercel.app/pv.html?track=143) | 長瀬有花 カバー |
| 144 | [Climax Jump](https://neweffects.vercel.app/pv.html?track=144) | 道明寺ここあ カバー |
| 145 | [宇宙的MYSTERY](https://neweffects.vercel.app/pv.html?track=145) | 最終未来少女 |
| 146 | [なんとなく](https://neweffects.vercel.app/pv.html?track=146) | 藤咲凪 |
| 147 | [ふしぎなきみ](https://neweffects.vercel.app/pv.html?track=147) | サバシスター |
| 148 | [MOVE MOVE](https://neweffects.vercel.app/pv.html?track=148) | a子 |
| 149 | [さよなら人類](https://neweffects.vercel.app/pv.html?track=149) | さくらこ＆ムームー |
| 150 | [すばらしい日々](https://neweffects.vercel.app/pv.html?track=150) | さくらこ＆ムームー |
| 151 | [ファイオー・ファイト！](https://neweffects.vercel.app/pv.html?track=151) | SMILE PRINCESS |
| 152 | [グロウアップ](https://neweffects.vercel.app/pv.html?track=152) | 織夢りちぇ |
| 153 | [Sexy Sexy](https://neweffects.vercel.app/pv.html?track=153) | CASCADE |
| 154 | [バリバリ最強No.1](https://neweffects.vercel.app/pv.html?track=154) | FEEL SO BAD |
| 155 | [ミエナイチカラ ～INVISIBLE ONE～](https://neweffects.vercel.app/pv.html?track=155) | B'z（High Pitch） |
| 156 | [SPIRIT](https://neweffects.vercel.app/pv.html?track=156) | PAMELAH |
| 157 | [P0WER-悪霊退散-](https://neweffects.vercel.app/pv.html?track=157) | -真天地開闢集団-ジグザグ |
| 158 | [ひまわり](https://neweffects.vercel.app/pv.html?track=158) | Chilli Beans. |
| 159 | [65535](https://neweffects.vercel.app/pv.html?track=159) | 中川翔子 |
| 160 | [リンク～past and future～](https://neweffects.vercel.app/pv.html?track=160) | 秋里コノハ（CV.古賀葵） |
| 161 | [コイノシルシ](https://neweffects.vercel.app/pv.html?track=161) | 神のみぞ知り隊 |
| 162 | [たった一度の奇跡](https://neweffects.vercel.app/pv.html?track=162) | 飛鳥空（CV.櫻井智） |
| 163 | [ハッピークレセント](https://neweffects.vercel.app/pv.html?track=163) | 中川かのん（CV.東山奈央） |
| 164 | [初めて恋をした記憶](https://neweffects.vercel.app/pv.html?track=164) | 2B PENCILS＆中川かのん |
| 165 | [すいみん不足](https://neweffects.vercel.app/pv.html?track=165) | 小阪ちひろ（CV.阿澄佳奈） |
| 166 | [キズナノユクエ](https://neweffects.vercel.app/pv.html?track=166) | ユピテルの姉妹 |
| 167 | [アイノヨカン](https://neweffects.vercel.app/pv.html?track=167) | 神のみぞ知り隊 |
| 168 | [かのん100%](https://neweffects.vercel.app/pv.html?track=168) | 中川かのん（CV.東山奈央） |
| 169 | [夏色サプライズ](https://neweffects.vercel.app/pv.html?track=169) | 中川かのん（CV.東山奈央） |
| 170 | [Oh! My☆God!!](https://neweffects.vercel.app/pv.html?track=170) | エルシィ（CV.伊藤かな恵） |
| 171 | [ALL 4 YOU](https://neweffects.vercel.app/pv.html?track=171) | 中川かのん（CV.東山奈央） |
| 172 | [LOVE KANON](https://neweffects.vercel.app/pv.html?track=172) | 中川かのん（CV.東山奈央） |
| 173 | [Dangerholic](https://neweffects.vercel.app/pv.html?track=173) | Snow Man |
| 174 | [Beat the odds](https://neweffects.vercel.app/pv.html?track=174) | &TEAM |
| 175 | [over the top](https://neweffects.vercel.app/pv.html?track=175) | 宮本浩次 |
| 176 | [アンビリーバブル](https://neweffects.vercel.app/pv.html?track=176) | Klang Ruler |
| 177 | [EGOIST](https://neweffects.vercel.app/pv.html?track=177) | imase |
| 178 | [あぶく](https://neweffects.vercel.app/pv.html?track=178) | ヨルシカ |
| 179 | [Merry Go Round](https://neweffects.vercel.app/pv.html?track=179) | NOA |
| 180 | [黄昏ラビリンス](https://neweffects.vercel.app/pv.html?track=180) | 不破湊 |
| 181 | [たそかれ](https://neweffects.vercel.app/pv.html?track=181) | 吉澤嘉代子 |
| 182 | [Twilight](https://neweffects.vercel.app/pv.html?track=182) | りぶ |
| 183 | [誰ソ彼パピヨン回廊](https://neweffects.vercel.app/pv.html?track=183) | ALI PROJECT |
| 184 | [未完成婚姻論](https://neweffects.vercel.app/pv.html?track=184) | Dannie May |
| 185 | [One for Everything](https://neweffects.vercel.app/pv.html?track=185) | 道明寺ここあ・芦澤サキ・松永依織・長瀬有花・凪原涼菜 |
| 186 | [倍倍FIGHT!](https://neweffects.vercel.app/pv.html?track=186) | ふぃことりすた |
| 187 | [ダンスホール](https://neweffects.vercel.app/pv.html?track=187) | おんりー |
| 188 | [ミックスナッツ](https://neweffects.vercel.app/pv.html?track=188) | おんりー |
| 189 | [地球最後の告白を](https://neweffects.vercel.app/pv.html?track=189) | 仲町あられ |
| 190 | [これはぼくたちの生存のあらすじ](https://neweffects.vercel.app/pv.html?track=190) | 夢限大みゅーたいぷ |
| 191 | [うちゅうのふしぎ](https://neweffects.vercel.app/pv.html?track=191) | 夢限大みゅーたいぷ |
| 192 | [夢現妄想世界](https://neweffects.vercel.app/pv.html?track=192) | 夢限大みゅーたいぷ |
| 193 | [超惑星Xへの旅](https://neweffects.vercel.app/pv.html?track=193) | 夢限大みゅーたいぷ |
| 194 | [オリオンをなぞる](https://neweffects.vercel.app/pv.html?track=194) | 夢限大みゅーたいぷ |
| 195 | [経験値上昇中☆](https://neweffects.vercel.app/pv.html?track=195) | 藤都子 |
| 196 | [シュガーソングとビターステップ](https://neweffects.vercel.app/pv.html?track=196) | 宇佐美リト・佐伯イッテツ・周央サンゴ・東堂コハク |
| 197 | [それゆけ！学級委員長](https://neweffects.vercel.app/pv.html?track=197) | 月ノ美兎 |
| 198 | [好き、お願い](https://neweffects.vercel.app/pv.html?track=198) | 小清水透・倉持めると・栞葉るり・綺沙良・司賀りこ・珠乃井ナナ・早乙女ベリー |
| 199 | [カオスが極まる](https://neweffects.vercel.app/pv.html?track=199) | UNISON SQUARE GARDEN |
| 200 | [Judgement](https://neweffects.vercel.app/pv.html?track=200) | ASH DA HERO |
| 201 | [スタートダッシュ!](https://neweffects.vercel.app/pv.html?track=201) | WEST. |
| 202 | [傷だらけの愛](https://neweffects.vercel.app/pv.html?track=202) | WEST. |
| 203 | [燃えてヒーロー](https://neweffects.vercel.app/pv.html?track=203) | はなまるレコード |
| 204 | [AS ONE](https://neweffects.vercel.app/pv.html?track=204) | WEST. |
| 205 | [夜もすがら君想ふ](https://neweffects.vercel.app/pv.html?track=205) | 仲町あられ |
| 206 | [パラレルラルラ](https://neweffects.vercel.app/pv.html?track=206) | 仲町あられ |
| 207 | [メンタルチェンソー](https://neweffects.vercel.app/pv.html?track=207) | 仲町あられ |
| 208 | [ハウトゥー世界征服](https://neweffects.vercel.app/pv.html?track=208) | 棗いつき×仲町あられ |
| 209 | [初恋サイダー](https://neweffects.vercel.app/pv.html?track=209) | YuNi × 巫てんり × 花鋏キョウ |
| 210 | [ピョコピョコ ウルトラ](https://neweffects.vercel.app/pv.html?track=210) | モーニング娘。 |
| 211 | [Shake & Shake](https://neweffects.vercel.app/pv.html?track=211) | 一二三剣司 |
| 212 | [カタオモイ](https://neweffects.vercel.app/pv.html?track=212) | 菊花はる |
| 213 | [シャッターチャンス](https://neweffects.vercel.app/pv.html?track=213) | めいちゃん |
| 214 | [Watch Me](https://neweffects.vercel.app/pv.html?track=214) | 天乃リリサ（前田佳織里）・橘美花莉（鬼頭明里） |
| 215 | [乱舞のメロディ](https://neweffects.vercel.app/pv.html?track=215) | シド |
| 216 | [明日はきっといい日になる](https://neweffects.vercel.app/pv.html?track=216) | おらふくん |
| 217 | [キセキ](https://neweffects.vercel.app/pv.html?track=217) | UMM.com × しるぐりしゃけんがん |
| 218 | [ライラック](https://neweffects.vercel.app/pv.html?track=218) | UMM.com |
| 219 | [ぎゅむ！](https://neweffects.vercel.app/pv.html?track=219) | ぷにる（篠原侑） |
| 220 | [唱](https://neweffects.vercel.app/pv.html?track=220) | ぷにる（篠原侑） |
| 221 | [青と夏](https://neweffects.vercel.app/pv.html?track=221) | ぷにる（篠原侑） |
| 222 | [Brun-Brun](https://neweffects.vercel.app/pv.html?track=222) | ぷにる（篠原侑） |
| 223 | [メルト](https://neweffects.vercel.app/pv.html?track=223) | ぷにる（篠原侑） |
| 224 | [ハナマル☆センセイション](https://neweffects.vercel.app/pv.html?track=224) | 犬山たまき×稲荷いろは×レグルシュ・ライオンハート |
| 225 | [オトメチック初心者でーす](https://neweffects.vercel.app/pv.html?track=225) | 九重りん・鏡黒・宇佐美々 |
| 226 | [愛情◎エデュケイション](https://neweffects.vercel.app/pv.html?track=226) | Little Non |
| 227 | [れっつ！おひめさまだっこ](https://neweffects.vercel.app/pv.html?track=227) | 九重りん・鏡黒・宇佐美々 |
| 228 | [Guilty Future](https://neweffects.vercel.app/pv.html?track=228) | 喜多村英梨 |
| 229 | [1, 2, 3 Day](https://neweffects.vercel.app/pv.html?track=229) | Little Non |
| 230 | [乙女のルートはひとつじゃない！](https://neweffects.vercel.app/pv.html?track=230) | ななひら |
| 231 | [BAD END](https://neweffects.vercel.app/pv.html?track=231) | 蒼井翔太 |
| 232 | [君の影、オレンジの空](https://neweffects.vercel.app/pv.html?track=232) | angela |
| 233 | [アンダンテに恋をして！](https://neweffects.vercel.app/pv.html?track=233) | angela |
| 234 | [あなたがくれたヒカリ](https://neweffects.vercel.app/pv.html?track=234) | angela |
| 235 | [give me ♡ me](https://neweffects.vercel.app/pv.html?track=235) | 蒼井翔太 |
| 236 | [Ray of Light](https://neweffects.vercel.app/pv.html?track=236) | 花たん |
| 237 | [LOVE or HATE?](https://neweffects.vercel.app/pv.html?track=237) | 前島麻由 |
| 238 | [好きがレベチ](https://neweffects.vercel.app/pv.html?track=238) | エレノーラ・ヒルローズ（日高里菜）・ユミエラ・ドルクネス（ファイルーズあい） |
| 239 | [にっこり^^調査隊のテーマ](https://neweffects.vercel.app/pv.html?track=239) | まぐねっと部（宝鐘マリン・火威青・しぐれうい・ルンルン） |
| 240 | [サブマリンユース](https://neweffects.vercel.app/pv.html?track=240) | reGretGirl |
| 241 | [ずっと1番にしてね](https://neweffects.vercel.app/pv.html?track=241) | コレサワ |
| 242 | [浮気したらあかんで](https://neweffects.vercel.app/pv.html?track=242) | コレサワ |
| 243 | [質問、恋って何でしょうか？](https://neweffects.vercel.app/pv.html?track=243) | HoneyWorks feat. ハコニワリリィ |
| 244 | [Dear my Soleil](https://neweffects.vercel.app/pv.html?track=244) | 立花日菜 |
| 245 | [現実という名の怪物と戦う者たち](https://neweffects.vercel.app/pv.html?track=245) | 高橋優 |
| 246 | [Blue Bird](https://neweffects.vercel.app/pv.html?track=246) | コブクロ |
| 247 | [100V→V☆伝説](https://neweffects.vercel.app/pv.html?track=247) | 菊花はる |
| 248 | [シゲキ＠インストール](https://neweffects.vercel.app/pv.html?track=248) | Moi Records feat. 菊花はる |
| 249 | [ホウキ雲](https://neweffects.vercel.app/pv.html?track=249) | RYTHEM |
| 250 | [Promise](https://neweffects.vercel.app/pv.html?track=250) | TiA |
| 251 | [小さな詩](https://neweffects.vercel.app/pv.html?track=251) | MARIA |
| 252 | [SUNDAY](https://neweffects.vercel.app/pv.html?track=252) | ザ・ベイビースターズ |
| 253 | [To All Tha Dreamers](https://neweffects.vercel.app/pv.html?track=253) | SOUL'd OUT |
| 254 | [ハミングバード](https://neweffects.vercel.app/pv.html?track=254) | little by little |
| 255 | [Re:START](https://neweffects.vercel.app/pv.html?track=255) | surface |
| 256 | [Merry Go Round](https://neweffects.vercel.app/pv.html?track=256) | 星村麻衣 |
| 257 | [ココロビーダマ](https://neweffects.vercel.app/pv.html?track=257) | RYTHEM |
| 258 | [Perfect-area complete!](https://neweffects.vercel.app/pv.html?track=258) | 松永依織 |
| 259 | [さらば](https://neweffects.vercel.app/pv.html?track=259) | 長瀬有花 カバー |
| 260 | [世界でいちばん熱い夏](https://neweffects.vercel.app/pv.html?track=260) | 八月のシンデレラナイン |
| 261 | [全力少年](https://neweffects.vercel.app/pv.html?track=261) | TwinCrew |
| 262 | [浪漫飛行](https://neweffects.vercel.app/pv.html?track=262) | 八月のシンデレラナイン |
| 263 | [青春ライン](https://neweffects.vercel.app/pv.html?track=263) | 八月のシンデレラナイン |
| 264 | [星のダイアローグ](https://neweffects.vercel.app/pv.html?track=264) | スタァライト九九組 |
| 265 | [Fly Me to the Star](https://neweffects.vercel.app/pv.html?track=265) | スタァライト九九組 |
| 266 | [-Star Divine- フィナーレ](https://neweffects.vercel.app/pv.html?track=266) | 愛城華恋・神楽ひかり・天堂真矢・西條クロディーヌ |
| 267 | [舞台少女心得](https://neweffects.vercel.app/pv.html?track=267) | スタァライト九九組 |
| 268 | [Chance! & Revenge!](https://neweffects.vercel.app/pv.html?track=268) | 安月名莉子 |
| 269 | [スプリングルズ・サワークリーム](https://neweffects.vercel.app/pv.html?track=269) | 伊東歌詞太郎 |
| 270 | [戦略的で予測不能なラブコメディのエンディング曲](https://neweffects.vercel.app/pv.html?track=270) | 志田黒羽（水瀬いのり）・可知白草（佐倉綾音） |
| 271 | [パラダイスSOS](https://neweffects.vercel.app/pv.html?track=271) | 志田黒羽（水瀬いのり）・可知白草（佐倉綾音）・桃坂真理愛（大西沙織） |
| 272 | [selfish](https://neweffects.vercel.app/pv.html?track=272) | 安月名莉子 |
| 273 | [喜劇](https://neweffects.vercel.app/pv.html?track=273) | 星野源 |
| 274 | [色彩](https://neweffects.vercel.app/pv.html?track=274) | yama |
| 275 | [SOUVENIR](https://neweffects.vercel.app/pv.html?track=275) | 松永依織 カバー |
| 276 | [ドラマチック](https://neweffects.vercel.app/pv.html?track=276) | 佐藤ミキ |
| 277 | [なっちゃった！](https://neweffects.vercel.app/pv.html?track=277) | アーリオ・オーリオ・エ・ペペロンチーノ |
| 278 | [soldier game](https://neweffects.vercel.app/pv.html?track=278) | rufome（にじさんじ） |
| 279 | [これからのSomeday](https://neweffects.vercel.app/pv.html?track=279) | μ's |
| 280 | [雨上がりのミライ](https://neweffects.vercel.app/pv.html?track=280) | 百瑠璃せいらん＆夢羽ヒメ＆庭咲ぴよ＆千鳥ひな |
| 281 | [Enter](https://neweffects.vercel.app/pv.html?track=281) | 零 |
| 282 | [Treasure Chest](https://neweffects.vercel.app/pv.html?track=282) | ニーベルン（田中有紀） |
| 283 | [MIRROR](https://neweffects.vercel.app/pv.html?track=283) | ニーベルン（田中有紀） |
| 284 | [Tapestry](https://neweffects.vercel.app/pv.html?track=284) | ニーベルン（田中有紀） |
| 285 | [星の鼓動](https://neweffects.vercel.app/pv.html?track=285) | こはならむ |
| 286 | [Thankful](https://neweffects.vercel.app/pv.html?track=286) | Sizuk feat.やなぎなぎ |
| 287 | [あいらびゅ♡](https://neweffects.vercel.app/pv.html?track=287) | 水萌汐・火威灯・月見るな・日向春 |
| 288 | [あまのじゃく](https://neweffects.vercel.app/pv.html?track=288) | 小玉ひかり |
| 289 | [Paraglider](https://neweffects.vercel.app/pv.html?track=289) | 石原夏織 |
| 290 | [#夢は短し恋せよ乙女](https://neweffects.vercel.app/pv.html?track=290) | 夏川愛華（CV：涼本あきほ） |
| 291 | [バタフライエフェクト](https://neweffects.vercel.app/pv.html?track=291) | 私立恵比寿中学 |
| 292 | [微かな密かな確かなミライ](https://neweffects.vercel.app/pv.html?track=292) | スフィア |
| 293 | [夢を手に、戻れる場所もない日々を](https://neweffects.vercel.app/pv.html?track=293) | フランシュシュ |
| 294 | [大河よ共に泣いてくれ](https://neweffects.vercel.app/pv.html?track=294) | Poppin'Party カバー |
| 295 | [アツクナレ](https://neweffects.vercel.app/pv.html?track=295) | フランシュシュ |
| 296 | [光へ](https://neweffects.vercel.app/pv.html?track=296) | フランシュシュ |
| 297 | [目覚めRETURNER](https://neweffects.vercel.app/pv.html?track=297) | フランシュシュ |
| 298 | [FANTASTIC LOVERS](https://neweffects.vercel.app/pv.html?track=298) | アイアンフリル |
| 299 | [ゼリーフィッシュ](https://neweffects.vercel.app/pv.html?track=299) | アイアンフリル |
| 300 | [特攻DANCE ～DAWN OF THE BAD～](https://neweffects.vercel.app/pv.html?track=300) | フランシュシュ |
| 301 | [すきっちゃん！からチュッ](https://neweffects.vercel.app/pv.html?track=301) | フランシュシュ（佐賀県唐津市コラボ） |
| 302 | [FLAGをはためかせろ](https://neweffects.vercel.app/pv.html?track=302) | フランシュシュ |
| 303 | [青春…サツバツ論！](https://neweffects.vercel.app/pv.html?track=303) | 3年E組うた担（渚&茅野&業&磯貝&前原） |
| 304 | [バイバイYESTERDAY](https://neweffects.vercel.app/pv.html?track=304) | 3年E組うた担（渚&茅野&業&磯貝&前原） |
| 305 | [LOVE 2000](https://neweffects.vercel.app/pv.html?track=305) | 八奈見杏菜（CV：遠野ひかる） |
| 306 | [CRAZY FOR YOU](https://neweffects.vercel.app/pv.html?track=306) | 焼塩檸檬（CV：若山詩音） |
| 307 | [feel my soul](https://neweffects.vercel.app/pv.html?track=307) | 小鞠知花（CV：寺澤百花） |
| 308 | [明日も](https://neweffects.vercel.app/pv.html?track=308) | 小鞠知花（CV：寺澤百花） |
| 309 | [リルラ リルハ](https://neweffects.vercel.app/pv.html?track=309) | 八奈見杏菜（CV：遠野ひかる） |
| 310 | [最上級にかわいいの！](https://neweffects.vercel.app/pv.html?track=310) | 八奈見杏菜・焼塩檸檬・小鞠知花 |
| 311 | [BREEEEZE GIRL](https://neweffects.vercel.app/pv.html?track=311) | 焼塩檸檬（CV：若山詩音） |
| 312 | [優しさの理由](https://neweffects.vercel.app/pv.html?track=312) | ChouCho |
| 313 | [まどろみの約束](https://neweffects.vercel.app/pv.html?track=313) | 凪砂＆魅音モモキュ カバー |
| 314 | [上を向いて歩こう](https://neweffects.vercel.app/pv.html?track=314) | 午前二時のねむ ver. |
| 315 | [オー・シャンゼリゼ](https://neweffects.vercel.app/pv.html?track=315) | 午前二時のねむ ver. |
| 316 | [Love? Reason why!!](https://neweffects.vercel.app/pv.html?track=316) | 鈴木このみ |
| 317 | [Flop Around](https://neweffects.vercel.app/pv.html?track=317) | 和泉沢愛生（CV：伊藤美来）・アメリア・アーヴィング（CV：竹達彩奈）・イリーナ・イリューヒナ（CV：高橋李依）・バイ・モンファ（CV：金元寿子）・カリン・イステル（CV：高野麻里佳） |
| 318 | [lost in the white](https://neweffects.vercel.app/pv.html?track=318) | 井澤愛（CV：伊藤美来） |
| 319 | [With You](https://neweffects.vercel.app/pv.html?track=319) | 井澤愛（CV：伊藤美来） |
| 320 | [楽しきトキメキ](https://neweffects.vercel.app/pv.html?track=320) | にゅーろん★くりぃむそふと |
| 321 | [進化系Girl](https://neweffects.vercel.app/pv.html?track=321) | にゅーろん★くりぃむそふと |
| 322 | [はれるかなぁ](https://neweffects.vercel.app/pv.html?track=322) | 椎名心実（CV：佐藤聡美） |
| 323 | [爆竜戦隊アバレンジャー](https://neweffects.vercel.app/pv.html?track=323) | 初瀬川岬×神代銀河 |
| 324 | [明日でいいから](https://neweffects.vercel.app/pv.html?track=324) | Happy Clover |
| 325 | [ミチノチモシーキミノキモチ](https://neweffects.vercel.app/pv.html?track=325) | チモシー（CV：森永千才） |
| 326 | [PUNCH☆MIND☆HAPPINESS](https://neweffects.vercel.app/pv.html?track=326) | Happy Clover |
| 327 | [CHANGE!!!!](https://neweffects.vercel.app/pv.html?track=327) | 蓮ノ空女学院スクールアイドルクラブ |
| 328 | [ハッピーシンセサイザ](https://neweffects.vercel.app/pv.html?track=328) | スリーズブーケ |
| 329 | [ミラクルショッピング ～ドン・キホーテのテーマ～](https://neweffects.vercel.app/pv.html?track=329) | みらくらぱーく！ |
| 330 | [Snow halation](https://neweffects.vercel.app/pv.html?track=330) | 蓮ノ空女学院スクールアイドルクラブ |
| 331 | [始まりは君の空](https://neweffects.vercel.app/pv.html?track=331) | DOLLCHESTRA |
| 332 | [ジューク・イン・ザ・ボックス！](https://neweffects.vercel.app/pv.html?track=332) | みらくらぱーく！ |
| 333 | [ダイヤモンドハッピー](https://neweffects.vercel.app/pv.html?track=333) | 乙宗 梢・夕霧 綴理・藤島 慈（蓮ノ空女学院スクールアイドルクラブ） |
| 334 | [常夏☆サンシャイン](https://neweffects.vercel.app/pv.html?track=334) | みらくらぱーく！ |
| 335 | [夏色えがおで1,2,Jump!](https://neweffects.vercel.app/pv.html?track=335) | 蓮ノ空女学院スクールアイドルクラブ |
| 336 | [僕らのLIVE 君とのLIFE](https://neweffects.vercel.app/pv.html?track=336) | 蓮ノ空女学院スクールアイドルクラブ |
| 337 | [Welcome!](https://neweffects.vercel.app/pv.html?track=337) | 乙宗 梢（蓮ノ空女学院スクールアイドルクラブ） |
| 338 | [changes](https://neweffects.vercel.app/pv.html?track=338) | Base Ball Bear |
| 339 | [ムリムリ進化論](https://neweffects.vercel.app/pv.html?track=339) | ナナヲアカリ |
| 340 | [不完全燃焼](https://neweffects.vercel.app/pv.html?track=340) | 凪原涼菜 カバー |
| 341 | [ぐろーりーぐろーいん☆DAYS](https://neweffects.vercel.app/pv.html?track=341) | ミルキィホームズ |
| 342 | [ミルキィ A GO GO](https://neweffects.vercel.app/pv.html?track=342) | ミルキィホームズ |
| 343 | [セイシュンビギナー！](https://neweffects.vercel.app/pv.html?track=343) | フェザーズ |
| 344 | [Whodunit night](https://neweffects.vercel.app/pv.html?track=344) | ミルキィホームズ |
| 345 | [はかりたい好感度](https://neweffects.vercel.app/pv.html?track=345) | 千歳茉莉花（CV：内田真礼） |
| 346 | [恋の魔法](https://neweffects.vercel.app/pv.html?track=346) | Orange blossom（青柳柑奈・藁園文花） |
| 347 | [コンビニバイト feat.かぴ](https://neweffects.vercel.app/pv.html?track=347) | かぴ |
| 348 | [ミギヒダリ](https://neweffects.vercel.app/pv.html?track=348) | 長瀬有花 |
| 349 | [ぴてぃぱてぃサバイバード](https://neweffects.vercel.app/pv.html?track=349) | ゲスかわ☆ガールズ |
| 350 | [添い遂げYO-YO!!](https://neweffects.vercel.app/pv.html?track=350) | 正蔵（CV：三木眞一郎）＆イネ（CV：能登麻美子） |
| 351 | [トリセツ](https://neweffects.vercel.app/pv.html?track=351) | 桜沢花音 カバー |
| 352 | [魚心くんソング](https://neweffects.vercel.app/pv.html?track=352) | ゆきのかばん |
| 353 | [弾けろ！しーきゅーぶ！](https://neweffects.vercel.app/pv.html?track=353) | ステラ女学院高等科C3部 |
| 354 | [Shape My Story](https://neweffects.vercel.app/pv.html?track=354) | やのあんな |
| 355 | [全部ホントで全部ウソ](https://neweffects.vercel.app/pv.html?track=355) | シルフィー カバー |
| 356 | [恋愛脳](https://neweffects.vercel.app/pv.html?track=356) | ナナヲアカリ |
| 357 | [誰彼スクランブル](https://neweffects.vercel.app/pv.html?track=357) | halca |
| 358 | [恋愛したいっ!](https://neweffects.vercel.app/pv.html?track=358) | 藤女生徒会執行部 |
| 359 | [Best FriendS](https://neweffects.vercel.app/pv.html?track=359) | 藤女生徒会執行部 |
| 360 | [Daydream Mermaid](https://neweffects.vercel.app/pv.html?track=360) | 近江彼方（CV：鬼頭明里） |
| 361 | [死んだ！](https://neweffects.vercel.app/pv.html?track=361) | 泥棒建設 カバー |
| 362 | [スマイル](https://neweffects.vercel.app/pv.html?track=362) | 森七菜 |
| 363 | [渚の女王様](https://neweffects.vercel.app/pv.html?track=363) | 8cm lover 〜男性 VOCAL〜 |
| 364 | [浅草Guilty Girlの歌](https://neweffects.vercel.app/pv.html?track=364) | 高橋ポルカ（CV.綾咲穂音） |
| 365 | [What is my LIFE?](https://neweffects.vercel.app/pv.html?track=365) | いきづらい部！ |
| 366 | [Dou-Da？ DOING！](https://neweffects.vercel.app/pv.html?track=366) | いきづらい部！ |
| 367 | [君じゃなきゃダメみたい](https://neweffects.vercel.app/pv.html?track=367) | Plumina（いきづらい部！） |
| 368 | [恋するフォーチュンクッキー](https://neweffects.vercel.app/pv.html?track=368) | いきづらい部！ |
| 369 | [大胆! Party time!](https://neweffects.vercel.app/pv.html?track=369) | Plumina（いきづらい部！） |
| 370 | [REGAIN AGAIN LLLLOVE](https://neweffects.vercel.app/pv.html?track=370) | いきづらい部！ |
| 371 | [Silent Stella](https://neweffects.vercel.app/pv.html?track=371) | SH1ON（佐々木翔音） |
| 372 | [大大大大大好きな君へ♡](https://neweffects.vercel.app/pv.html?track=372) | 月ノ美兎×星川サラ×文野環×周央サンゴ×ソフィア・ヴァレンタイン |
| 373 | [キラッとアイズ](https://neweffects.vercel.app/pv.html?track=373) | 根羽清ココロ |
| 374 | [I LOVE MEでいられるように](https://neweffects.vercel.app/pv.html?track=374) | ナナヲアカリ feat. 湊あくあ |
| 375 | [Music S.T.A.R.T!!](https://neweffects.vercel.app/pv.html?track=375) | μ's |
| 376 | [Drive Your Heart](https://neweffects.vercel.app/pv.html?track=376) | Poppin'Party |
| 377 | [恋するMODE](https://neweffects.vercel.app/pv.html?track=377) | Rin'ca |
| 378 | [D.C.4 ～新しい世界～](https://neweffects.vercel.app/pv.html?track=378) | Rin'ca |
| 379 | [メグリメグル世界](https://neweffects.vercel.app/pv.html?track=379) | yozuca* |
| 380 | [影響力∞アイドル](https://neweffects.vercel.app/pv.html?track=380) | MARUMOCHI from HoneyWorks × ハコニワリリィ |
| 381 | [ケロッ!とマーチ](https://neweffects.vercel.app/pv.html?track=381) | るる＆フリモメン（SynthV） |
| 382 | [恋はア・ラ・モード](https://neweffects.vercel.app/pv.html?track=382) | 尾丸ポルカ カバー |
| 383 | [PARTY☆NIGHT](https://neweffects.vercel.app/pv.html?track=383) | D-POP version |
| 384 | [雨ときどき晴れのち虹](https://neweffects.vercel.app/pv.html?track=384) | 風男塾 |
| 385 | [人生わははっ！](https://neweffects.vercel.app/pv.html?track=385) | 風男塾 |
| 386 | [Across my world](https://neweffects.vercel.app/pv.html?track=386) | knotlamp |
| 387 | [Winners](https://neweffects.vercel.app/pv.html?track=387) | G・GRIP |
| 388 | [Pray](https://neweffects.vercel.app/pv.html?track=388) | LAZY |
| 389 | [identity crisis](https://neweffects.vercel.app/pv.html?track=389) | CaYOCO |
| 390 | [I'll Come](https://neweffects.vercel.app/pv.html?track=390) | G・GRIP |
| 391 | [Get Up!](https://neweffects.vercel.app/pv.html?track=391) | 木下ゆみ |
| 392 | [DISCOTHEQUE](https://neweffects.vercel.app/pv.html?track=392) | 七瀬すず菜 カバー |
| 393 | [鏡の中から](https://neweffects.vercel.app/pv.html?track=393) | まねきケチャ |
| 394 | [あるわけないのその奥に](https://neweffects.vercel.app/pv.html?track=394) | まねきケチャ |
| 395 | [ゲゲゲの鬼太郎](https://neweffects.vercel.app/pv.html?track=395) | 氷川きよし |
| 396 | [ぱーてぃー☆はっぴー大混線](https://neweffects.vercel.app/pv.html?track=396) | よついろ放課後 |
| 397 | [3年目の浮気](https://neweffects.vercel.app/pv.html?track=397) | かなえ先生＆犬山たまき |
| 398 | [Wishing Umbrella](https://neweffects.vercel.app/pv.html?track=398) | しぐれうい |
| 399 | [誓いはキュンと。](https://neweffects.vercel.app/pv.html?track=399) | HoneyWorks feat. 鈴木愛理 |
| 400 | [Everyday、カチューシャ](https://neweffects.vercel.app/pv.html?track=400) | かしこまり |
| 401 | [放課後革命](https://neweffects.vercel.app/pv.html?track=401) | 放課後楽園部 |
| 402 | [放課後ストライド](https://neweffects.vercel.app/pv.html?track=402) | 放課後楽園部 |
| 403 | [赤裸々キャンディ](https://neweffects.vercel.app/pv.html?track=403) | 藤白おとね（CV.小澤亜李） |
| 404 | [絵空事スパイラル](https://neweffects.vercel.app/pv.html?track=404) | 御神楽星鎖（CV：大西沙織） |
| 405 | [My Way](https://neweffects.vercel.app/pv.html?track=405) | TEMPEST |
| 406 | [絆創膏](https://neweffects.vercel.app/pv.html?track=406) | 金子みゆ |
| 407 | [スポーツ！スポーツ！スポーツ！](https://neweffects.vercel.app/pv.html?track=407) | 高坂海美（CV：上田麗奈） |
| 408 | [不器用に 君のとなり](https://neweffects.vercel.app/pv.html?track=408) | 前島亜美 |
| 409 | [不器用なI love you](https://neweffects.vercel.app/pv.html?track=409) | angela |
| 410 | [セ・キララ](https://neweffects.vercel.app/pv.html?track=410) | 橋本みゆき |
| 411 | [暁のサラリーマン](https://neweffects.vercel.app/pv.html?track=411) | 福山芳樹 |
| 412 | ["FA"NTASYと!](https://neweffects.vercel.app/pv.html?track=412) | Luce Twinkle Wink☆ |
| 413 | [葛藤Tomorrow](https://neweffects.vercel.app/pv.html?track=413) | Lezel |
| 414 | [すくりぃむ！](https://neweffects.vercel.app/pv.html?track=414) | P丸様。 |
| 415 | [Heart To Heart](https://neweffects.vercel.app/pv.html?track=415) | 朝倉杏子 |
| 416 | [ラブホイッスル](https://neweffects.vercel.app/pv.html?track=416) | Kotoha×めぐ |
| 417 | [好き！雪！本気マジック](https://neweffects.vercel.app/pv.html?track=417) | Kotoha |
| 418 | [ありがとう](https://neweffects.vercel.app/pv.html?track=418) | 朱名 |
| 419 | [ラブホイッスル Alert！](https://neweffects.vercel.app/pv.html?track=419) | 下野紘 |
| 420 | [ガラクタロード](https://neweffects.vercel.app/pv.html?track=420) | 藤田ことね |
| 421 | [ジハンキズム](https://neweffects.vercel.app/pv.html?track=421) | ビバラッシュ |
| 422 | [Dream in the sky](https://neweffects.vercel.app/pv.html?track=422) | 中山愛梨沙 |
| 423 | [君のままで](https://neweffects.vercel.app/pv.html?track=423) | 元田恵美 |
| 424 | [形の無い街を目指して](https://neweffects.vercel.app/pv.html?track=424) | Kaya |
| 425 | [Fly](https://neweffects.vercel.app/pv.html?track=425) | 中山愛梨沙 |
| 426 | [一緒に暮らそう](https://neweffects.vercel.app/pv.html?track=426) | 元田恵美 |
| 427 | [BROKEN GAMES](https://neweffects.vercel.app/pv.html?track=427) | FZMZ |
| 428 | [恋わずらい](https://neweffects.vercel.app/pv.html?track=428) | 美崎しのぶ |
| 429 | [Shuffle](https://neweffects.vercel.app/pv.html?track=429) | 羽竜メイ |
| 430 | [ダ・カーポ ～第2ボタンの誓い～](https://neweffects.vercel.app/pv.html?track=430) | 加藤恵（CV.安野希世乃） |
| 431 | [Rumbling hearts](https://neweffects.vercel.app/pv.html?track=431) | 霞ヶ丘詩羽（CV.茅野愛衣） |
| 432 | [季節を抱きしめて](https://neweffects.vercel.app/pv.html?track=432) | 加藤恵（CV.安野希世乃） |
| 433 | [スクランブル](https://neweffects.vercel.app/pv.html?track=433) | 堀江由衣 with UNSCANDAL |
| 434 | [オンナのコ♡オトコのコ](https://neweffects.vercel.app/pv.html?track=434) | 小倉優子 |
| 435 | [せんちめんたる じぇねれ〜しょん](https://neweffects.vercel.app/pv.html?track=435) | 時東ぁみ |
| 436 | [？でわっしょい](https://neweffects.vercel.app/pv.html?track=436) | ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子） |
| 437 | [さくらさくら咲く ～あの日君を待つ 空と同じで～](https://neweffects.vercel.app/pv.html?track=437) | marble |
| 438 | [できるかなって☆☆☆](https://neweffects.vercel.app/pv.html?track=438) | ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子） |
| 439 | [おーぷん☆きゃんばす](https://neweffects.vercel.app/pv.html?track=439) | ゆの（阿澄佳奈）・宮子（水橋かおり）・ヒロ（後藤邑子）・沙英（新谷良子）・乃莉（原田ひとみ）・なずな（小見川千明） |
| 440 | [スイートマジック (Original Version)](https://neweffects.vercel.app/pv.html?track=440) | ろん |
| 441 | [好き、以外の言葉で](https://neweffects.vercel.app/pv.html?track=441) | 小糸侑（CV.高田憂希）・七海燈子（CV.寿美菜子） |
| 442 | [hectopascal](https://neweffects.vercel.app/pv.html?track=442) | 小糸侑（CV.高田憂希）・七海燈子（CV.寿美菜子） |

```bash
./serve.sh
```

macOS 也可雙擊 `啟動播放器.command`，會在終端機啟動伺服器並開啟頁面。兩種方式都會使用 http://127.0.0.1:8765，按 Ctrl+C 停止這次啟動的伺服器。

可用 `./serve.sh 8766` 指定其他埠號（1–65535）。若同一埠號已有播放器，會直接開啟；若被其他程式占用，會提示改用其他埠號。指令檔可從任意工作目錄執行，檔案路徑也可包含空格。需要 Python 3 與 curl；YouTube 嵌入需要透過網址開啟，不能直接雙擊 HTML。

## 音檔與播放清單

《ドライブイン鳥》、《イカの魂無駄にはしない》、《DEAD or RAP！！！》和《サガ・アーケードラップ》由[鋒兄劇場](https://neweffects.vercel.app/theater.html#story)播放，保留在音檔目錄，不列入一般播放清單。

`audio/` 裡 5 個位元重複的檔名已移除（`-Star Divine- フィナーレ.mp3`、`thankful.mp3`、`田中有紀「Treasure Chest」MUSIC VIDEO.mp3`、`零 L.E.I ⧸ Enter（Animation Music Video）.mp3`、`ムリムリ進化論.mp3`），播放清單用的是 `star-divine-finale.mp3`、`egatae.mp3`、`Treasure Chest.mp3`、`Enter.mp3`、`flirtflirt.mp3`。

要讓一首出現在播放清單，需要同時補上 `pv.js` 的 `SONGS` 條目（`file`／`subs`／`fill`）、`v2.html` 的 `DEFAULT_SONGS`、`subtitles/<file>.srt` 與 `assets/ref/<work>/` 的角色與時間軸，再依序執行 `node tools/build-track-durations.mjs`、`node tools/build-song-tables.mjs`、`node tools/build-about-stats.mjs`。

## 功能

- 分類選單顯示曲號範圍，曲目選單顯示各版本的曲號。歌詞 PV 與人物 PV 都可用 `?track=1` 開啟第 01 首，既有的 `?song=` 書籤會開啟原先的歌曲。

- 首頁 PV 與第二版播放器皆提供 0–100% 音量滑桿及靜音按鈕；設定共用並自動記住，適用於 MP3、本機影音及第二版的 YouTube 音源。
- 兩版播放器皆有「上一首／下一首」按鈕，依歌曲清單順序循環切換，保留播放或暫停狀態與音量；滑鼠移到按鈕上會提示會切到哪一首（「上一首：歌名」／「下一首：歌名」，第二版切歌或清單變動後即時更新）；首頁切歌也會保留人物 PV 模式。
- 兩版播放器都有「單曲循環」（🔁）與「自動下一首」兩個開關：循環開啟時按鈕亮起，歌曲播完回到 0 秒重播（片頭、填色一起重跑）；自動下一首則在播完後接著播清單的下一首，最後一首會接回第一首。兩者互斥，開啟一個會自動關掉另一個。設定存在瀏覽器，兩版與重新開啟頁面都共用。
- 播放器依選單從上往下播放，每個分類播完後接續下一個分類。同一首歌的語言版本依中文、英文、日文、粵文排列。第二版新增或移除歌曲後，曲號會依個人清單重新排列。
- 兩版皆可按「−5秒／+5秒」倒退或快轉，會限制在歌曲起訖範圍內；進度條拖曳、鍵盤操作及中斷拖曳後均會繼續跟隨播放時間。
- 歌詞特效：卡拉OK填色、逐字彈跳、霓虹燈、逐字浮現、柔焦夢幻
- 雙語字幕（原文＋繁中）：SRT 每段第二行放繁中翻譯，顯示在英文、日文或粵文原文下方並隨時間填色；下一句預覽也同步顯示雙語
- 和聲（`［］`、`《》`、`[]`、`()` 內文字）以小字淺藍色顯示；`漢字(かな)` 與 `English phrase(カナ)` 顯示為上方注音假名
- 載歌載舞：每位卡司成員會抬手、側擺、踏步及跳躍；可切換參考人物／Q 版、選擇主唱並調整舞動強度。人數跟著該首歌的卡司走（best4u／anaru 六人、招財喵布布八人、超かぐや姫！三人），主唱選單會依歌曲重建
- MP3 以低頻偵測節拍，中頻音量驅動主唱嘴型與音符；嘴型為音量開合效果。YouTube 因無法取得音訊，使用固定 120 BPM
- 桌面舞台和控制列適應視窗高度，側欄獨立捲動；手機直向排列。長歌詞自動縮放至最多兩行，避免被舞台裁切
- 打點對時：貼上歌詞後按「開始打點」，每句開始時按 Space，可匯出 LRC
- 支援匯入 LRC／SRT，歌曲清單可新增 YouTube 網址；歌詞面板的「匯出雙語 SRT」可輸出目前時間軸的中日雙語字幕
- 歌詞同步診斷（`lrc-sync-doctor.html`，可從第二版頁首的「🩺 歌詞同步診斷」進入）：貼上或拖入 LRC 後逐行算出時長、字數與字/秒，標記「時長過短」「疑似同句拆行」「逐字時間越界」，並用時間軸把會被下一句搶走的行畫成紅色。第 4 節以播放時間推導切行與逐字進度（不用 `setTimeout`），可直接對照檢查動畫是否被下一句打斷

## 歌詞 PV

〈SUNRISE〉（小日向理瀬 ver.）可線上播放[歌詞版](https://neweffects.vercel.app/pv.html?track=1)或[人物版](https://neweffects.vercel.app/pv.html?track=1&mode=characters)，也可[下載兩版 1080p MP4](https://github.com/goldshoot0720/NewEffects/releases/tag/pv-sunrise-redrawn-2026-12-16)。兩版共用原曲、日文歌詞與繁體中文翻譯。

2026-11-25 複核了全曲庫 71 首、3,099 句的時間軸，依人聲微調 24 首的 46 句。第二版播放器也會採用內建字幕的句尾與逐字時間。[核對範圍與調整記錄](assets/ref/sync-audit/2026-11-25.md)

2026-11-21 的最近 24 小時新增歌曲、字幕與人物檢查見 [檢查記錄](assets/ref/sync-audit/2026-11-21.md)。16 首素材與站位檢查通過；歌詞尚有未可靠核對的段落，不能視為全曲同步保證。

新增 Suno 歌曲的英、日、粵版本已補齊繁體中文對照，共 24 個版本、1,293 段字幕。原文、句數、音訊與已核對的起訖時間均保留；`assets/ref/` 各曲目資料夾內的 `translations-zh.json` 逐行保存翻譯，既有 `tools/build-*-subtitles.mjs` 透過共用 `tools/bilingual-lyrics.mjs` 重建雙語 SRT，重唱段落引用同一組原文與翻譯。生日祝福曲的國語、英文、日文版原本就有雙語；粵文版補上 20 段繁中對照，時間軸沿用已核對的粵文歌詞。首頁、第二版及 MP4 共用相同字幕。

`lyric-text.js` 統一移除所有歌曲字幕顯示中的標點與裝飾符號（含原文及繁中翻譯），保留文字、數字、日文長音與注音；原始歌詞／SRT 資料、歌名、操作介面及對時不改寫。第二版匯出 LRC／雙語 SRT 也不帶標點。執行 `node tools/test-lyric-text.mjs` 可驗證兩版解析一致、雙語、注音及數字；此次依實際字幕差異只重做 41 首 MP4，5 首未變動版本不重做。

`pv.html` 是每首歌的歌詞 PV（1920×1080），用同一套 `pv.js` 在瀏覽器即時預覽，或輸出成 MP4；原本的動態歌詞播放器改為第二版本 `v2.html`，兩頁互相有連結：

- 開啟 `http://127.0.0.1:8765/pv.html?track=1` 即可從〈SUNRISE〉開始預覽。下方製作紀錄與 MP4 匯出指令中的「收錄索引」以 `pv.js` 的 `SONGS` 陣列為準，從 0 起算。
- 輸出：`node render-pv.mjs`（`pv.js` 裡的全部歌曲分批輸出到 `pv/`，預設同時兩首，可用 `--jobs 3` 調整），或 `node render-pv.mjs 1 --from 60 --to 72` 只輸出片段。需要 Google Chrome 與 ffmpeg；Windows 可自動找到標準安裝位置的 Chrome，NVIDIA 顯示卡可加 `--encoder h264_nvenc` 使用硬體 H.264 編碼。

每首歌有自己的配色主題（`pv.js` 的 `THEMES`）。〈我與國中畢業紀念冊的對話〉四語版用 `yearbook`（牛皮紙與午後陽光，天空 `#4a2e06 → #d99b1d → #ffeaa8`、歌詞填色 `#ffd63c → #ff9227`），其餘歌曲沿用原本的 `twilight`、`sunrise`、`lucky` 等。膠卷窗、舞台 LED 螢幕、地板倒影、歌詞描邊與壓暗、騎車路面這些深色底會跟著主題走；主題沒指定時仍是原本的深藍紫，換色不會動到別首。

每首歌的主視覺與成員由 `pv.js` 的 `ARTS` 和 `SONGS[].cast` 設定。`lead` 指定主唱，預設為第一位。〈SUNRISE〉使用制服與便服組，小日向理瀬擔任主唱。角色標記為 `intact` 時，播放器會保留整張立繪及原本的動作。各組早期素材製作紀錄見下文。

### 超かぐや姫！三人（畫面擷取後重畫）

這組沒有官方立繪，人物是從使用者提供的歌詞影片定格裡取下來的。最早的切圖直接沿用定格，畫面邊緣把かぐや與ツキ的腳、彩葉的前腳與手臂裁掉了，PV 與圖鑑裡都「沒有手沒有腳」，因此改用 imagegen 依原圖重畫全身立繪：

- 原圖保留在 `assets/ref/kaguya-casual.jpg`（かぐや 黑色連身裙）、`kaguya-beach.jpg`（彩葉）、`kaguya-fox.jpg`（ツキ），`tools/matte-vision.py` 產生的 `*-matte.png` 是最早切圖用的遮罩，留作對照。
- 重畫結果放在 `assets/ref/kaguya-remade/`：`generated-N.png` 是模型原圖（棋盤格底色是燒進圖裡的），`matte-N.png` 是 Vision 前景遮罩，`transparent-N.png` 是兩者合成的透明立繪。
- `python3 tools/build-kaguya-remade.py` 裁透明邊、加 8px 邊距，輸出 `assets/ref/cast/kaguya-0.png`～`kaguya-2.png`（三張都標 `intact`，因為是已經擺好姿勢的舉手／跑步／彈鍵盤，拆手腳會撕裂），更新 `cast.json` 的 `kaguya` 群組，並拼成 1920×1080 群像主視覺 `assets/ref/kaguya-group.png`。
- 這組只有三個人，PV 的舞台分鏡會自動排成「主唱中央、左右各一位」的三人隊形（`pv.js` 的 `stage` 鏡頭對五人以下有專用配置）。

### 招財喵布布八人（單張立繪）

幸運八人使用透明人物切圖。牙妹已依使用者提供的橘髮持書圖替換成 Claude 娘，魚妹改為白髮龍角的 GPT 娘；鯨魚娘以角色圖鑑的三視圖正面為基準重新去背，其他五位沿用既有切圖。國語、英語、日語與粵語版共用此八人卡司，兩版播放器、人物 PV 與圖庫同步更新。來源對照與完整提示見 [assets/ref/lucky-remade/README.md](assets/ref/lucky-remade/README.md)。

四版的舞台、騎車、群像與人物 PV 皆讓鋒兄、塗哥並列中央；第二版預設也使用雙 C 位，手動選主唱時可覆寫。騎車鏡頭顯示全員，雙人膠卷與三人視窗每 2.4 秒依序輪換人物，視窗標題顯示姓名。

- `assets/ref/lucky-remade/lucky-1.png`～`lucky-7.png` 保存七張透明原圖，保留服裝、白鞋與配件；Claude 娘保留書與長裙，GPT 娘保留龍角、翅膀、尾巴及 GPT 紋飾，依使用者要求移除右上方的藍色 Sora2 符號與軌跡。
- `node tools/rebuild-lucky.mjs`：依 alpha 裁切空白、加透明邊距，更新 `assets/ref/cast/lucky-1.png`～`lucky-7.png` 與 `cast.json`，再重建群像。`node tools/cutout-solo.mjs` 會自動使用相同流程，避免舊白底填充挖掉白鞋。
- `node tools/build-group.mjs`：單獨把目前八張切圖拼成 1920×1080 群像主視覺 `assets/ref/lucky8.png`，並印出 `ARTS.lucky8` 要用的臉部座標。
- 這一組在人物 PV 裡只有一組造型（沒有四組輪替），因為切圖來自各自獨立的立繪，改用 4×2 網格排列。

英文版「統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(英文歌詞)」獨立加入兩版歌曲清單（PV 收錄索引 10），使用使用者提供的 [Suno 音源](https://suno.com/s/NNjWp4nInpeloTf5)，附 20 段英中雙語同步字幕。沿用相同八人與鋒兄主唱，MP3、SRT 均納入 repo 供線上版使用；來源與原始歌詞見 [assets/ref/LUCKY-EN.md](assets/ref/LUCKY-EN.md)。

日文版「統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(日文歌詞)」獨立加入兩版歌曲清單（PV 收錄索引 11），使用使用者提供的 [Suno 音源](https://suno.com/s/xb8brpvBy23lIyfx)，附 20 段日中雙語同步字幕。沿用相同八人與鋒兄主唱，MP3、SRT 均納入 repo 供線上版使用；來源與原始歌詞見 [assets/ref/LUCKY-JA.md](assets/ref/LUCKY-JA.md)。

粵文版「統一發票頭獎得主鋒兄威力彩頭獎得主塗哥(粵文歌詞)」獨立加入兩版歌曲清單（PV 收錄索引 12），使用使用者提供的 [Suno 音源](https://suno.com/s/a0XTF9CAMxLNOtBc)，附 20 段粵中雙語同步字幕。沿用相同八人與鋒兄主唱，MP3、SRT 均納入 repo 供線上版使用；來源與原始歌詞見 [assets/ref/LUCKY-YUE.md](assets/ref/LUCKY-YUE.md)。

### 最瞎結婚理由：中、英、粵、日四版

已新增〈最瞎結婚理由〉（PV 收錄索引 14）、〈最瞎結婚理由(英文歌詞)〉（15）、〈最瞎結婚理由(粵文歌詞)〉（16）、〈最瞎結婚理由(日文歌詞)〉（17）。四版各有完整 MP3 與依音訊對時的原文字幕（33／34／34／34 句），兩版播放器與人物 PV 共用既有幸運八人，鋒兄、塗哥預設並列中央。歌詞保留使用者提供的牙妹／魚妹、日文假名與空格等原文；來源、歌詞與可重建的時間軸見 [assets/ref/wedding/README.md](assets/ref/wedding/README.md)。音訊與字幕均納入 repo，供部署版播放。

執行 `node tools/build-wedding-subtitles.mjs` 可重建四版字幕；直接開啟 `/?track=46`、`/?track=47`、`/?track=49`、`/?track=48` 預覽。

### 鋒兄進化 Show！🔥：中、英、粵、日四版

已加入使用者提供的〈鋒兄進化 Show！🔥〉中文（PV 收錄索引 18）、英文（19）、粵文（20）、日文（21）四首完整音源與同步歌詞。兩版播放器、人物 PV 使用幸運八人，鋒兄、塗哥預設並列中央。原文及來源保存在 [assets/ref/evolution/README.md](assets/ref/evolution/README.md)，可執行 `node tools/build-evolution-subtitles.mjs` 重建字幕。

### 喵布布本喵掉的毛

已加入〈喵布布本喵掉的毛〉（PV 收錄索引 22）完整 MP3 與 48 句同步歌詞，保留使用者原文及和聲。兩版播放器使用幸運八人，由喵布布擔任預設主唱與中央人物，其他成員同場演出；人物 PV 沿用八人造型。來源、原文與可重建的時間軸見 [assets/ref/bubu-fur/README.md](assets/ref/bubu-fur/README.md)，執行 `node tools/build-bubu-fur-subtitles.mjs` 可重建字幕。

英文版「喵布布本喵掉的毛(英文歌詞)」（PV 收錄索引 23）使用另一首完整 Suno 音源及 48 句英文原文同步字幕，保留喵聲與和聲。沿用同一八人卡司與喵布布中央站位，中英版音源及時間軸各自獨立；兩版播放器與人物 PV 都可選取。

日文版「喵布布本喵掉的毛(日文歌詞)」（PV 收錄索引 24）附完整音源及 48 句日文原文同步字幕，保留假名、空格與和聲；同樣沿用喵布布中央站位，時間軸依日文音源獨立對齊。

粵文版「喵布布本喵掉的毛(粵文歌詞)」（PV 收錄索引 25）附完整音源及 48 句粵文原文同步字幕，保留「甩嘅毛」等粵文用字與和聲；同樣沿用喵布布中央站位，時間軸依粵語音源獨立對齊。

### 水電進化 Show

已加入〈水電進化 Show〉（PV 收錄索引 26）完整 MP3 與原文同步歌詞，依使用者提供的新音源獨立對時。兩版播放器與人物 PV 沿用幸運八人，鋒兄、塗哥預設並列中央。來源、27 行原文與時間軸見 [assets/ref/plumbing-evolution/README.md](assets/ref/plumbing-evolution/README.md)，可用 `node tools/build-plumbing-subtitles.mjs` 重建 SRT。

英文版「水電進化 Show(英文歌詞)」（PV 收錄索引 27）另存完整音源、使用者英文原文與同步字幕，兩版播放器與人物 PV 皆可選取，時間軸不沿用中文版。

日文版「水電進化 Show(日文歌詞)」（PV 收錄索引 28）保留完整音源、28 行假名歌詞與和聲，依日文音源獨立對時，沿用幸運八人卡司。

粵文版「水電進化 Show(粵文歌詞)」（PV 收錄索引 29）保留完整音源、28 行粵文原文及和聲，依粵語音源獨立對時，同樣使用幸運八人，鋒兄、塗哥預設並列中央。

### 鋒塗力百年夢

已加入〈鋒塗力百年夢〉（PV 收錄索引 30）完整 MP3 與原文同步字幕，保留使用者的 32 行歌詞與重複段落。兩版播放器、人物 PV 沿用幸運八人，鋒兄、塗哥預設並列中央。來源、原文與時間軸見 [assets/ref/fengtuli/README.md](assets/ref/fengtuli/README.md)，可用 `node tools/build-fengtuli-subtitles.mjs` 重建 SRT。

英文版「鋒塗力百年夢(英文歌詞)」（PV 收錄索引 31）附獨立完整音源、32 行英文原文及同步字幕，沿用相同八人卡司與雙中央站位，兩版播放器與人物 PV 皆可選取。

日文版「鋒塗力百年夢(日文歌詞)」（PV 收錄索引 32）附獨立完整音源、32 行假名原文及同步字幕，保留全形空格與和聲，沿用相同八人卡司與雙中央站位。

粵文版「鋒塗力百年夢(粵文歌詞)」（PV 收錄索引 33）附獨立完整音源、32 行粵文原文及同步字幕，保留粵文用字與和聲，沿用相同八人卡司與雙中央站位。

### 我與國中畢業紀念冊的對話

已加入中文（PV 收錄索引 34）、英文（35）、日文（36）、粵文（37）四份完整音源與原文同步字幕。中文長篇對話拆成 95 個短句；其餘三版保留各自的原文分段，獨立對時，實際重唱的句子再次顯示。同一首的四語版本排在一起，舊網址編號保持不變。來源、全文與重建方法見 [assets/ref/yearbook/README.md](assets/ref/yearbook/README.md)，可用 `node tools/build-yearbook-subtitles.mjs` 重建 SRT。

### 塗哥水電王子爆紅

已加入使用者提供的長篇故事歌曲〈塗哥水電王子爆紅〉（PV 收錄索引 38），完整音源與同步字幕均隨 repo 部署。全文保留，拆成 83 個短句方便閱讀；沿用幸運八人，塗哥為預設主唱，鋒兄、塗哥並列中央。來源、全文與時間軸見 [assets/ref/plumbing-prince/README.md](assets/ref/plumbing-prince/README.md)，可用 `node tools/build-prince-subtitles.mjs` 重建 SRT。

英文版（PV 收錄索引 39）、日文版（40）及粵文版（41）各附獨立完整音源、使用者原文與同步字幕，兩版播放器與人物 PV 皆可選取。原文完整保存，粵文重唱段落重複引用原文行，實際略唱的三行記錄於時間軸，字幕依演唱顯示。四版依中文、英文、日文、粵文排列。

### 鋒兄的傳奇人生

已加入中文（PV 收錄索引 42）、英文（43）、日文（44）、粵文（45）的完整 MP3、使用者原文與同步字幕，兩版播放器及人物 PV 均使用幸運八人，鋒兄預設主唱，鋒兄、塗哥並列中央。各版音訊獨立對時，重唱及略唱另記於時間軸，完整原文不刪改。來源與重建方法見 [assets/ref/feng-legend/README.md](assets/ref/feng-legend/README.md)，可用 `node tools/build-legend-subtitles.mjs` 重建字幕。

### さらば碧き面影（ロードオブメジャー原唱／V西2025 翻唱）

〈さらば碧き面影〉是《メジャー》（棒球大聯盟）第二季片頭曲，原唱為ロードオブメジャー。第 13 號 PV 使用 V西2025 的翻唱版本。詳見[日本媒體藝術資料庫的第二季條目](https://mediaarts-db.artmuseums.go.jp/id/C13091)。音檔長 224.92 秒，附 41 段日中雙語同步字幕。三張參考圖重建為十六位 V西2025 球員與監督樋口楓，共十七張獨立透明人物；兩版播放器、人物 PV 與人物圖庫共用，預設舞台主唱為壱百満天原サロメ。人物 PV 固定此組，以 6×3 排列，歌詞舞台與尾聲合照也顯示全員。來源、人物索引、重建方法及 imagegen 提示見 [assets/ref/vwest/README.md](assets/ref/vwest/README.md)。MP3、字幕與人物素材均納入 repo 供線上版使用。

### メジャー與 Memories Offシリーズ

| 歌詞 PV | 分類 | 此版本演唱者 | 人物 |
| --- | --- | --- | --- |
| [心絵](https://neweffects.vercel.app/pv.html?track=27) | メジャー 第 1 季 OP | 鳴海星來翻唱，原唱為ロードオブメジャー | 翻唱者與參考圖中的六位動畫人物 |
| [PLAY THE GAME](https://neweffects.vercel.app/pv.html?track=25) | メジャー 第 3 季 OP | ロードオブメジャー | 六位動畫人物 |
| [光と影のラプラス](https://neweffects.vercel.app/pv.html?track=38) | Memories Offシリーズ | 亜咲花 | 《シンスメモリーズ 星天の下で》的五位女主角 |

三首都使用提供的完整 MP3 和日文歌詞，附繁中翻譯。日中字幕分別為 37、34、24 句，依各版本的人聲對時。人物立繪以附圖生成，供歌詞 PV、人物 PV、第二版播放器和切圖頁共用。

### gnosinA -ODYSSEY-

《gnosinA -ODYSSEY-》收錄的[葛飾ラプソディー](https://neweffects.vercel.app/pv.html?track=78)由音ノ乃のの與セレナーデ・オックスブラッド合唱，[おはよう。](https://neweffects.vercel.app/pv.html?track=79)由千代浦蝶美獨唱。兩首皆附日文歌詞、繁中翻譯與依封面重繪的[六人立繪](https://neweffects.vercel.app/pv.html?mode=characters&cast=gnosina)。[專輯發行資料](https://prtimes.jp/main/html/rd/p/000000021.000091327.html)

曲號 80–88 新增九首翻唱。80–81 沿用《gnosinA -ODYSSEY-》六人立繪，82–83 使用[《gnosinA》](https://yuzuriharecords.jp/2023/12/14/discography-03/)七人立繪，84–88 使用[《gnosinA -Beyond-》](https://yuzuriharecords.jp/2024/12/10/%E3%80%8Cgnosina-beyond-%E3%80%8D-various-artists/)六人立繪。歌詞 PV、人物 PV 與第二版播放器共用原始音檔、日文歌詞、繁中翻譯及逐字時間軸。〈ヒカリへ〉的日文由音檔聽寫，其餘依提供的歌詞與實際演唱分段。逐字時間以人聲對齊，多字音節與延音採內插估算。

### アイドルマスター ミリオンライブ！

〈U・N・M・E・Iライブ〉使用 4 分 21 秒完整版，附 52 句日文與繁中字幕。春日未来、最上静香、箱崎星梨花的立繪依參考圖重繪。這首歌是《アイドルマスター ミリオンラジオ！》的主題曲。[歌詞 PV](https://neweffects.vercel.app/pv.html?track=41) · [Lantis 發行資料](https://www.lantis.jp/imas/release_LACM-14234.html)

### 逆転裁判

WEST. 演唱的兩首第一季片頭曲共用五位重新繪製的人物立繪，分別是成歩堂龍一、綾里真宵、糸鋸圭介、矢張政志與綾里春美。兩首皆使用完整版錄音與日文、繁中雙語字幕。

| 歌詞 PV | 片頭曲 | 字幕 |
| --- | --- | ---: |
| [逆転Winner](https://neweffects.vercel.app/pv.html?track=39) | 第 1 首 | 54 句 |
| [人生は素晴らしい](https://neweffects.vercel.app/pv.html?track=40) | 第 2 首 | 24 句 |

### ユラリユレル：ひまわりサーカス十人

「ユラリユレル [NOMELON NOLEMON]」已加入歌詞 PV（收錄索引 8）與第二版播放器，使用 `yurariyureru.mp3` 與 39 段日中雙語 `yurariyureru.srt`，兩檔均納入 repo 供部署版使用。十位人物依使用者提供的圖片獨立去背，PV、人物 PV、播放器及主唱選單使用相同十人，預設主唱為鶴巻瑞佳；人物 PV 固定此組，以 5×2 排列。

原圖、透明圖、群像與完整提示記錄在 [assets/ref/growup/README.md](assets/ref/growup/README.md)。執行 `node tools/build-growup.mjs` 可重建十張切圖、`cast.json` 與群像 `assets/ref/growup/group.png`。

### Forever＆ever：メモリーズオフ 双想

已加入彩音的〈Forever＆ever〉（PV 收錄索引 46，約 256.92 秒），為遊戲《メモリーズオフ 双想 Break out of my shell》的片頭曲。兩版播放器使用使用者提供的 MP3、封面與日中雙語字幕；YouTube ID `31bvn6GUtaI`。六位女主角依封面重建為可舞動的透明立繪，預設主唱為畫面中央的洲宮紗絵。人物 PV 固定此組。原文、翻譯與時間軸見 [assets/ref/forever/README.md](assets/ref/forever/README.md)。

歌詞時間軸改成逐句對到實際唱出的那一段：`timings-ja.json` 存的是每句量到的起唱與唱完時間（`final: true`），SRT 句尾不再一律拖到下一句開始前，間奏前那幾句不會再多留 0.4～2 秒；填色也不會在沒人唱的時候才亮完。這首一句常有兩段（「宝物みたいな時間　未来動かす小さな願い」中間隔了兩秒半），`assets/ref/forever/fill-ja.json` 另記每個字的起唱與唱完時間，填色跟著字走，句中停頓就停在那裡；資料由 `tools/build-forever-fill.mjs` 從 `asr-ja.json` 重建。

### 月に向かって撃て：星街すいせい

已加入歌詞 PV（收錄索引 47，約 208.26 秒）與第二版播放器，使用使用者提供的 MP3、官方 MV 截圖（已裁掉底部播放器 UI）與 47 段日中雙語字幕。十一位人物由使用者提供的透明角色卡去背：`tools/cutout-tsuki.py` 只保留每張卡的最大 alpha 連通塊（人物本體），去掉左側名字與裝飾星，輸出 `assets/ref/cast/tsuki-0..10.png`，並拼成 1920×1080 群像 `assets/ref/tsuki-group.png`。PV 與人物 PV 固定這十一人，主唱預設為山吹有栖。

### 声の軌跡：Soala

已加入歌詞 PV（收錄索引 48，約 199.08 秒）與第二版播放器，為 TV 動畫《真夜中ハートチューン》ED 主題曲；使用使用者提供的 2026-01-28 音源 MP3 與 32 段日中雙語字幕。這份是 3 分 19 秒的正式音檔，字幕含第三次副歌；先前 MV 音檔間奏後的「(忘れられなかったの)」這句，這份音檔沒有唱。人物與同作 OP「月に向かって撃て」共用十一位角色（山吹有栖、井ノ華六花、日芽川寧々、霧乃イコ、雨月しのぶ、安藤檸檬、アイコ、百歳あお、ヒズミ、山吹りいな、山吹美兎），主視覺 `assets/ref/tsuki-cover.jpg`，群像 `assets/ref/tsuki-group.png`。主題 `voice` 仍把畫面壓成夜藍與霧青，和 OP 的月面紫分開；主唱預設為山吹有栖。

### $・¥・€：ドル・円・ユーロ

已加入歌詞 PV（收錄索引 49，約 218.67 秒）與第二版播放器，使用使用者提供的 MP3 與 53 段日中雙語字幕。這首是各國貨幣名的唸唱，用 `lucky` 主題（紅金、金幣粒子）；這首是 TV 動畫《FX戦士くるみちゃん》的 ED，卡司與主視覺都用同作的久留美四人（福賀くるみ、小金萌智子、山師芽吹、高根やす子），主唱預設為福賀くるみ。音檔與字幕均納入 repo。

日文原文與繁中翻譯存在 `assets/ref/money/lyrics-ja.txt`、`lyrics-zh.txt`，時間軸是 `timings-ja.json`。歌詞是使用者提供的完整 53 行，對時走 `faster-whisper large-v3-turbo` 取詞級時間戳後由 `tools/align-lyrics.py` 逐字對齊；唸唱段（セント／コペイカ 起那幾句）與末段副歌 ASR 認不出來，改用帶歌詞提示的分段轉錄結果手動定起唱點，`timings-ja.json` 全部標了 `final`，`tools/build-srt.py` 因此不再套用提前與延長的舊規則。八個句子起點另外用 `large-v3-turbo` 重聽確認，聽到的詞與該句歌詞一致。

`parseSrt` 原本用 U+3040–U+30FF 判斷「這行有沒有假名」，這個範圍把 U+30FB「・」也算進去，中文翻譯只要用了間隔號就會被當成日文併進主歌詞；這首的「錢・文・厘！…」正好踩到，畫面上變成兩行疊在一起。判斷已縮到真正的假名區間（含長音符），這句恢復成日文主詞＋下方中文翻譯。

### 最最最高級のお世話して：angela

已加入歌詞 PV（收錄索引 51，約 194.11 秒）與第二版播放器，為 TV 動畫《才女のお世話》OP 主題曲；使用使用者提供的 MP3 與 46 句日中雙語字幕。八位角色由使用者提供的八張官方全身立繪去背：`tools/build-osewa.mjs` 對已去背的 PNG 直接用 alpha、對白底 JPG 從邊緣做白色洪水填充，輸出 `assets/ref/cast/osewa-0..7.png`、`cast.json` 的 `osewa` 群組與學院禮堂群像 `assets/ref/osewa/group.png`；歌詞 PV、人物 PV、切圖庫與第二版播放器共用同一組。主題 `osewa` 走貴皇學院的深夜藍到金色午後，主唱預設為友成伊月。

長句依實際唱出的樂句拆成 46 句，第二輪副歌比第一輪短（少了兩句「最最最高級／最最最大限」的呼應），與原曲一致；時間軸用 `faster-whisper large-v3-turbo` 的詞級時間戳逐句核對，`node tools/build-osewa-subtitles.mjs` 可重建字幕。來源、角色索引與重建方法見 [assets/ref/osewa/README.md](assets/ref/osewa/README.md)。音檔與字幕均納入 repo。

### 完璧じゃないわたし：前島亜美

已加入歌詞 PV（收錄索引 50，約 216.64 秒）與第二版播放器，為 TV 動畫《才女のお世話》ED 主題曲；使用使用者提供的 MP3 與 42 段日中雙語字幕。人物與同作的 OP「最最最高級のお世話して」共用同一組八位官方立繪（友成伊月、此花雛子、天王寺美麗、都島成香、鶴見静音、大将勝也、朝日花蓮、此花華玄），主視覺 `assets/ref/osewa/group.png`；主題 `perfect` 走薔薇色聚光燈配金邊與火花粒子，與 OP 的學院夜藍區隔，主唱預設為友成伊月。

對時同樣是 `ffmpeg` 轉 16 kHz 單聲道後，用本機 `whisper-cli`（`large-v3-turbo`）取逐字時間戳，再由 `tools/align-lyrics.py` 對齊歌詞、`tools/build-srt.py` 輸出。使用者提供的歌詞少了 C 段四句（「孤独から／救ってくれたヒーロー／どんな日々も／もう怖くないよ」，約 149.7–162.6 秒），三次獨立辨識結果一致，已補進字幕；其餘句子照原文，間奏前的句尾不再拖到下一句。

逐字填色由 `tools/build-perfect-fill.mjs` 產生：把每一句的每個字對到 `assets/ref/perfect/asr-ja.json` 的逐字時間，寫回 `assets/ref/perfect/fill-ja.json`。標了 `hand: true` 的句子是人工逐句核對過的，重建時改用句子文字對回目前的分鏡（字幕重排後索引會變），不會被覆蓋。目前 43 句裡有 38 句是逐字時間，其餘 5 句（兩句 `(Fu nya nya)` 和聲、三句對不上的短句）沿用原本的線性＋能量估算。`tools/check-srt-timing.py` 會列出每句與 ASR 的起唱、收尾落差，`tools/retime-from-asr.py` 可在需要時整句重對。

整首一次轉錄會累積漂移（後半段可差三秒以上），所以另有 `tools/retime-by-cue.py`：**逐句**開小視窗、帶該句歌詞當提示跑 `whisper-cli`（`large-v3-turbo`，DTW token 時間），再與歌詞做 Levenshtein 對齊，起唱取第一個對上的字的詞頭、收尾取最後一個對上的字的詞尾。逐句結果互相獨立，不會漂移；短應答句（`じゃないあなた` 等）用單調性保護避免咬到前一句。最終時間軸固定在 `tools/build-perfect-subtitles.mjs`（`node tools/build-perfect-subtitles.mjs` 可重建 SRT），與逐字填色的時間互相對齊。

### DAYS!：Aooo

已加入歌詞 PV（收錄索引 52，約 231.00 秒）與第二版播放器，為 TV 動畫《グロウアップショウ ～ひまわりのサーカス団～》ED 主題曲；使用使用者提供的 MP3 與 57 段日中雙語字幕。人物沿用同作的十人（`growup`），主視覺 `assets/ref/growup/group.png`，主題 `days` 是放學後的晴空到向日葵黃，主唱預設為鶴巻瑞佳。原文、翻譯與時間軸保存在 `assets/ref/days/`（見 [assets/ref/days/README.md](assets/ref/days/README.md)），可用 `node tools/build-days-subtitles.mjs` 重建 SRT。

### FX戦士くるみちゃん：福賀くるみ(CV.鈴木愛奈)

已加入歌詞 PV（收錄索引 53，約 203.75 秒）與第二版播放器，為 TV 動畫《FX戦士くるみちゃん》OP 主題曲；使用使用者提供的 MP3 與 60 段日中雙語字幕（日文原文取自歌ネット，依實際唱出的樂句拆句）。整句字幕與逐字填色共用時間軸，由 `node tools/build-fx-fill.mjs` 同時重建 SRT、句框及填色，`node tools/test-fx-fill.mjs` 驗證 60 句資料一致。2026-11-18 再次修正前段填色漏掉句首、後段追証だ起點、英文尾段及重複喊聲；約97–105秒的三句相似對話仍需人耳確認，樂句內插值的限制見 `assets/ref/fx/README.md`。四位角色福賀くるみ、小金萌智子、山師芽吹、高根やす子由 `tools/cutout-fx.py` 裁切並拼成群像 `assets/ref/fx-group.png`；主題 `fx` 走交易畫面的深夜藍到洋紅、K 線紅綠，主唱預設為福賀くるみ。四人卡司在舞台分鏡另有一組站位（兩位配角站前排兩側、第三位站主唱左後方，後排中央會整個被主唱擋住）；片頭與 HUD 的 `series` 用主唱名「福賀くるみ」，避免和歌名重複顯示。

### 人にやさしく：THE ROLLING GIRLS

已加入歌詞 PV（收錄索引 54，約 201.45 秒）與第二版播放器，為 TV 動畫《ローリング☆ガールズ》ED 主題曲的翻唱版；使用使用者提供的 MP3 與 35 段日中雙語字幕。時間軸以 `tools/asr.py`（large-v3-turbo）的逐句結果為底，長句依樂句切開，103.4–136 秒是純間奏不掛字幕，可用 `node tools/build-rolling-subtitles.mjs` 重建 SRT。四位角色森友望未、御園千綾、響逢衣、小坂結季奈由 `tools/cutout-rolling.py` 從並排立繪去背、只保留最大連通域（避免夾到鄰人的頭髮與身體），拼成群像 `assets/ref/rolling-group.png`；主題 `rolling` 走旅途小鎮的黃昏到夜色，路燈暖橘配藍紫天空，主唱預設為森友望未。

### 未来は僕等の手の中：逆境無頼カイジ

已加入歌詞 PV（收錄索引 55，約 149.00 秒）與第二版播放器，為 TV 動畫《逆境無頼カイジ》OP 主題曲；使用使用者提供的 MP3 與 28 段日中雙語字幕。時間軸由 `tools/asr.py`（large-v3-turbo）加上開頭 0–36 秒的局部視窗重跑取得：0–11.98 秒前奏、60.98–93.30 秒吉他間奏、96.14–101.04 秒間奏都不掛字幕，可用 `node tools/build-mirai-subtitles.mjs` 重建 SRT。角色改用 `tools/cutout-kaiji.py` 從白底八人立繪切出的八張獨立精靈（船井、遠藤勇次、古畑、北見、伊藤開司、石田、大槻、兵藤和尊），主唱伊藤開司；主題 `mirai` 走夕陽與鐵鏽紅。

### 負け犬たちのレクイエム：逆境無頼カイジ

已加入歌詞 PV（收錄索引 56，約 322.20 秒）與第二版播放器，為 TV 動畫《逆境無頼カイジ》ED 主題曲；使用使用者提供的 MP3 與 33 段日中雙語字幕。歌詞唱兩輪，末尾多一次「今 負け犬達の勝負の時が始まる」與一句「アーメン」；197–199 秒 ASR 冒出的「作詞・作曲」是幻聽，不採計。時間軸寫在 `tools/build-makeinu-subtitles.mjs`，可用 `node tools/build-makeinu-subtitles.mjs` 重建。角色沿用同一組 `kaiji` 八人精靈，主題 `makeinu` 是深紫黑到血紅的黑暗版配色。

### Chase the Light!：Fear, and Loathing in Las Vegas

已加入歌詞 PV（收錄索引 57，約 221.77 秒）與第二版播放器，使用使用者提供的 MP3 與 39 段日中雙語字幕。這首是高速電子金屬，英文段落的 ASR 幾乎辨識不出來（實測兩次都只得到 "Time to die"、"I can't do it with my life" 這類幻聽），因此時間軸改用段落錨點＋段內字數比例分配：30.00 進歌、39.70 英文 A 段、69.80 第二個 A 段、78.20 日文副歌、151.70 英文 B 段、216.34 收；98.12–151.70 是嘶吼／間奏，不掛字幕。時間表寫在 `tools/build-chase-subtitles.mjs`，可重建。主視覺與兩版舞台統一使用 `kaiji` 八人，主題 `chase` 是深夜藍到電光青、配洋紅脈衝。人物 PV 改用 `kaiji` 那組八張已切好的精靈排排站：九人合圖裡的角色本來就互相重疊，整張當一個精靈只會擠在畫面中央、還被標成 1 MEMBERS。

### CからはじまるABC：忘れらんねえよ

已加入歌詞 PV（收錄索引 58，約 172.33 秒）與第二版播放器，使用使用者提供的 MP3 與 22 段日中雙語字幕。時間軸由 `tools/asr.py`（large-v3-turbo）取得：24.74 秒先唱一次副歌鉤子，35.36 才進主歌，142.00 再唱一次收尾，148 之後是吆喝聲不掛字幕。時間表寫在 `tools/build-abc-subtitles.mjs`，可重建。主視覺與兩版舞台統一使用 `kaiji` 八人，主題 `abc` 是奶油黃到橙紅的日式搖滾晴天配色；人物 PV 同樣改用 `kaiji` 的八張精靈排排站。

### 月の爆撃機：THE ROLLING GIRLS

已加入歌詞 PV（收錄索引 61，約 209.20 秒）與第二版播放器，為 TV 動畫《ローリング☆ガールズ》的插入歌，由劇中樂團 THE ROLLING GIRLS 演唱；使用使用者提供的 MP3 與 20 段日中雙語字幕。時間軸由 `tools/asr.py`（large-v3-turbo）取得，ASR 把「手がかりになるのは／薄い月明かり」與「白い月の／真ん中の／黒い影」拆成小段，字幕按歌詞合回一句；97.82–124.43 是間奏。時間表寫在 `tools/build-bakugeki-subtitles.mjs`。角色沿用 `rolling` 那組四人精靈，主題 `bakugeki` 是深夜鈷藍配銀白月光與警示紅。九首劇中歌（收錄索引 61–69）的標籤統一比照〈人にやさしく〉：`ver` 為 THE ROLLING GIRLS，`series` 與 `tv` 為「ローリング☆ガールズ」，`kicker` 為「挿入歌」，片頭因此顯示「TVアニメ「ローリング☆ガールズ」挿入歌」，HUD 也不會再把歌名重複顯示成「月の爆撃機 / 月の爆撃機」。

### 英雄にあこがれて／1000のバイオリン／脳天気：THE ROLLING GIRLS

三首一起加入（收錄索引 62–64）與第二版播放器，使用使用者提供的 MP3 與日中雙語字幕。時間軸都由 `tools/asr.py`（large-v3-turbo）取得，重建指令分別是 `node tools/build-eiyuu-subtitles.mjs`、`node tools/build-1000-subtitles.mjs`、`node tools/build-notenki-subtitles.mjs`。

- **英雄にあこがれて**（226.72 秒，23 句）：0–30 秒是前奏，副歌「おしまれながら死んでゆく英雄にあこがれ」在 172 秒之後才出現（使用者提供的歌詞把它列在最前面）。主題 `eiyuu` 是鏽紅與鐵灰。
- **1000のバイオリン**（272.68 秒，32 句）：副歌重複三次，125–174 秒是間奏。主題 `violin` 是晴空藍與草原綠。
- **脳天気**（257.13 秒，19 句）：約 15.7 秒前奏，102–131 秒是「いい天気だ」呼喊段。主題 `notenki` 是正午晴空。

三首角色都沿用 `rolling` 那組四人精靈。

### TRAIN-TRAIN／シャララ／STONES／夕暮れ／終わらない歌：THE ROLLING GIRLS

五首一起加入（收錄索引 65–69）與第二版播放器，使用使用者提供的 MP3 與日中雙語字幕。時間軸都由 `tools/asr.py`（large-v3-turbo）取得，統一由 `node tools/build-cover5-subtitles.mjs` 重建（五首的表都在同一支腳本裡）。

- **TRAIN-TRAIN**（246.13 秒，52 句）：ASR 很準，主要是把「走って行け／どこまでも」照歌詞拆成獨立句。
- **シャララ**（169.61 秒，18 句）：開頭 7 秒是「シャララ」的清唱，副歌重複多次。
- **STONES**（206.36 秒，21 句）：整首 ASR 漏掉前兩句，21.11 秒起是另外用 16–36 秒的局部視窗補的。
- **夕暮れ**（251.97 秒，26 句）：整首 ASR 漏掉第一句，16.96 秒起用 6–24 秒的局部視窗補；112.61–148.40 秒是間奏。
- **終わらない歌**（179.12 秒，32 句）：整首 ASR 只抓到第 1、4 句，中間兩句用 6–34 秒的局部視窗補齊。

五首角色都沿用 `rolling` 那組四人精靈，各自主題：`traintrain` 夜行列車、`sharara` 童話粉紫、`stones` 苔綠石灰、`yuugure` 晚霞橘紅、`owaranai` 深夜紅黑。

### INSIDE IDENTITY：Black Raison d’être

已加入歌詞 PV（收錄索引 70，約 260.37 秒）與第二版播放器，為 TV 動畫《中二病でも恋がしたい！》的 ED；使用者提供的是白河しらせ・ももしき・綿宮あひる・すいみゃ 四人的翻唱版，`ver` 沿用原唱 Black Raison d’être。歌詞由使用者提供，時間軸以 `tools/asr.py`（large-v3-turbo）取得，ASR 把「可愛い～って誰かが言って／となりでこだまして」這類句子拆成兩段，字幕照歌詞合回一句；片頭、橋段和副歌的部分句界依這個翻唱版本的人聲校正。九句另有逐詞填色時間，供兩個播放器共用。執行 `node tools/build-inside-subtitles.mjs` 可一起重建 SRT 與填色時間檔。

歌詞 PV 的主視覺採用原版紅底封面 `assets/ref/inside-identity/cover.jpg`。四位歌手的全身立繪依封面與影片畫面重繪，存於透明人物圖 `assets/ref/inside-identity/lineup.png`。執行 `python3 tools/cutout-inside.py` 可重建四張切圖與清單。歌詞 PV、人物 PV、切圖頁與第二版播放器共用這組立繪。

### 明日へのBreakShoot：葉山陽和 ver.

已加入歌詞 PV（收錄索引 9）與第二版播放器，使用 `明日へのBreakShoot [葉山陽和ver.].mp3`、35 段日中雙語 `明日へのBreakShoot.srt` 及使用者提供的專輯封面 `assets/ref/breakshoot-cover.png`。十二位人物使用依新參考合圖重製的 `casual` 透明切圖；兩版主唱皆預設為葉山陽和（索引 1），第二版提供十二人的主唱選單，人物 PV 固定使用這組十二人，排成 6×2。音檔與字幕均納入 repo。

漢字與英文的假名讀音保留在日文字幕中並顯示為 ruby，例如 `眩(まば)`、`Break shoot(ブレイクシュート)`、`New Dream(ニュードリーム)`；英文和聲中的讀音不會打斷和聲樣式。來源與對時說明見 [assets/ref/BREAKSHOOT.md](assets/ref/BREAKSHOOT.md)。

### 制服／便服十二人重製

`assets/ref/casual-remade/source.png` 保存使用者提供的十二人參考圖。以內建 imagegen 逐位保留臉型、服裝、姿勢與配件，補齊被鄰近人物擋住的邊緣，去除色條、倒影與人物殘片，替換 `assets/ref/cast/casual-0.png`～`casual-11.png`。新版沿用索引順序，所有使用 `casual` 的 PV 與播放器共用替換後素材；人物 PV 改為獨立 6×2 站位。

執行 `node tools/build-casual-remade.mjs` 可由已保存的透明圖重建十二張切圖、`cast.json` 與群像 `assets/ref/casual-remade/group.png`。舊入口 `node tools/cutout.mjs` 會略過此組舊色條切割並沿用新素材。來源、索引及完整提示見 [assets/ref/casual-remade/README.md](assets/ref/casual-remade/README.md)。同時修正既有「御社智」的素材對應為索引 8；索引 11 是ティーナ・メルキース。

### 黃昏舞台服九人重製

`assets/ref/stage-remade/source.webp` 保存黃昏舞台的九人合圖。九人在原圖裡互相重疊，舊的垂直分割切割（`tools/cutout.mjs`）會把鄰居的裙襬碎片一起帶進每張切圖，邊緣是直切的垂直硬邊，因此本組九張切圖曾經是嚴重破圖。

改以內建 imagegen 逐位重製成獨立透明立繪，去除背景、鄰居人物與所有殘片，保留原臉型、髮色、眼睛、表情、姿勢與服裝細節，替換 `assets/ref/cast/stage-0.png`～`stage-8.png`。執行 `node tools/build-stage-remade.mjs` 可由已保存的透明圖重建九張切圖並更新 `cast.json`；舊入口 `node tools/cutout.mjs` 會略過此組舊垂直分割切割。人物 PV 的黃昏段落仍以整張群像 `assets/ref/stage9-matte.png` 側彎呈現，本組切圖只用於素材頁與下載。來源、索引、去背流程及完整提示見 [assets/ref/stage-remade/README.md](assets/ref/stage-remade/README.md)。

### 風の中は走るっきゃないっ！ 七人（含單曲封面少女）

三月のパンタシア演唱的《生徒会にも穴はある！》片頭曲原本沿用 ED 曲「ぴ」的 anaru 六人（站姿看板圖）。新增 `kaze` 群組，改用官方網站公開的六張 OP 版角色立繪——每張都已單獨去背、六人正在跑步，正好對應歌名；並以使用者提供的單曲封面作為這首歌的背景主視覺（`assets/ref/kaze-cover.jpg`，©むちまろ／講談社・アニプレックス）。

`assets/ref/kaze/op-chara-1.png`～`op-chara-6.png` 為官方原圖，切圖索引沿用 anaru 群組順序（梅／寿子／こころ／たん／有栖／敏深）。第七位是使用者另外指定的單曲封面少女（深藍短髮、深藍西裝外套、粉紅圍巾、拿著 SANGATSU PHANTASIA 旗子）：封面只畫到腰際、雙腿被裁掉，因此以內建 imagegen 參照封面重畫成完整全身的跑步立繪，補上裙子下緣、白襪與深藍樂福鞋，原圖與去背結果保存為 `assets/ref/kaze/cover-girl-raw.png`、`cover-girl.png`，提示記在 [assets/ref/kaze/README.md](assets/ref/kaze/README.md)。

執行 `node tools/build-kaze.mjs` 會裁出 `cast/kaze-0.png`～`kaze-6.png`、更新 `cast.json` 並拼出群像 `assets/ref/kaze/group.png`（4×2，第二列三人置中）。七張都是跑動姿勢畫，標記 `intact: true` 讓舞者整張畫不拆手腳，避免手臂與腿被撕開。兩版播放器的主唱選單、人物 PV 與人物圖庫都同步為這七人，預設主唱仍是水之江梅。來源與索引對照見 [assets/ref/kaze/README.md](assets/ref/kaze/README.md)。

### 世界に一つだけの花：SMAP（原唱）／松永依織 カバー

已加入歌詞 PV（收錄索引 127，約 282.45 秒）與第二版播放器，使用使用者提供的 MP3 與 38 段日中雙語字幕。原曲是 SMAP 為富士電視劇《世界の中心で、愛をさけぶ》寫的主題歌，封面由 RIOT MUSIC 的松永依織演唱；歌詞保留使用者提供的原文（含「NO.1にならなくてもいい」「もともと特別なOnly one」），繁中翻譯逐句對照。

時間軸照出這首歌的兩個坑：整首帶歌詞提示詞跑一次 `whisper-cli`（large-v3-turbo，DTW token 時間戳）時，前奏 0–30 秒與間奏 114–133 秒都被幻聽成重複的歌詞，段落邊界上的字還被壓成同一個時間。因此改依實際歌唱區間切成九個 window、各以該段歌詞當提示詞重跑，再把整首 token 與 window token 依文字對齊，補回被壓成零長度的 token。最後逐句用 `python3 tools/retime-hana-lines.py` 開小視窗帶該句歌詞再跑一次，核對每句的起唱與收尾；`node tools/build-hana-subtitles.mjs` 由此重建 `subtitles/世界に一つだけの花.srt`、`assets/ref/blitzwing/timings-ja.json` 與逐字填色 `assets/ref/blitzwing/fill-ja.json`。原文、翻譯與中間資料見 [assets/ref/blitzwing/README.md](assets/ref/blitzwing/README.md)。

人物是 RIOT MUSIC 的六位官方角色卡（松永依織、蜜乃木ジル、道明寺ここあ、髑髏てにす、山ン本のぶり、玉藻なすこ），`python3 tools/cutout-blitzwing.py` 去背成透明立繪，`node tools/build-blitzwing-group.mjs` 拼成群像主視覺 `assets/ref/blitzwing/group.png`；主唱預設為松永依織，主題 `hana` 走花店的清晨青綠到淡粉，花瓣一路往下飄。

### PARTY☆NIGHT (D-POP version) 三人立繪：D.U.P.（でじこ・うさだ・ぷちこ）

〈PARTY☆NIGHT (D-POP version)〉是《令和のデ・ジ・キャラット》第 15 話「パーティナイト2023にょ」的插歌，由聲優單位 D.U.P. 演唱：デ・ジ・キャラット（でじこ，CV 真田アサミ）、ラ・ビ・アン・ローズ（うさだ，CV 氷上恭子）、プチ・キャラット（ぷちこ，CV 沢城みゆき）。歌詞的段落標記（うさだ／でじこ／ぷちこ）即這三位。

新增 `dgc` 群組，三張立繪取自官方入口網站[でじこのへや](https://www.broccoli.co.jp/dejiko/chara.php)的全身立繪（でじこ綠髮鈴鐺貓耳、うさだ粉髮紅蝴蝶結、ぷちこ虎斑貓耳帽）。原始 GIF 只有 170～232 像素寬，先轉 PNG 並 3 倍 Lanczos 放大，再用內建 `enhance_image` 做 2× 超解析，最後以 `tools/key-white-bg.py` 由邊界連通填色去掉白底，被深色線稿包住的白襯衫與白襪不會被挖掉。三張都是完整站姿，標記 `intact: true`。

執行 `/usr/bin/python3 tools/build-dgc.py` 會重建 `assets/ref/cast/dgc-0.png`～`dgc-2.png`、更新 `cast.json` 的 `dgc` 群組（頭像編號 736–738）、寫入 `portraits.webp` 的頭像格，並合成派對霓虹風格的 1920×1080 群像 `assets/ref/dgc-group.png`（うさだ 左、ぷちこ 右、でじこ 站前排中央）。三位是 Q 版頭身比，頭像格另外調大取景，否則虎斑貓耳帽與兔耳會把臉切掉。

D-POP 版封面是 2022 年重新設計的造型，官方沒有公開可切圖的全身素材；依封面重畫的完整提示已備妥於 `assets/ref/dgc-remade/prompts.json`，目前帳號的圖片生成餘額不足（需先有 100 credits 或方案額度），額度恢復後可直接補做封面造型版。來源、步驟與重建見 [assets/ref/dgc-remade/README.md](assets/ref/dgc-remade/README.md)。

### 世界でいちばん熱い夏：八月のシンデレラナイン（真夏のサイレン）

使用者提供的音檔是 2018 年手機遊戲《八月のシンデレラナイン》（Akatsuki × KADOKAWA）主題曲專輯《真夏のサイレン》第 5 曲，由四位主角翻唱 PRINCESS PRINCESS 的同名曲（作詞 富田京子／作曲 奥居香）：有原翼（CV 西田望見）、東雲龍（CV 近藤玲奈）、野崎夕姫（CV 南早紀）、河北智恵（CV 井上ほの花）。YouTube ID `ZQ6iiPxKq_o`，原始錄音長 238.15 秒。

這個版本的前奏直接進副歌，整首 29 句：前奏副歌 → 主歌 → 副歌 → 主歌 → 副歌 → 最後副歌，與原曲的段落順序不同；最後副歌是「Hold me tight darling／Fly with me, darling」兩句交錯，與原曲一致。

時間軸用 `whisper-cli`（large.v3.turbo，DTW token 時間戳）取得：`node tools/probe-natsu.mjs` 整首帶歌詞提示詞跑一次，另外把 176–236 秒切窗再跑兩次（帶、不帶提示詞各一次）交叉核對。整首那次因為前面副歌旋律相同，把最後副歌的「Hold me tight darling」誤聽成「Fly with me, darling」，切窗帶提示詞時才聽對，因此以切窗結果修正 ASR 文字（時間戳不變），同時修正「ら」「彼方」「ジュヴナイル」「ふたり」等被聽成近音的字。修好的 ASR 交給 `python3 tools/build-fill.py` 產生逐字填色時間 `assets/ref/hachinai/sekai-de-ichiban-atsui-natsu.json` 與日中雙語 `subtitles/sekai-de-ichiban-atsui-natsu.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。

四位人物用官方角色頁的全身制服立繪（[ハチナイ キャラクター](https://hachinai.com/character)），原圖存在 `assets/ref/hachinai/arihara-full.png` 等四張。`python3 tools/cutout-hachinai.py` 依 alpha 取最大連通塊、裁掉透明邊界，補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/hachinai-0.png`～`hachinai-3.png`，登錄 `cast.json` 的 `hachinai` 群（頭像編號 743–746），並把四人排成 2×2 的合圖 `assets/ref/hachinai/cover.png` 當歌詞 PV 的主視覺。主唱預設為有原翼（索引 0），四位名牌都用官方日文寫法、姓名之間不空格。

### 星のダイアローグ：少女☆歌劇 レヴュースタァライト（OP）

使用者提供的音檔是 2018 年 TV 動畫《少女☆歌劇 レヴュースタァライト》的 OP 主題曲〈星のダイアローグ〉，由劇中九人組成的「スタァライト九九組」演唱（作詞 中村彼方／作曲 本多友紀），2018 年 7 月 18 日隨 OP 單曲《星のダイアローグ》發售。原始錄音長 283.96 秒。

全曲 45 句，結構是主歌 → 副歌 → 主歌 → 副歌 → 尾聲副歌；副歌「いつか　いつか／空に届きますように」之後接一段長間奏，再進最後一遍副歌。歌詞以官方歌詞表為準，另做繁體中文對照。

時間軸用 `whisper-cli`（large.v3-turbo，DTW token 時間戳）取得：`node tools/probe-hoshi.mjs` 整首帶歌詞提示詞跑一次。whisper 把幾處近音字聽錯了，`python3 tools/patch-hoshi-asr.py` 只改文字不改時間戳，修正「誰→だれ」「人→塔」「熱く→あつく」「君→キミ」（四處）「スターライト→star light」「花出し→眼差し」「色→昨日」「辿り→たどり」。修好的 ASR 交給 `python3 tools/build-fill.py` 產生逐字填色時間 `assets/ref/revue/hoshi-no-dialogue.json` 與日中雙語 `subtitles/星のダイアローグ.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。45 句裡有 44 句逐字對得上，只剩〈なんでもない私だけど〉那一段的 whisper 輸出整段幻聽，交給平均分配。

人物使用《[少女☆歌劇 レヴュースタァライト -Re LIVE-](https://revuestarlight.bushimo.jp/character/)》官方角色頁的全體角色，共 33 人：聖翔音楽学園九人（愛城華恋・神楽ひかり・露崎まひる・西條クロディーヌ・天堂真矢・星見純那・大場なな・石動双葉・花柳香子）、凛明館女学校五人（巴珠緒・音無いちえ・夢大路文・秋風塁・田中ゆゆ子）、フロンティア芸術学校五人（大月あるる・叶美空・野々宮ララフィン・恵比寿つかさ・胡蝶静羽）、シークフェルト音楽学院十人（雪代晶・鳳ミチル・リュウ・メイファン・夢大路栞・鶴姫やちよ・高千穂ステラ・大賀美詩呂・小鳩良子・海辺みんく・森保クイナ）、青嵐総合芸術院三人（柳小春・南風涼・穂波氷雨），以及「オーディションに誘う少女」える。

`node tools/fetch-revue.mjs` 從官方角色頁抓下每人的「レヴュー衣装」全身立繪（原圖自帶 alpha），存成 `assets/ref/revue/<slug>-full.png`，並從角色頁讀出官方聲優。`python3 tools/cutout-revue.py` 依 alpha 取最大連通塊、裁掉透明邊界，補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/revue-0.png`～`revue-32.png`，登錄 `cast.json` 的 `revue` 群（頭像編號 845–877），並把三十三人排成四排的舞台合照 `assets/ref/revue/cover.png`（1920×1080）當歌詞 PV 的主視覺。主唱預設為愛城華恋（索引 0），三十三個名牌都用官方日文寫法、姓名之間不空格，名牌底色依各校校色（聖翔紅、凛明館藍、フロンティア綠、シークフェルト紫金、青嵐青、える金）。

### Fly Me to the Star：少女☆歌劇 レヴュースタァライト（ED）

2018 年 TV 動畫《少女☆歌劇 レヴュースタァライト》的 ED 主題曲〈Fly Me to the Star〉，由劇中九人組成的「スタァライト九九組」演唱（作詞 中村彼方／作曲 尋木ヒロ／編曲 尋木ヒロ・小高光太郎），2018 年 8 月 1 日隨 ED 單曲《Fly Me to the Star》（PCCG-01703）發售，官方 MV 在 <https://www.youtube.com/watch?v=Y9ianmItPbA>。使用者提供的音檔長 193.80 秒，不是官方單曲錄音：開頭有語音報幕（whisper 聽成「作詞・作曲・編曲　初音ミク」，約 0–6 秒），官方版沒有這段；第一句人聲 8.61 秒才進來，報幕不算歌詞，也不排歌詞卡。

歌詞表 19 行，以官方歌詞表為準（副歌官方寫成小寫的「oh, fly me to the star」，本曲字幕沿用官方寫法），另做繁體中文對照，原文與翻譯保存在 `assets/ref/revue/fly-me-to-the-star-lyrics-ja.txt` 與 `fly-me-to-the-star-lyrics-zh.txt`。

時間軸用 `whisper-cli`（large.v3-turbo，DTW token 時間戳）取得：`node tools/probe-fly.mjs` 整首帶歌詞提示詞跑一次，另外把 0–14、96–126、163–176 秒切窗、不帶歌詞提示詞再跑一次交叉核對。切窗結果確認 109–116 秒是器樂（那一段 whisper 只幻聽出報幕），所以第 10 句〈たまに　不安になる　だって〉是從 116.0 秒才開始。`python3 tools/patch-fly-asr.py` 修正 whisper 聽錯的地方：「いた→みた」「find→fly」（兩處副歌）「希望生きたい→気を惹きたい」「ふたり→二人」（官方歌詞表的讀法也是ふたり）「いない→以外」「散った→そっと」「こぼれ落ちて→零れ落ちて」，並把「たまに　不安になる　だって」被 DTW 壓在同一時間點的四個字依整句長度攤開。修好的 ASR 交給 `python3 tools/build-fill.py` 產生逐字填色時間 `assets/ref/revue/fly-me-to-the-star.json` 與日中雙語 `subtitles/Fly Me to the Star.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。19 句全部逐字對得上，沒有需要平均分配的句子。

人物沿用同一組 `revue` 群（官方角色頁 33 人全身立繪），主視覺與主題沿用 `assets/ref/revue/cover.png` 與 `revue` 配色，主唱預設為愛城華恋（索引 0），三十三個名牌都用官方日文寫法、姓名之間不空格。

### Chance! & Revenge!：幼なじみが絶対に負けないラブコメ（OP）

2021 年 4 月 TV 動畫《幼なじみが絶対に負けないラブコメ》（二丸修一／KADOKAWA）的 OP 主題曲，安月名莉子演唱，2021 年 4 月 28 日發售（KMCZ-14783），官方 MV 在 <https://www.youtube.com/watch?v=pjBeYzARnX8>。原始錄音長 224.43 秒。

歌詞表 78 行：英文副歌「Yes! I know yes!」與日文主歌交錯，主歌裡夾著一段把漢字唱成同音片假名的 rap（官方歌詞表的括號是演出指示，但括號裡的字其實也會唱，例如「イメージ通りアクティング　ラビリンス」）。副歌與主歌的中英夾雜讓對齊有兩個關卡：

- 英文不分大小寫對齊（「Yes」對「yes」、「NoNoNo」對「no no no」），日文照 `tools/build-fill.py` 的規則正規化（片假名轉平假名）。
- whisper 聽不出漢字，只會把「能ある鷹は爪を隠すの」聽成「ノーアルタカバツメゴコックスノーク」這種同音片假名。所以漢字對不上是常態，這種字算「有對位但不是同一個字」：句框用它的時間，填色則在旁邊對得上的字之間平均分配。

時間軸用 `whisper-cli`（large.v3.turbo，DTW token 時間戳）取得：`node tools/probe-chance.mjs` 整首帶歌詞提示詞跑一次（日文、英文各一次）。另外把 30–52、140–147、158–170、195–203 秒切窗，用不帶歌詞提示詞的方式再跑一次交叉核對，確認官方歌詞表的句子與實際唱的一樣（例：198 秒附近的「もういいかい？」確實不是「もう一回」）。ASR 交給 `node tools/build-chance-revenge-fill.mjs` 產生逐字填色時間 `assets/ref/osamake/chance-revenge.json` 與中日雙語 `subtitles/chance-revenge.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。「光る希望(ゆめ)」的括號會被播放器當成注音，顯示成「希望」帶小字「ゆめ」。

五位人物全部使用官方角色頁（[幼なじみが絶対に負けないラブコメ キャラクター](https://osamake.com/character.html)）的全身立繪，原圖存在 `assets/ref/osamake/*-full.png`。`/usr/bin/python3 tools/cutout-osamake.py` 依 alpha 取最大連通塊、裁掉透明邊界，補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/osamake-0.png`～`osamake-4.png`，登錄 `cast.json` 的 `osamake` 群（頭像編號 747–751），並把五人排成一列的 1600×720 合圖 `assets/ref/osamake/cover.png` 當歌詞 PV 的主視覺。主唱預設為丸末晴（索引 0），五位名牌都用官方日文寫法、姓名之間不空格。

### スプリングルズ・サワークリーム：幼なじみが絶対に負けないラブコメ（挿入歌）

2021 年 4 月 TV 動畫《幼なじみが絶対に負けないラブコメ》（二丸修一／KADOKAWA）第 6 話的插入歌，伊東歌詞太郎演唱並作詞作曲，2021 年 5 月 21 日以配信限定單曲發售，官方 MV 在 <https://www.youtube.com/watch?v=NQEEnOFZxJE>。音檔就是官方 MV 音源，長 209.59 秒。

歌詞表 36 行，和官方歌詞表一致。MV 前奏 0–17.86 秒是一段襯詞（ASR 聽成「刷卡刷卡 読み出せ？」反覆），不在歌詞表裡，所以第一句「バイバイ！ これはまさにトンネル抜ける瞬間だ！」之前沒有歌詞卡。

時間軸用 `whisper-cli`（large.v3-turbo，DTW token 時間戳）取得：`node tools/probe-springrings.mjs` 整首帶歌詞提示詞跑一次。whisper 對唱歌的辨識零散，`/usr/bin/python3 tools/patch-springrings-asr.py` 以 token 索引為基準修正 14 處聽錯的字：「遠い国」→「飛び込み」、「想」→「持」、「秘密」→「機密」、「つ」→「付」、「抜け」→「投げ」、「生涯 太宰」→「障害 罪」、「APC」→「ABC」、「ヘタウマ」→「下手馬」，另外補回「を」等漏掉的字。最後一段「ダサくなんかなんないで生きろ 3.2.1 飛び出せ！」在實際演出裡 3.2.1 會重複唱三次（131.30–154.30 秒），修正後收合成一個 3.2.1，讓「飛び出せ」接得上，歌詞卡一直留到 155.30 秒。填色時間交給 `python3 tools/build-fill.py` 產生 `assets/ref/osamake/springrings.json` 與中日雙語 `subtitles/スプリングルズ・サワークリーム.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。

人物沿用同一組 `osamake` 群（丸末晴、志田黒羽、可知白草、桃坂真理愛、甲斐哲彦），主唱預設為丸末晴（索引 0），名牌用官方日文寫法、姓名之間不空格。

同步可用 `/usr/bin/python3 tools/check-cue-sync.py "subtitles/スプリングルズ・サワークリーム.srt" .zwork/springrings/asr-fixed.json` 複核：逐句檢查時間窗內的 token 能不能依序組成歌詞的字，本曲 36 句全部在 70% 以上（多數 100%）。

### selfish：乙女ゲー世界はモブに厳しい世界です（ED）

2022 年 4 月 TV 動畫《乙女ゲー世界はモブに厳しい世界です》（三嶋与夢／マイクロマガジン社）的 ED 主題曲，安月名莉子演唱，作詞タナカ零、作曲白戸佑輔，2022 年 5 月 11 日發售。音檔是使用者提供的 MP3，長 232.996 秒。

歌詞表 32 行，照實際唱法分句：官方歌詞表把「all day long ひと目ばっかり気にしたあいつはまた猫かぶり」與「ここで折れたらまた自分が変わっちゃう 違う誰かになってく 痛くなる」寫成整行，PV 依人聲把它們拆成兩張歌詞卡。

時間軸用 faster-whisper large-v3-turbo（CPU int8）整首跑一次（`node tools/probe-selfish.mjs` 之外的流程寫在 `.zwork/selfish/asr-fw.py`）。整首 ASR 漏掉開頭第一句「最低な世界でたったひとつだけ」，另外用 5–35 秒與 24–33 秒兩個切窗帶歌詞提示詞重跑，兩次都落在 22.44–28.26 秒，就用切窗的逐字時間補回；「見つけた合言葉」的開頭也以切窗的 28.45 秒為準（「合言葉」三字兩個版本一致）。`python3 tools/patch-selfish-asr.py` 修掉 34 處聽錯的字：英文 selfish／all day long／I know／ride on／byroad 被聽成片假名，「口先だけ弱々ナルシストの根性なし」「なんでどうしてダメな子ばかりのマチガイサガシ」這類誤聽也換回官方歌詞，尾聲「ご視聴ありがとうございました」是幻聽，直接刪掉。填色時間交給 `python3 tools/build-fill.py` 產生 `assets/ref/mobseka/selfish.json` 與中日雙語 `subtitles/selfish.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。前奏 0–22.4 秒是器樂，所以第一句之前沒有歌詞卡。

九位人物全部使用官方角色頁（[乙女ゲー世界はモブに厳しい世界です キャラクター](https://mobseka.com/1st/character.html)）的全身立繪，原圖本來就帶 alpha，存在 `assets/ref/mobseka/*-full.png`。`python3 tools/cutout-mobseka.py` 依 alpha 取最大連通塊、裁掉透明邊界，補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/mobseka-0.png`～`mobseka-8.png`，登錄 `cast.json` 的 `mobseka` 群（頭像編號 752–760），並把九人排成 3×3 的合圖 `assets/ref/mobseka/cover.png`（1080×1080）當歌詞 PV 的主視覺。主唱預設為リオン（索引 0），九位名牌都用官方日文寫法、姓名之間不空格。

### 喜劇：SPY×FAMILY（ED）

2022 年 4 月 TV 動畫《SPY×FAMILY》（遠藤達哉／集英社）第一季的 ED 主題曲，星野源詞曲演唱，2022 年 4 月 8 日發售。音檔是使用者提供的 MP3，長 230.667 秒，結尾保留官方音源的「ご視聴ありがとうございました」。

歌詞表 62 行，照實際唱法分句：主歌兩段 → 副歌 → 主歌 → 副歌 → 橋段 → 最後副歌。三次副歌的開頭（「手を繋ぎ帰ろうか」「顔上げて帰ろうか」「さあうちに帰ろうか」）與副歌尾（「ふざけた生活はつづくさ」／「ふざけた生活はつづく」）都按歌手的實際唱法各自成行，繁體中文逐行對照。

時間軸用 `whisper-cli`（large.v3.turbo，DTW token 時間戳）整首帶歌詞提示詞跑一次（`node tools/probe-kigeki.mjs`）。整首那次有三處不可靠：「伝えられないままで」整句被壓在 144.02 秒、寬度為 0，導致後面的副歌尾巴與橋段整段往前移約 4 秒；最後一段副歌的重複句「君となら喜劇よ」被誤聽成「奇跡を」，「踊る軋むベッドで」「笑い転げたままで」整串對不回歌詞；結尾 198 秒之後整段慢 0.5–1.4 秒。改用 137–158、148–170、155–176、166–186、184–201、196–231 秒切窗重跑（帶、不帶歌詞提示詞各一次）交叉確認，逐字時間取自切窗、文字依歌詞修正，寫在 `python3 tools/patch-kigeki-asr.py` 的 SPANS 表。填色時間交給 `python3 tools/build-fill.py` 產生 `assets/ref/forger/kigeki.json` 與日中雙語 `subtitles/kigeki.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。

四位人物用 TV 官方網站角色頁（[SPY×FAMILY CHARACTER](https://spy-family.net/tvseries/)）的全身立繪，原圖本來就帶 alpha，存在 `assets/ref/forger/loid-full.png` 等四張。`python3 tools/cutout-forger.py` 依 alpha 取最大連通塊、裁掉透明邊界，補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/forger-0.png`～`forger-3.png`，登錄 `cast.json` 的 `forger` 群（頭像編號 761–764），並把四人排成 2×2 的合圖 `assets/ref/forger/cover.png`（720×720）當歌詞 PV 的主視覺。主唱預設為ロイド・フォージャー（索引 0），四位名牌都用官方日文寫法、姓名之間不空格。

### パラダイスSOS：幼なじみが絶対に負けないラブコメ（第9話挿入歌）

2021 年 4 月 TV 動畫《幼なじみが絶対に負けないラブコメ》（二丸修一／KADOKAWA，動画工房）的第 9 話插曲，也是第 9 話的 ED；三位少女合唱：志田黒羽（水瀬いのり）・可知白草（佐倉綾音）・桃坂真理愛（大西沙織），作詞・作曲 山本恭平（Arte Refact），編曲 河合泰志（Arte Refact）。音檔是使用者提供的 MP3，長 193.27 秒。

歌詞表 35 行，照這支音檔的實際結構分句：主歌 → 副歌 → 主歌（整段重唱）→ 副歌 → 副歌，收在「真夏の……」。官方發行的完整版（BD&DVD 第 3 卷特典 CD）另有第二段主歌（「海で ふと目が合ったキミは…」）與橋段（「Stop! Stop! SOS! トキメキSummer!」），與這支音檔不同；判斷方式是 whisper-cli 帶／不帶歌詞提示詞各跑一次，再由音訊理解模型單獨複誦與逐句複誦，三方都聽到第二段主歌與第一段完全相同，所以字幕以手上的音檔為準。歌詞文字以動畫官方 PV 觀看映像的對齊歌詞（TypingTube）為底，補上完整版才有的段落則參考卡拉 OK 轉錄；副歌那句「どうしたい！？」以卡拉 OK 轉錄與 whisper 的逐音節判讀為準（TypingTube 記成「どうした！？」）。

時間軸用 `whisper-cli`（large.v3-turbo，DTW token 時間戳）逐句開窗取得：每句的時間窗寫在 `assets/ref/osamake/paradise-sos/windows.json`，`python3 tools/probe-paradise-sos-lines.py` 帶該句歌詞提示詞重跑，`node tools/build-paradise-sos-fill.mjs` 把歌詞逐字對到 token 時間，產生 `assets/ref/osamake/paradise-sos.json` 與日中雙語 `subtitles/パラダイスSOS.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。副歌的「S・O・S！」齊唱 whisper 聽不出字，三句的 S・O・S 由前後配對的字均分填色時間。

三位主唱沿用《幼なじみ…》官方角色頁（[キャラクター](https://osamake.com/character.html)）的全身立繪（已在 `assets/ref/osamake/*-full.png`，切圖在 `assets/ref/cast/osamake-1.png`～`osamake-3.png` 與 `cast.json` 的 `osamake` 群），`/usr/bin/python3 tools/build-osamake-sos-cover.py` 把三人排成一列的 960×720 合圖 `assets/ref/osamake/paradise-sos-cover.png` 當歌詞 PV 的主視覺；三位名牌都用官方日文寫法、姓名之間不空格。

### ドラマチック：女神のカフェテラス（ED）

2023 年 4 月 TV 動畫《女神のカフェテラス》（瀬尾公治／講談社）的 ED 主題曲，佐藤ミキ演唱（作詞：上坂梨紗／作曲・編曲：塩野海，SACRA MUSIC），2023 年 4 月 15 日配信、5 月 31 日發售。使用者提供的音檔是官方 MV 音源，長 271.744 秒。

歌詞表 44 行，照實際唱法分句：主歌 → 副歌 → 主歌 → 副歌 → 主歌 → 副歌。第 32 句「ごめん　まだまだ笑えない」到第 33 句「回るフィルムの音は途絶えて」之間（171.55–188.93 秒）是器樂間奏，切窗重跑也聽不到人聲，所以那一段沒有歌詞卡。

時間軸用 `whisper-cli`（large.v3.turbo，DTW token 時間戳）取得：`node tools/probe-goddess.mjs` 整首帶歌詞提示詞跑一次，另外把 20–30、36–46、45.9–52、165–195 秒切窗再跑一次交叉核對。整首那次 DTW 把副歌開頭「きっとあなたのこと」五個 token 疊在 46.98 秒、把「真っ赤なリップ」五個 token 疊在 132.60 秒，一句話的前幾個字會同時亮起來，所以 `/usr/bin/python3 tools/patch-goddess-asr.py` 依人聲實際回來的位置（46.15 秒、132.35 秒）把這九個 token 重新攤開，並把聽錯的字換回官方歌詞：「じゃあね」聽成「チャーレ」、「すがるように」聽成「スケるように」、「ケンカ」聽成「喧嘩」、「ジョンロブ」聽成「ジョンボル」、「テネシーワルツ」聽成「悲しいワールズ」、「淡い」聽成「甘い」、「ムキになる」聽成「ムッキーになる」、「プライド」聽成「ブレイド」、「ふたり」「ひとり」聽成「二人」「一人」、「気なく」聽成「げなく」、「ワガママ」聽成「わがまま」、「かわる」聽成「変わる」、「つれて」聽成「連れて」，共 65 處；音檔長度之後幻聽出來的「ご視聴ありがとうございました」直接刪除。填色時間交給 `python3 tools/build-fill.py` 產生 `assets/ref/goddess-cafe/dramatic.json` 與中日雙語 `subtitles/dramatic.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。

十二位人物用官方角色頁（[CHARACTER](https://goddess-cafe.com/character)）的全身立繪，原圖存在 `assets/ref/goddess-cafe/01-full.png`～`12-full.png`（與官方網站的 `NN/main.webp` 逐檔相同），編號沿用官方順序：01–07 是喫茶店「Familia」的粕壁隼、小野白菊、月島流星、鶴河秋水、鳳凰寺紅葉、幕澤桜花、粕壁幸子，08–12 是咖啡餐廳「Family」的高崎舞乙、千代田莉々歌、宗谷萌美、吉野碧流、ヴァレンティーナ吾妻。`/usr/bin/python3 tools/cutout-goddess.py` 依 alpha 取最大連通塊、裁掉透明邊界，補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/goddess-0.png`～`goddess-11.png`，登錄 `cast.json` 的 `goddess` 群（頭像編號 781–792），並把十二人排成 1920×1080 的合圖 `assets/ref/goddess-cafe/cover.png` 當歌詞 PV 的主視覺。主唱預設為粕壁隼（索引 0），十二位名牌都用官方日文寫法、姓名之間不空格。

### なっちゃった！：女神のカフェテラス 第2期（ED）

2024 年 7 月 TV 動畫《女神のカフェテラス》第 2 期（瀬尾公治／講談社）的 ED 主題曲，VTuber 單位アーリオ・オーリオ・エ・ペペロンチーノ演唱（作詞・作曲・編曲：キノシタ）。演唱者不是動畫角色，而是虛擬 YouTuber「ぺぺち」，官方 MV 與動畫 ED 影像都由她與五位女神的 Q 版造型演出。使用者提供的音檔是官方 MV 的完整版音源，長 213.312 秒。

歌詞表 74 行，照官方歌詞表逐句切開：主歌 → 副歌 → 主歌 → 副歌 → 主歌 → 副歌 → 尾聲。括號裡的 `(ふれっふれっ！ちゃちゃちゃ！おせおせ！ちゃちゃちゃ！)`、`(ふれっふれっ！いけいけ！Whoo！)` 與 `(ちゃちゃちゃ！)` 是合聲，播放器會以小字淺藍色顯示。

時間軸用 `whisper-cli`（large.v3.turbo，DTW token 時間戳）取得：`node tools/probe-natchatta.mjs` 整首帶歌詞提示詞跑一次，再用 `node tools/probe-natchatta-windows.mjs` 把喊聲、英文 hook 與合聲的位置切窗重跑交叉核對。這首歌 whisper 的問題集中在五處，`/usr/bin/python3 tools/patch-natchatta-asr.py` 逐一修正：

- 前奏第 1 段 15.7–23.8 秒其實是器樂，whisper 卻照著歌詞提示詞把「きっとね あの日のことだよ」填在 15.72–26.58。不帶提示詞的切窗只聽到「音」「楽」（沒有唱歌），而且第 2 段同一句在 95.3 秒、兩段之差剛好是 70.8 秒，證明第 1 段這句真正的位置是 23.8 秒起，因此整段換成實測的 23.82–28.19。
- 「ズッキューン！」是喊聲，被聽成「夕方」「優化」「思」，兩段分別補回 34.30–34.90 秒與 105.15–105.45 秒。
- 「急加速しちゃった」的「急加速」三個字整段漏掉，補回 34.88–35.19 秒。
- `pa pa pa I love you...` ×3 是英文，日文模式下被聽成「き」「っと」「ね」，改用帶歌詞提示詞的切窗結果（86.2–94.9 秒）。
- 五處合聲 whisper 整段漏掉，補回上一句結束到下一句開始之間的空檔。

填色時間交給 `python3 tools/build-fill.py` 產生 `assets/ref/goddess-cafe/natchatta.json` 與日中雙語 `subtitles/natchatta.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。原文與繁中翻譯保存在 `assets/ref/goddess-cafe/natchatta-lyrics-ja.txt` 與 `natchatta-lyrics-zh.txt`。

十二位人物沿用同一組 `goddess` 群（粕壁隼、小野白菊、月島流星、鶴河秋水、鳳凰寺紅葉、幕澤桜花、粕壁幸子、高崎舞乙、千代田莉々歌、宗谷萌美、吉野碧流、ヴァレンティーナ吾妻），主視覺與主題沿用 `assets/ref/goddess-cafe/cover.png` 與 `goddess` 配色，主唱預設為粕壁隼（索引 0），十二位名牌都用官方日文寫法、姓名之間不空格。

### 舞台少女心得：少女☆歌劇 レヴュースタァライト（第11話幕間）

〈舞台少女心得〉是《少女☆歌劇 レヴュースタァライト》的劇中歌（作詞 中村彼方／作曲 本多友紀／編曲 酒井拓也），收在 2017 年 9 月 20 日發售的專輯《Prologue -Star Divine-》。本 PV 收錄的是改編版〈舞台少女心得 幕間〉，在動畫第 11 話作為插曲使用，所以起唱被拉慢、編曲也換成器樂為主。使用者提供的音檔長 283.65 秒。

歌詞表 45 行，以官方歌詞表為準（副歌的「私たちは舞台少女／未完成の舞台少女」是全曲的骨架），另做繁體中文對照，原文與翻譯保存在 `assets/ref/revue/shoujo-kokoroe-lyrics-ja.txt` 與 `shoujo-kokoroe-lyrics-zh.txt`。

時間軸用 `whisper-cli`（large.v3-turbo，DTW token 時間戳）取得：`node tools/probe-shoujo.mjs` 整首帶歌詞提示詞跑一次，`node tools/probe-shoujo-windows.mjs` 再把可疑段落切窗重跑。整首那次有三處被器樂拉開：0–21 秒的前奏把第一句攤到 0.56 秒、91–104 秒的間奏、185–211 秒的吉他獨奏，`python3 tools/patch-shoujo-asr.py` 以切窗結果換掉這三段並修正聽錯的字（時間不變）。修好的 ASR 交給 `python3 tools/build-fill.py` 產生逐字填色時間 `assets/ref/revue/shoujo-kokoroe.json` 與日中雙語 `subtitles/舞台少女心得.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。45 句逐句核對後每一句都對得上。

人物沿用《[少女☆歌劇 レヴュースタァライト -Re LIVE-](https://revuestarlight.bushimo.jp/character/)》的三十三人 `revue` 群，主視覺是 `assets/ref/revue/cover.png`，配色沿用 `revue`；主唱預設為愛城華恋（索引 0），名牌都用官方日文寫法、姓名之間不空格。

### Enter：Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。（OP）

2025 年 TV 動畫《Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。》（原作 右薙光介／講談社「Kラノベブックス」，通称〈エパリダ〉，2025 年 1 月 11 日起全 24 話）的 OP 主題曲，由「零」演唱（零＝川村壱馬 THE RAMPAGE 的別名義，作詞 L.E.I.／作曲 Yung as kody・SKY BEATZ／編曲 Yung as kody，2025 年 1 月 29 日隨 1st Single《Enter / Delete》發售）。使用者提供的是官方〈Enter〉Animation Music Video 的音源，長 180.00 秒。

歌詞表 52 行，日英混唱，以官方歌詞表為準：副歌〈I'd rather walk with you in dark, than alone in light〉唱四遍，中間夾兩段饒舌主歌與兩段橋段，尾聲是〈朽ちることなく輝け／偽りないありのままで／見失わない I'll go my way／導き出してきた答え〉。另做繁體中文對照，原文與翻譯保存在 `assets/ref/aparank/enter-lyrics-ja.txt` 與 `enter-lyrics-zh.txt`。

這首是饒舌，整首跑一次時 whisper 有三個問題：副歌的 "with you" 整段漏掉、尾聲前的 139–151 秒陷入「It's not the limit」的迴圈幻聽、末尾還多出「ご視聴ありがとうございました」。因此改成分窗：`node tools/probe-enter-windows.mjs` 以每 20–30 秒一個視窗、各帶該段歌詞當提示詞重跑（語言用 auto），`node tools/build-enter-fill.mjs` 對每一句挑命中最高的窗再串成整首時間軸。52 句全部逐字對得上，幻聽區間則由 `python3 tools/patch-enter-asr.py` 用切窗結果取代。填色時間寫在 `assets/ref/aparank/enter.json`，日中雙語字幕在 `subtitles/Enter.srt`。

### Treasure Chest／MIRROR／Tapestry：Aランクパーティを離脱した俺は、元教え子たちと迷宮深部を目指す。（三部 ED）

同一部動畫的三首 ED 主題歌都由飾演女主角「ニーベルン」的田中有紀演唱，收在 2025 年 5 月 21 日發售的 1st Single《Treasure Chest》：〈Treasure Chest〉是第 1 部（第 1–9 話）ED（作詞 Mio Aoyama／作曲 ナカムラジュンキ／編曲 清水武仁，音源 239.50 秒），〈MIRROR〉是第 2 部（第 10–17 話）ED（作詞・作曲 Giz'Mo／編曲 ArmySlick，音源 225.57 秒），〈Tapestry〉是第 3 部（第 18–24 話）ED（作詞・作曲・編曲 園田健太郎，音源 237.99 秒）。三首都是慢板的抒情曲，與 OP 的饒舌風格相反。

歌詞以官方歌詞表為準並另做繁體中文對照，原文與翻譯分別保存在 `assets/ref/aparank/treasure-chest-lyrics-ja.txt`、`mirror-lyrics-ja.txt`、`tapestry-lyrics-ja.txt` 與對應的 `-lyrics-zh.txt`。

時間軸用 `whisper-cli`（large.v3-turbo，DTW token 時間戳）取得，整首各跑一次後，再用 `PROBE_AUDIO=.zwork/<歌>/source.mp3 node tools/probe-window.mjs <from> <to> "<該段歌詞>"` 切窗重跑可疑段落，最後由對應的 patch 腳本把幻聽或誤聽的段落換掉：

- `python3 tools/patch-treasure-asr.py`：整首把兩遍副歌的「MOVE ON！」聽成「手を」「目を」，橋段開頭「水溜まりに 映り込んだ」聽成「まったまりに 移り込んだ」，最後一遍副歌的「宝物は 今 そばで笑うキミだ」聽成「宝物は 今 止まって笑う君だ」，「ピュアな本音(ひかり)」的「本音」聽成「光」；切窗後改回原字，「MOVE ON！」改用帶提示詞的切窗結果。
- `python3 tools/patch-mirror-asr.py`：第 30 句「伸ばした手でそう手繰り寄せて」聽成「前に逃した手でそっと…」、第 31 句「無様な姿も」聽成「浮かばな姿も」、第 34 句「ないものねだりも」聽成「何もないので何もない」。
- `python3 tools/patch-tapestry-asr.py`：0–18 秒的前奏被幻聽成「作詞・作曲・編曲　初音ミク」，把頭兩句整段蓋掉；切窗後真正起唱在 18.37 秒。另外官方歌詞是「その手の平」，工作檔第 38 句誤植成「手的平」，一併修回。

修好的 ASR 交給 `python3 tools/build-fill.py` 產生逐字填色時間 `assets/ref/aparank/treasure-chest.json`、`mirror.json`、`tapestry.json` 與日中雙語 `subtitles/Treasure Chest.srt`、`MIRROR.srt`、`Tapestry.srt`；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。

### Aランクパーティ的人物素材

四位主角與其他迷宮相關人物沿用 `aparank` 群共二十人（ユーク、マリナ、シルク、レイン、ネネ、ジェミー、ニーベルン、サイモン、バリー、カミラ、ベンウッド、ママル、サーガ、ロゥゲ、マニエラ、マストマ、ビンセント五世、キャメラット君、セルフィーちゃん、レディ・ペルセポネ），主視覺是二十人排成三排的迷宮合照 `assets/ref/aparank/cover.png`，主題配色為新增的 `aparank`（迷宮的石板藍轉到四葉草的綠）。OP《Enter》的主唱預設為ユーク（索引 0），三首 ED 因為是ニーベルン（田中有紀）演唱，主唱預設為ニーベルン（索引 6）；二十位名牌都用官方日文寫法、姓名之間不空格，名牌底色依每人的群色。

### 微かな密かな確かなミライ：龍ヶ嬢七々々の埋蔵金（ED）

已加入〈微かな密かな確かなミライ〉（スフィア／TVアニメ「龍ヶ嬢七々々の埋蔵金」エンディング・テーマ），PV 收錄索引 273、播放器曲號 275。音訊是使用者提供的 MP3（286.29 秒），歌詞沿用使用者貼的 33 行日文原文，另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/nanana/mokuka-michika-tashikana-mirai.json`，雙語字幕在 `subtitles/mokuka-michika-tashikana-mirai.srt`。

- 對時用兩個引擎各跑 30 秒視窗：`whisper.cpp` large-v3-turbo（`tools/probe-ryugajo.mjs`）與 `faster-whisper` large-v3-turbo。整首一次跑完時兩個引擎都會整段幻聽（「作詞・作曲・編曲」「ご視聴ありがとうございました」），只有 30 秒視窗才逐句轉得準；每個字再取所有視窗的中位數（`tools/consensus-ryugajo-asr.py`）。開頭 12.24 秒是靜音，人聲從那裡才進來；第 27 句〈果てしなくて 永遠じゃなくて 手に入れたい〉在 196–218 秒之間是器樂，這句自 218 秒起唱。
- 人物沿用官方角色頁的十五人（`nanana` 群），主視覺是 `assets/ref/nanana/group.png`，名牌用官方日文寫法、姓名之間不空格。主唱預設為龍ヶ嬢七々々，其餘為八真重護、壱級天災、星埜ダルク、唯我一心、不義雪姫。主題配色為新增的 `mirai`（最深的夜色轉成暮色的玫瑰金）。
- 重跑流程：`node tools/probe-ryugajo.mjs` → `node tools/probe-ryugajo-prompt.mjs` → `node tools/merge-ryugajo-asr.mjs both-multi.json` → `python3 tools/consensus-ryugajo-asr.py both-multi.json` → `python3 tools/build-fill.py`。來源與對照見 [assets/ref/nanana/README.md](assets/ref/nanana/README.md)。

### バタフライエフェクト：龍ヶ嬢七々々の埋蔵金（OP）

已加入〈バタフライエフェクト〉（私立恵比寿中学／TVアニメ「龍ヶ嬢七々々の埋蔵金」オープニング・テーマ，2014 年 6 月 4 日發行，作詞・作曲・編曲 U-re:x），PV 收錄索引 273、播放器曲號 274。音訊是使用者提供的 MV 音檔（277.99 秒），歌詞沿用使用者貼的 55 行官方日文原文，另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/nanana/butterfly-effect.json`，雙語字幕在 `subtitles/butterfly-effect.srt`。

- 對時改用切窗：整首一次跑 whisper-cli（large.v3-turbo，DTW token 時間）會整段幻聽，帶歌詞提示詞也一樣，只有切窗才轉得準。`node tools/probe-butterfly-windows.mjs` 每 38 秒切一窗、每窗 40 秒，只收每窗中央 38 秒的 token；幻聽最嚴重的三段另外複核（開頭 25–41 秒、最後一段副歌 176–212 秒帶提示詞、結尾 220–248 秒），再由 `python3 tools/patch-butterfly-asr.py` 合成可信的整首時間軸。`node tools/build-butterfly-subtitles.mjs` 產生逐字填色時間與雙語字幕；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 這支 MV 的開頭與結尾唱的是英文：開頭第一句是「This morning 目覚めた瞬間」（人聲 27.4 秒才進來），結尾三句是「信じてよ / Beautiful dreamer / 「私」はここだよ / 信じたい / Beautiful dreamer」。官方歌詞表把這兩處寫成片假名（ディス モー二ング、ビューティフルドリーマー），字幕照歌詞表走。152–176 秒與 204–225 秒是器樂，不掛歌詞。
- 人物使用官方角色頁（[龍ヶ嬢七々々の埋蔵金 CHARACTER](https://www.nanana.tv/character/)）的十五人，由 `python3 tools/cutout-nanana.py` 切出 `assets/ref/cast/nanana-0.png`～`nanana-14.png`（已擺好姿勢，標 `intact`），合圖是 `assets/ref/nanana/group.png`，主唱預設為龍ヶ嬢七々々。主題配色為新增的 `butterfly`（深藍夜色轉成紅蝶的翼色，翅膀一樣的碎片一路往上飄）。來源、角色索引與重建方式見 [assets/ref/nanana/README.md](assets/ref/nanana/README.md)。

### 夢を手に、戻れる場所もない日々を：ゾンビランドサガ リベンジ（ED）

已加入〈夢を手に、戻れる場所もない日々を〉（フランシュシュ／TVアニメ「ゾンビランドサガ リベンジ」エンディング・テーマ），PV 收錄索引 275、播放器曲號 276。音訊是使用者提供的 MP3（257.03 秒），歌詞沿用使用者貼的 26 行日文原文（保留「希望(あした)」的注音），另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/zls/yume-o-te-ni.json`，雙語字幕在 `subtitles/yume-o-te-ni.srt`。

- 對時：整首一次跑 whisper-cli 會整段幻聽，切成每 15 秒一窗、每窗 30 秒才逐句轉得準（`tools/probe-zls.mjs`），合併後用 `tools/build-fill.py` 整首歌做一次 Levenshtein 對齊。相鄰視窗有 15 秒重疊，同一句偶爾會被聽成兩次（時間差 1～3 秒），受影響的 12 句逐字時間在 `tools/build-zls-fill.mjs` 的 `PATCH` 裡依原始 token 寫死。
- 人物：偶像團體「フランシュシュ」七人（源さくら、巽幸太郎、二階堂サキ、水野愛、紺野純子、ゆうぎり、星川リリィ），立繪取自官方角色頁的アイドルVer.（`tools/fetch-zls.mjs` → `tools/cutout-zls.py`），合圖 `assets/ref/zls/group7.png` 當主視覺。名牌用官方日文寫法、姓名之間不空格，主唱預設為源さくら。主題配色沿用 `twilight`（夜色轉成暮色的玫瑰金）。
- 重跑流程：`node tools/probe-zls.mjs` → `node tools/merge-zls-asr.mjs` → `node tools/build-zls-fill.mjs`。來源、對時細節與人工修訂表見 [assets/ref/zls/README.md](assets/ref/zls/README.md)。

### アツクナレ：ゾンビランドサガ（挿入歌）

已加入〈アツクナレ〉（フランシュシュ／TVアニメ「ゾンビランドサガ」挿入歌，作詞 ma-saya／作曲・編曲 加藤裕介，收錄於 2019 年 11 月 27 日《ゾンビランドサガ フランシュシュ The Best》），PV 收錄索引 276、播放器曲號 277。音訊是使用者提供的 MP3（278.13 秒），歌詞是官方歌詞表的 40 行日文原文（保留「邪魔なプライドで(もつれて)心掻き乱れ(助けて)」「栄光(ひかり)」的注音），另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/zls/atsuku-nare.json`，雙語字幕在 `subtitles/atsuku-nare.srt`。

- 音檔與歌詞：使用者貼上的是同一專輯另一首〈ヨミガエレ〉的歌詞，MP3 檔名標示〈アツクナレ〉。整首逐句用 whisper-cli 核對後，錄音裡唱的确实是〈アツクナレ〉（「甘えないで アツクナレ！LIVE！」…），所以字幕照音檔對應的官方歌詞走；〈ヨミガエレ〉要等那首的錄音再收。
- 對時：whisper-cli（large.v3-turbo，DTW token 時間）每 15 秒開一個 30 秒視窗跑整首（`tools/probe-atsuku.mjs`），再由 `tools/merge-atsuku-asr.mjs` 依時間去重合併。開頭 0–30 秒是前奏，whisper 在那裡幻聽出「作詞・作曲・編曲 初音ミク」並蓋掉第一句，另外用 22–34 秒的窄視窗重跑（`cli-head.json`）把第一句接回來；第一句的人聲在 25.0 秒。
- 英文詞（Dance／LIVE／BURN／Bang／Fun／wow／We can do it）被 whisper 聽成片假名或大小寫不同的英文，對不到字整句會被平均分配，`tools/build-atsuku-fill.mjs` 的 `EN` 表指定這些詞的演唱區間、字母在區間內均分；「邪魔なプライドで(もつれて)心掻き乱れ(助けて)」整段誤聽，逐字時間在 `FULL` 表寫死。
- 歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始；前奏與 264 秒之後的 outro 沒有歌詞，畫面停在角色表演。
- 人物：偶像團體「フランシュシュ」六人（源さくら、水野愛、二階堂サキ、紺野純子、ゆうぎり、星川リリィ，這首的演唱者），立繪取自官方角色頁的アイドルVer.，合圖 `assets/ref/zls/group7.png` 當主視覺。名牌用官方日文寫法、姓名之間不空格，主唱預設為源さくら，主題配色沿用 `twilight`（夜色轉成暮色的玫瑰金）。
- 重跑流程：`node tools/probe-atsuku.mjs` → `node tools/merge-atsuku-asr.mjs` → `node tools/build-atsuku-fill.mjs`。來源、對時細節與人工修訂表見 [assets/ref/zls/README.md](assets/ref/zls/README.md)。

### FANTASTIC LOVERS：ゾンビランドサガ（第1話 挿入歌）

已加入〈FANTASTIC LOVERS〉（アイアンフリル／TVアニメ「ゾンビランドサガ」第1話挿入歌，作詞・作曲・編曲 唐沢美帆／SHIBU・山田竜平，135 BPM），PV 收錄索引 278、播放器曲號 279。音訊是使用者提供的 MP3（247.63 秒），歌詞沿用使用者貼的 72 行官方日文原文（括號裡的和聲如 Oh Yeah、Ah-Ha、Du-wa Du-wa 一併保留，播放器會照規則去掉標點），另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/zls/fantastic-lovers.json`，雙語字幕在 `subtitles/fantastic-lovers.srt`。

- 對時：whisper-cli（large.v3-turbo，DTW token 時間）每 15 秒開一個 30 秒視窗跑整首（`tools/probe-fantastic.mjs`），再由 `tools/merge-fantastic-asr.mjs` 依時間去重合併。每句的起訖時間窗逐句對過音訊：主詞用 whisper 的詞級時間，和聲與喊聲另外用帶歌詞提示詞的局部重跑核對過——12.0–15.0 秒是「ラブ ラブ ラブ」（Love Love Love）、15.0–16.6 秒是「Fantastic！」的喊聲、41.3–45.0 秒是「Oh Yeah Oh Yeah／Wao Wao」、56.0–58.6 與 119.7–122.5 秒是「Du-wa Du-wa」、220.6–223.0 秒是收尾的「Fantastic！」。
- 句內每個字與該時間窗內的 ASR 字做 Levenshtein 對齊（`tools/build-fantastic-lovers-subtitles.mjs`），對不上的字在前後對上的字之間平均分配；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物沿用偶像團體「フランシュシュ」七人（官方角色頁的アイドルVer.），合圖 `assets/ref/zls/group7.png` 當主視覺，名牌用官方日文寫法、姓名之間不空格。主唱預設為水野愛（アイアンフリル的 Center），主題配色沿用 `sunrise`。
- 重跑流程：`node tools/probe-fantastic.mjs` → `node tools/merge-fantastic-asr.mjs` → `node tools/build-fantastic-lovers-subtitles.mjs`。

### 特攻DANCE ～DAWN OF THE BAD～：ゾンビランドサガ（第9話 挿入歌）

已加入〈特攻DANCE ～DAWN OF THE BAD～〉（フランシュシュ／TVアニメ「ゾンビランドサガ」第9話挿入歌，作詞・作曲 磯崎健史／古屋真，2019 年 11 月 27 日收錄於「ゾンビランドサガ フランシュシュ The Best」），PV 收錄索引 284、播放器曲號 284。音訊是使用者提供的 MP3（253.33 秒），歌詞沿用使用者貼的 67 行日文原文（括號裡的「フッフー フッフー 夜露死苦」和聲一併保留），另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/zls/tokkou-dance.json`，雙語字幕在 `subtitles/tokkou-dance.srt`。

- 對時：whisper-cli（large.v3-turbo，DTW token 時間）每 15 秒開一個 30 秒視窗跑整首（`tools/probe-tokkou.mjs`），唱腔含糊的四段另外帶歌詞提示詞重跑（`tools/probe-tokkou-prompt.mjs`），兩種視窗一起由 `tools/consensus-tokkou-lines.py` 逐字取中位數，句內對不上的字在前後對上的字之間內插。
- 這首歌 whisper 一定會錯的地方都寫死在 `tools/build-tokkou-fill.mjs` 的 `PATCH`：夜露死苦的「フッフー フッフー ヨロシク」和聲（whisper 只聽成「よろしく」）、兩次「特攻DANCE」的喊聲（第一次只聽成「どうせ」，第二次帶提示詞才聽出來）、歌詞寫成「エビバディ」的 Everybody（只有 body 那一段對得上），以及整首歌尾聲的「そこんとこ 夜露死苦！」。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物沿用偶像團體「フランシュシュ」七人（官方角色頁的アイドルVer.），合圖 `assets/ref/zls/group.png` 當主視覺，名牌用官方日文寫法、姓名之間不空格。主唱預設為二階堂サキ（第9話的主唱）。主題配色為新增的 `tokkou`（深夜紫翻上血紅的破曉，骨白的和聲與冷鐵藍一起亮）。
- 重跑流程：`node tools/probe-tokkou.mjs` → `node tools/probe-tokkou-prompt.mjs` → `python3 tools/consensus-tokkou-lines.py` → `node tools/build-tokkou-fill.mjs`。

### 目覚めRETURNER：ゾンビランドサガ（第3話 挿入歌）

已加入〈目覚めRETURNER〉（フランシュシュ／TVアニメ「ゾンビランドサガ」第3話挿入歌，作詞・作曲・編曲 木下智哉，2019 年 6 月 26 日收錄於「ゾンビランドサガ フランシュシュ The Best」），PV 收錄索引 278、播放器曲號 279。音訊是使用者提供的官方歌詞影片音檔（252.05 秒），歌詞沿用使用者貼的 60 行日文原文（保留「現実(リアル)」的注音），另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/zls/mezame-returner.json`，雙語字幕在 `subtitles/mezame-returner.srt`。

- 對時：whisper-cli（large.v3-turbo，DTW token 時間）每 15 秒開一個 30 秒視窗跑整首（`tools/probe-mezame.mjs`），再帶歌詞提示詞跑一輪（`tools/probe-mezame-prompt.mjs`），兩輪視窗的 token 一起逐字取中位數（`tools/consensus-mezame-asr.py`），再由 `tools/build-fill.py` 整首歌做一次 Levenshtein 對齊。
- 這首歌光靠 ASR 對不準：英文詞（Succeed／Proceed／Dreaming／Changing／Dancing／Cut IN）會被聽成別的詞，唱聲「アー」會被幻聽成日文，166–191 秒更是長間奏（whisper 在那裡聽成「シャーシャー」）。因此句界另外用音訊理解模型切出 14 段 8–40 秒的片段逐段複核（`.zwork/mezame/cuts/`），複核後的每句起訖寫在 `tools/build-mezame-fill.mjs` 的 `WINDOWS`；句內每個字用 whisper 的對齊結果等比縮放到複核後的句界，保留字與字之間的疏密。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物沿用偶像團體「フランシュシュ」七人（源さくら、巽幸太郎、二階堂サキ、水野愛、紺野純子、ゆうぎり、星川リリィ），立繪取自官方角色頁的アイドルVer.，合圖 `assets/ref/zls/group.png` 當主視覺，名牌用官方日文寫法、姓名之間不空格，主唱預設為源さくら。主題配色為新增的 `awaken`（深紫的皮肉底色翻上紅蓮的舞台光，火星一路往上燒）。
- 重跑流程：`node tools/probe-mezame.mjs` → `node tools/probe-mezame-prompt.mjs` → `python3 tools/consensus-mezame-asr.py` → `node tools/build-mezame-fill.mjs`。

### 青春…サツバツ論！：暗殺教室 第1期（OP）

已加入〈青春…サツバツ論！〉（3年E組うた担（渚&茅野&業&磯貝&前原）／TVアニメ「暗殺教室 第1期」オープニング・テーマ，作詞 畑亜貴／作曲 田中公平／編曲 中村博），PV 收錄索引 288、播放器曲號 289。音訊是官方 avex 頻道收錄於「アニメ「暗殺教室」10th anniversary Music Collection」DISC1 第一首的 Full size 版完曲音源（223.93 秒），歌詞沿用使用者貼的日文原文（保留全形空格與括號內的和聲提示詞），另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/ansatsu/satsubatsu-ron.json`，雙語字幕在 `subtitles/satsubatsu-ron.srt`。

- 使用者貼的歌詞是同一首曲子重複三遍（專輯裡 Full size／修學旅行 4 班 ver.／SUPER OMOTENASHI BEATS ver. 各貼一次），官方 Full size 版整首只唱一遍，所以字幕取其中一個段落（`node tools/build-satsubatsu-lyrics.mjs`）。
- 對時：whisper-cli（large.v3-turbo，DTW token 時間）每 15 秒開一個 30 秒視窗跑整首（`tools/probe-satsubatsu.mjs`），再帶歌詞提示詞跑一輪（同一支腳本的第二輪），由 `tools/merge-satsubatsu-asr.mjs` 合併視窗後交給 `tools/build-fill.py` 整首歌做一次 Levenshtein 對齊；兩輪 ASR 的句首平均只差 0.66 秒。開場 0.5–7 秒是標題呼喊，76.8–90 秒是長間奏（兩輪 ASR 都聽不到字）。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：3年E組うた担五人（潮田渚、茅野カエデ、赤羽業、磯貝悠馬、前原陽斗）沿用官方角色頁的全身立繪（`tools/fetch-ansatsu.mjs`），殺せんせー另外以 `tools/register-ansatsu-koro-cast.py` 登錄成 `ansatsuKoro` 群，六人合併成 `ansatsuOp` 群（`tools/register-ansatsu-op-cast.py`），名牌用官方日文寫法、姓名之間不空格，主唱預設為潮田渚。主視覺是 `assets/ref/ansatsu/group-op.png`（`node tools/build-ansatsu-op-group.mjs`，唱片封面的黃黑配色，殺せんせー站在正中間），主題配色為新增的 `satsubatsu`。
- 重跑流程：`node tools/probe-satsubatsu.mjs` → `node tools/merge-satsubatsu-asr.mjs` → `python3 tools/build-fill.py assets/ref/ansatsu/satsubatsu-ron-lyrics-ja.txt assets/ref/ansatsu/satsubatsu-ron-lyrics-zh.txt .zwork/ansatsu/asr-prompt-merged.json assets/ref/ansatsu/satsubatsu-ron.json subtitles/satsubatsu-ron.srt "青春…サツバツ論！"`。

### バイバイYESTERDAY：暗殺教室 第2期（新OP）

已加入〈バイバイYESTERDAY〉（3年E組うた担（渚&茅野&業&磯貝&前原）／TVアニメ「暗殺教室 第2期」新オープニング・テーマ，作詞 藤林聖子／作曲 三原康司（フレデリック）／編曲 フレデリック・本間昭光，2016 年 5 月 25 日單曲發行），PV 收錄索引 289、播放器曲號 290。音訊是使用者提供的 MP3（248.80 秒），歌詞沿用使用者貼的 63 行日文原文（保留「楽しい時間(とき)も　修了(終わる)」的注音），另附繁體中文翻譯，逐字填色時間軸在 `assets/ref/ansatsu/bye-bye-yesterday.json`，雙語字幕在 `subtitles/bye-bye-yesterday.srt`。

- 對時：whisper-cli（large.v3-turbo，DTW token 時間）每 15 秒開一個 30 秒視窗跑整首（`tools/probe-bye-bye-yesterday.mjs`），英文段落另外帶歌詞提示詞重跑（`tools/probe-bye-bye-yesterday-prompt.mjs`），再由 `tools/build-fill.py` 整首歌做一次 Levenshtein 對齊。
- 這首歌的英文要自己收拾：「バイバイYESTERDAY」的 YESTERDAY 唱的是英文，不帶提示詞時 whisper 聽成「エスタディ」，帶提示詞時轉成 YE／STE／R／DAY，字母正好對得上歌詞的九個字母。副歌的「バイバイバイ」唱的是 bye bye bye，Good／School／time 也是英文，whisper 在日文語言下會聽成「クー」「スクール」「タイム」，這些區間寫在 `tools/build-bye-bye-yesterday-fill.mjs` 的 `PATCH` 裡。「楽しい時間(とき)も　修了(終わる)」的「終わる」帶著漢字，pv.js 不會當成注音，整句十一格都要時間，寫在同一支腳本的 `FULL` 裡。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物沿用官方角色頁的 3年E組うた担五人（`node tools/fetch-ansatsu.mjs` → `python3 tools/register-ansatsu-cast.py`）：潮田渚、茅野カエデ、赤羽業、磯貝悠馬、前原陽斗，名牌用官方日文寫法、姓名之間不空格，主唱預設為潮田渚。主視覺是 `assets/ref/ansatsu/group.png`（`node tools/build-ansatsu-group.mjs`），主題配色為新增的 `ansatsu`（粉紅教室轉到奶油白的光）。
- 重跑流程：`node tools/probe-bye-bye-yesterday.mjs` → `node tools/probe-bye-bye-yesterday-prompt.mjs` → `node tools/merge-bye-bye-yesterday-asr.mjs` → `node tools/build-bye-bye-yesterday-fill.mjs`。來源與對照見 [assets/ref/ansatsu/README.md](assets/ref/ansatsu/README.md)。

### LOVE 2000：負けヒロインが多すぎる！（ED1）

〈LOVE 2000〉是 hitomi 為 2000 年的 NTV《劇空間プロ野球2000》寫的形象曲（作詞 hitomi／作曲 鎌田雅人），2024 年 TV 動畫《負けヒロインが多すぎる！》的翻唱專輯「負けヒロインが多すぎる！」マケイン応援！カバーソングコレクション（2024 年 9 月 25 日，SVWC-70670~1，第 1 首）由八奈見杏菜（CV 遠野ひかる）翻唱，也是本片的 ED1。PV 收的是專輯裡的翻唱版，使用者提供的音檔長 263.55 秒。PV 收錄索引 291、播放器曲號 291。

歌詞沿用使用者貼的 27 行原文，另做繁體中文對照；雙語字幕在 `subtitles/LOVE 2000.srt`，逐字填色時間軸在 `assets/ref/makeine/love2000.json`。

- 歌詞修正：使用者貼的副歌是「愛はどこからやってくるでしょう」，官方歌詞（歌ネット／KKBOX）與音檔本身唱的都是「愛はどこからやってくるんでしょう」，副歌四次出現都補回缺的那個「ん」。
- 對時：這首歌的間奏很長，whisper 很容易把伴奏聽成前一首歌詞——前奏 0–22 秒聽成「作詞・作曲・編曲・初音ミク」，44 秒與 255 秒附近聽成「ご視聴ありがとうございました」，169–181 秒的間奏更被整句聽成「こんなハズじゃなかった」。這些區段的 token 一律不採用（`tools/build-love2000-fill.mjs` 的 `HALLUCINATION`），句子的起唱時間改以网易云這張專輯的逐句 LRC（`assets/ref/makeine/love2000-lrc.txt`）為準，句內的逐字時間才用 whisper-cli（large-v3-turbo，DTW token 時間）的結果，缺字在句中補齊。「悲しいNEWSとどうでもいい話」這句的句首落在間奏裡、只有句尾有逐字時間，這句另在 `FULL` 裡寫死。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 逐句複核：`node tools/probe-love2000-narrow.mjs` 以 12 秒的小視窗重跑可疑段落，確認「悲しいNEWSとどうでもいい話」起唱在 56.81 秒、「こんなハズじゃなかった」起唱在 181.14 秒（與 LRC 相符），中間 45.27–56.81 與 169.43–181.14 是器樂間奏。
- 人物沿用官方角色頁的三位女主角 `makeine` 群（八奈見杏菜・焼塩檸檬・小鞠知花，透明切圖 `assets/ref/cast/makeine-0..2.png`），主視覺用使用者提供的官方單曲封面 `assets/ref/makeine/cover.jpg`（八奈見杏菜在店裡指著甜點，©雨森たきび／小学館・A-1 Pictures），配色沿用 `makeine`（青空往下轉成加油應援的青草地），主唱預設為八奈見杏菜，名牌用官方日文寫法、姓名之間不空格。

### CRAZY FOR YOU：負けヒロインが多すぎる！（ED2）

〈CRAZY FOR YOU〉是 Kylee 的歌（作詞・作曲 磯貝サイモン／編曲 Yamachi・谷口尚久），2011 年 10 月 5 日發售的第 5 張單曲，收在同年的首張專輯《17》（2011 年 11 月 23 日），也是日テレ「ニッセン」2011 年秋季 TVCM 歌。2024 年 TV 動畫《負けヒロインが多すぎる！》的翻唱專輯「負けヒロインが多すぎる！」マケイン応援！カバーソングコレクション（2024 年 9 月 25 日，SVWC-70670~1，第 2 首）由焼塩檸檬（CV 若山詩音）翻唱，也是本片的 ED2。PV 收的是專輯裡的翻唱版，使用者提供的音檔長 243.44 秒。PV 收錄索引 292、播放器曲號 292。

歌詞沿用使用者貼的 43 行原文（英文的「I'm just crazy for you」照原樣保留），另做繁體中文對照；雙語字幕在 `subtitles/crazy-for-you.srt`，逐字填色時間軸在 `assets/ref/makeine/crazy-for-you.json`。

- 對時：這首歌 whisper 逐窗重跑反而更亂。15 秒步進的視窗彼此重疊 15 秒，同一段詞會被兩個視窗各聽一次，時間還能差到幾秒（最後一段「止まれ この不安よ」就出現過 143 秒與 152 秒兩個版本）；帶歌詞提示詞重跑則相反，whisper 會把提示詞裡的字提前唱出來（開頭的「届け」被拉到 0.27 秒，比人聲早了半秒）。最後改以無提示詞那輪的「段落」結構為底，各視窗互相對照後人工核對句框（`tools/build-crazy-for-you-fill.py` 的 `WINDOWS`），句內每個字仍用 whisper 的字級時間戳填，對不上的字平均分配。
- 逐句複核：主歌第二段「止まれ この不安よ」附近改用 137–163 秒單一視窗的讀法（那一段正好在視窗中間，讀起來最連貫），另以語音的諧波強度判斷人聲的起落；「ご視聴ありがとうございました」（專輯末尾的旁白）無提示詞與帶提示詞兩輪都聽到，確認不是幻聽。最後四句無詞的「ラララ」依 214–243 秒視窗聽到的落點分成三組、每句三組，組內再分字。
- 人物沿用官方角色頁的三位女主角 `makeine` 群（八奈見杏菜・焼塩檸檬・小鞠知花，透明切圖 `assets/ref/cast/makeine-0..2.png`，`python3 tools/cutout-makeine.py`），主視覺是 `assets/ref/makeine/group.png`（三位主角站在青空下的加油應援草地，焼塩檸檬站中間），配色為新增的 `makeine`（放學後操場的晴空往下轉成加油應援的青草），主唱預設為焼塩檸檬，名牌用官方日文寫法、姓名之間不空格。
- 重跑流程：`node tools/probe-asr.mjs crazy-for-you .zwork/crazy-for-you/source.mp3` → `node tools/merge-asr.mjs crazy-for-you` → `python3 tools/build-crazy-for-you-fill.py`。

### feel my soul：負けヒロインが多すぎる！（ED3）

〈feel my soul〉是 YUI 的歌，收在 2005 年 2 月 23 日發售的專輯《From Me To You》。2024 年 TV 動畫《負けヒロインが多すぎる！》的翻唱專輯「負けヒロインが多すぎる！」マケイン応援！カバーソングコレクション（2024 年 9 月 25 日，SVWC-70670~1，第 3 首）由小鞠知花（CV 寺澤百花）翻唱，也是動畫第 8 話的插歌與 ED3。本 PV 收的是專輯裡的翻唱版，使用者提供的音檔長 232.67 秒。PV 收錄索引 292、播放器曲號 293。

歌詞沿用使用者貼的 49 行原文（日文與英文交錯，英文照原樣保留），另做繁體中文對照；雙語字幕在 `subtitles/feel-my-soul.srt`，逐字填色時間軸在 `assets/ref/makeine/feel-my-soul.json`。

- 對時：`node tools/probe-feel-my-soul.mjs` 先整首帶歌詞提示詞跑一次 whisper-cli（large.v3-turbo，DTW token 時間），再每 10 秒開一個 30 秒視窗重跑。`python3 tools/consensus-feel-my-soul.py` 以整首那次的時間為基準，逐字收各視窗的中位數；離基準超過 1 秒的觀測視為對到別處（副歌重複段）而丟棄。最後交給 `python3 tools/build-fill.py` 產生填色時間與雙語字幕，歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 逐句核對：`node tools/verify-feel-my-soul.mjs` 把每一句的音檔切出來單獨辨識，49 句的日文部分都對得上；英文句另跑 `--lang en` 再確認一次（whisper 對兩三秒的英文副歌容易聽成別的句子，時間仍以整首那次為準）。整首開頭 0–5 秒是器樂，whisper 會幻聽出「作詞・作曲・編曲」的旁白，歌詞從 5.18 秒起唱。
- 人物沿用官方角色頁的三位女主角 `makeine` 群（八奈見杏菜・焼塩檸檬・小鞠知花，透明切圖 `assets/ref/cast/makeine-0..2.png`），主視覺改用官方單曲封面 `assets/ref/makeine/feel-my-soul.jpg`（紅框、小鞠知花在圖書館裡），配色是新增的 `makeineSoul`（深紅往上翻成奶油色的光），主唱預設為小鞠知花，名牌用官方日文寫法、姓名之間不空格。

### 優しさの理由：氷菓（OP）

〈優しさの理由〉是 2012 年 4 月開播的京都アニメーション作品《氷菓》（原作：米澤穂信）的片頭主題歌，收在 2012 年 5 月 2 日發售的同名單曲（初回限定盤 LACM-34919、通常盤 LACM-4919，另有〈木漏れ日色の記憶〉〈青空の鼓動〉）。作詞是こだまさおり，作曲與編曲是宮崎誠。本 PV 收的是官方影片的錄音，使用者提供的音檔長 260.39 秒。PV 收錄索引 297、播放器曲號 297。

歌詞沿用使用者貼的 31 行原文，另做繁體中文對照；雙語字幕在 `subtitles/yasashisa-no-riyuu.srt`，逐字填色時間軸在 `assets/ref/kotenbu/yasashisa.json`。

- 對時：`node tools/probe-asr.mjs yasashisa` 每 15 秒開一個 30 秒視窗跑 whisper-cli（large.v3-turbo，DTW token 時間），`node tools/probe-yasashisa-prompt.mjs` 再帶歌詞提示詞重跑開場與結尾。整首開頭 0–9.5 秒是器樂，whisper 會把前奏幻聽成「作詞・作曲・編曲 初音ミク」，第一句因此整句沒認出來，只有帶提示詞的視窗才轉得出來（第一句起唱在 10.01 秒）。`python3 tools/consensus-yasashisa-lines.py` 讓每個視窗只對自己時間範圍內的句子，逐字收各視窗的中位數；`node tools/build-yasashisa-fill.mjs` 產生填色時間與雙語字幕，歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。第二十三句「言葉のままじゃもどかしくて」是整首歌唯一的長音，約 25 秒。
- 人物沿用京都アニメーション官方角色頁的立繪 `kotenbu` 群（`node tools/fetch-kotenbu.mjs` → `python3 tools/cutout-kotenbu.py`）：折木奉太郎（CV 中村悠一）、千反田える（CV 佐藤聡美）、福部里志（CV 阪口大助）、伊原摩耶花（CV 茅野愛衣）。官方原圖是 240×480 的透明 PNG 三視圖，正面像切成 `assets/ref/cast/kotenbu-0..3.png`，主視覺是四人合圖 `assets/ref/kotenbu/group.png`（雪白的天光往下轉成琥珀色），配色沿用 `notenki`，主唱預設為折木奉太郎，名牌用官方日文寫法、姓名之間不空格。

### 明日も：負けヒロインが多すぎる！（カバーソング）

〈明日も〉是 SHISHAMO 的歌（作詞・作曲 宮崎朝子），收在 2017 年 2 月 22 日發售的第 4 張專輯《SHISHAMO 4》（第 11 首），也是 NTT ドコモ「ドコモの学割」的 CM 曲，2017 年 12 月 NHK 紅白歌合戰首次登場。2024 年 TV 動畫《負けヒロインが多すぎる！》的翻唱專輯「負けヒロインが多すぎる！」マケイン応援！カバーソングコレクション（2024 年 9 月 25 日，SVWC-70670~1，第 6 首）由小鞠知花（CV 寺澤百花）翻唱。本 PV 收的是專輯裡的翻唱版，使用者提供的音檔長 368.69 秒。PV 收錄索引 294、播放器曲號 294。

歌詞沿用使用者貼的 59 行原文（第一段主歌用「僕」、第二段主歌用「私」，與官方歌詞一致；副歌前的「おおお」是翻唱版的吆喝聲，原曲沒有），另做繁體中文對照；雙語字幕在 `subtitles/ashitamo.srt`，逐字填色時間軸在 `assets/ref/makeine/ashitamo.json`，歌詞原文與翻譯在 `assets/ref/makeine/ashitamo-lyrics-ja.txt` 與 `ashitamo-lyrics-zh.txt`。

- 對時：`node tools/probe-asr.mjs ashitamo` 每 15 秒開一個 30 秒視窗跑 whisper-cli（large-v3-turbo，DTW token 時間），`node tools/merge-asr.mjs ashitamo` 合併視窗後交給 `python3 tools/build-fill.py` 產生填色時間與雙語字幕；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 逐句複核：整首 59 句有 42 句一次就對得上，剩下 17 句被 whisper 聽錯或聽成別的字，最明顯的是「月火水木金 学校へ」這種連打——第二段被聽成「エススリ水ーも ギエンガー公園」，逐字時間會錯開 1.8 秒。`node tools/probe-ashitamo-lines.mjs` 把這些行各自切出窄窗、只用「那一行」的歌詞當提示詞重聽，`python3 tools/patch-ashitamo-lines.py` 再換掉該行的逐字時間，並把全曲的逐字時間整理成單調遞增。提示詞放整首歌詞反而會讓 whisper 把字提前塞在窗頭，所以改成一行一句；少數窗口 whisper 仍把整句疊在窗尾，這種就不採用、保留原本的時間。
- 段落：0–28.5 秒是前奏（whisper 幻聽成「作詞 作曲 編曲」的旁白），236–253 秒是第二段副歌後的間奏，345 秒之後是專輯末尾的旁白（「チャンネル登録をお願いします ご視聴ありがとうございました」），都不算歌詞。
- 人物沿用官方角色頁的三位女主角 `makeine` 群（八奈見杏菜・焼塩檸檬・小鞠知花，透明切圖 `assets/ref/cast/makeine-0..2.png`，`python3 tools/cutout-makeine.py`），主視覺是 `assets/ref/makeine/group.png`（三位主角站在青空下的加油應援草地），配色沿用 `makeine`（放學後操場的晴空往下轉成加油應援的青草），主唱預設為小鞠知花，名牌用官方日文寫法、姓名之間不空格。
- 重跑流程：`node tools/probe-asr.mjs ashitamo` → `node tools/merge-asr.mjs ashitamo` → `python3 tools/build-fill.py assets/ref/makeine/ashitamo-lyrics-ja.txt assets/ref/makeine/ashitamo-lyrics-zh.txt .zwork/ashitamo/asr-merged.json assets/ref/makeine/ashitamo.json subtitles/ashitamo.srt "明日も"` → `node tools/probe-ashitamo-lines.mjs` → `python3 tools/patch-ashitamo-lines.py .zwork/ashitamo/fill-base.json .zwork/ashitamo/lines-multi.json assets/ref/makeine/ashitamo.json assets/ref/makeine/ashitamo-lyrics-zh.txt subtitles/ashitamo.srt`。

### 最上級にかわいいの！：負けヒロインが多すぎる！（カバーソング）

〈最上級にかわいいの！〉是超ときめき♡宣伝部的歌（作詞・作曲 コレサワ），收在 2024 年 1 月 24 日發售的專輯《ときめく恋と青春》，2024 年 5 月 29 日由 avex trax 單曲化（3 分 11 秒），TikTok 上以「君に振られて最上級に可愛いの」這句配上槙田紗子編的手勢舞走紅。2024 年 TV 動畫《負けヒロインが多すぎる！》的翻唱專輯「負けヒロインが多すぎる！」マケイン応援！カバーソングコレクション（2024 年 9 月 25 日，SVWC-70670~1，第 7 首）由三位女主角八奈見杏菜（CV 遠野ひかる）、焼塩檸檬（CV 若山詩音）、小鞠知花（CV 寺澤百花）合唱（編曲 村田裕一）。本 PV 收的是專輯裡的翻唱版，使用者提供的音檔長 194.05 秒。PV 收錄索引 296、播放器曲號 296。

歌詞沿用使用者貼的 35 行原文，另做繁體中文對照；雙語字幕在 `subtitles/saijoukyuuni-kawaiino.srt`，逐字填色時間軸在 `assets/ref/makeine/saijoukyuuni-kawaiino.json`，歌詞原文與翻譯在 `assets/ref/makeine/saijoukyuuni-kawaiino-lyrics-ja.txt` 與 `saijoukyuuni-kawaiino-lyrics-zh.txt`。

- 對時：`node tools/probe-saijoukyuuni-kawaiino.mjs plain` 每 15 秒開一個 30 秒視窗跑 whisper-cli（large-v3-turbo，DTW token 時間），`node tools/probe-saijoukyuuni-kawaiino.mjs merge plain` 合併視窗。whisper 的 DTW 遇到「唱完一句、隔一段間奏才開唱」的地方會把下一句的字往前攤：這首歌「これが乙女の逆襲だ！」之後有 11.5 秒的間奏，第一句主歌被攤成 15.4 秒就開唱；副歌之後到「さすがに失恋直後は」之間也有 6 秒間奏，那句被攤成 84.1 秒就開唱。`node tools/probe-saijoukyuuni-kawaiino.mjs spot` 針對這兩處各用一個前後都有內容的視窗重聽（20–42 秒、80–100 秒），`python3 tools/merge-saijoukyuuni-asr.py` 把複聽視窗的 token 換回這兩段；複聽視窗在間奏上會幻聽出「エンディング」這種音，用「一般視窗也聽到同一個字」的條件濾掉。實際開唱時間是 27.0 秒與 90.0 秒，PV 的段落切分也把這兩段標成 INTERLUDE。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 段落：0–15.5 秒是前奏三句（最上級に可愛いの／君に振られて…／これが乙女の逆襲だ！），15.5–27.0 秒是間奏；84.0–90.0 秒是副歌後的間奏；180 秒之後是尾奏，錄音到 194.05 秒結束。
- 人物沿用官方角色頁的三位女主角 `makeine` 群（八奈見杏菜・焼塩檸檬・小鞠知花，透明切圖 `assets/ref/cast/makeine-0..2.png`），主視覺是 `assets/ref/makeine/group.png`（三位主角站在青空下的加油應援草地），配色沿用 `makeine`（放學後操場的晴空往下轉成加油應援的青草），主唱預設為八奈見杏菜，名牌用官方日文寫法、姓名之間不空格。
- 重跑流程：`node tools/probe-saijoukyuuni-kawaiino.mjs plain` → `node tools/probe-saijoukyuuni-kawaiino.mjs spot` → `python3 tools/merge-saijoukyuuni-asr.py` → `python3 tools/build-fill.py assets/ref/makeine/saijoukyuuni-kawaiino-lyrics-ja.txt assets/ref/makeine/saijoukyuuni-kawaiino-lyrics-zh.txt .zwork/saijoukyuuni-kawaiino/hybrid-asr.json assets/ref/makeine/saijoukyuuni-kawaiino.json subtitles/saijoukyuuni-kawaiino.srt "最上級にかわいいの！"`。

### 上を向いて歩こう：坂本九 原曲（1961）· 午前二時のねむ ver.

〈上を向いて歩こう〉是坂本九 1961 年 10 月 15 日發售的成名曲（作詞 永六輔、作曲・編曲 中村八大），在英語圈以〈SUKIYAKI〉之名流通，也是日美榜單上前所未見的日語冠軍。本 PV 收的是 [午前二時のねむ／Nemu at 2AM 的 AI 伴奏封面](https://www.youtube.com/watch?v=5ZrJcLh2ykM)（Vocal：午前二時のねむ、Arrangement：Secret P & AI-assisted、Illust：MidJourney），使用者提供的音檔長 169.91 秒。PV 收錄索引 299、播放器曲號 299。

歌詞沿用使用者貼的 22 行原文，另做繁體中文對照；雙語字幕在 `subtitles/上を向いて歩こう covered by 午前二時のねむ.srt`，逐字填色時間軸在 `assets/ref/timings/nemu-sukiyaki.json`，歌詞原文與翻譯在 `assets/ref/nemu/lyrics-ja.txt` 與 `assets/ref/nemu/translations-zh.json`。

- 對時：`node tools/asr-window.mjs "audio/上を向いて歩こう covered by 午前二時のねむ.mp3" 0 170 "" .zwork/nemu/asr.json` 先整首跑一次 whisper-cli（large.v3-turbo，DTW token 時間），再用同樣的切窗加歌詞提示詞重聽弱對齊的句子（`一人ぽっちの夜`、`にじんだ星をかぞえて`、`悲しみは星のかげに`、`悲しみは月のかげに`、`泣きながら歩く`），最後由 `node tools/build-sukiyaki-subtitles.mjs` 逐句對齊：句內每個字與 ASR 字做 Levenshtein 對齊，對上的字沿用 ASR 時間，沒對上的字在前後之間平均分配。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 段落：整首 0.1 秒就開唱，沒有前奏；92.0–106.1 秒是第三段主歌前的間奏（PV 標成 INTERLUDE）；末句「一人ぽっちの夜」在 MV 與音檔都唱了兩次，字幕因此列成兩段（22、23 句）。原曲的歌詞共 22 行，末句重複是 MV 的排版也這樣顯示。
- 人物：MV 的插畫是 MidJourney 畫的粉紅髮女孩，`node tools/cutout-nemu.mjs` 從 MV 第一秒的定格（沒有歌詞文字的那一格，`assets/ref/nemu/frame-01.jpg`）去背切出透明立繪 `assets/ref/cast/nemu-0.png`（白底插畫用「從邊界往內洪水填充」當背景，地面那條黑線靠「直線上方有沒有墨色」判斷，鞋子留著、線條刪掉），主視覺是 `node tools/build-nemu-group.mjs` 合成的 `assets/ref/nemu-group.png`（夜空、月牙與星星都取自 MV 原圖），配色是新增的 `sukiyaki`（深藍夜空配 MV 裡那顆黃色月牙），卡司只有封面少女一位，標為 `intact`。
- 參考圖：`assets/ref/nemu/version-1-mv.jpg`（本 PV 使用的封面）、`version-2-desk.jpg`（另一支 AI MV 的桌面夜景）、`version-3-idolpop.jpg`（Idolpop Arrangement 版本）、`version-4-reisa.jpg`（《ブルーアーカイブ》宇沢レイサ的 AI COVER 版本），都留作同曲不同封面的對照。
- 重跑流程：`node tools/asr-window.mjs "audio/上を向いて歩こう covered by 午前二時のねむ.mp3" 0 170 "" .zwork/nemu/asr.json`（其餘句子用同樣的切窗加提示詞）→ `node tools/build-sukiyaki-subtitles.mjs` → `node tools/cutout-nemu.mjs` → `node tools/build-nemu-group.mjs`。

### Love? Reason why!!／Flop Around／lost in the white／With You：恋愛フロップス（OP／ED／ED2／第12話挿入歌）

《恋愛フロップス》（Love Flops）是 Passione 製作的 2022 年原創電視動畫，全 12 話。這批一次補進四首同作品歌曲，都使用同一組五位女主角的官方立繪，PV 收錄索引 299–302、播放器曲號 300–303。

| 曲名 | 定位 | 演唱 | 音源 | PV 索引／曲號 |
| --- | --- | --- | ---: | --- |
| Love? Reason why!! | OP 主題歌 | 鈴木このみ | 236.88 秒 | 299／300 |
| Flop Around | ED 主題歌 | 和泉沢愛生（CV：伊藤美来）・アメリア・アーヴィング（CV：竹達彩奈）・イリーナ・イリューヒナ（CV：高橋李依）・バイ・モンファ（CV：金元寿子）・カリン・イステル（CV：高野麻里佳） | 236.04 秒 | 300／301 |
| lost in the white | 第 8–11 話 ED（ED2） | 井澤愛（CV：伊藤美来） | 288.78 秒 | 301／302 |
| With You | 第 12 話挿入歌 | 井澤愛（CV：伊藤美来） | 259.92 秒 | 302／303 |

- 歌詞原文與繁體中文翻譯在 `assets/ref/loveflops/<file>-lyrics-ja.txt`／`-lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/loveflops/<file>.json`，雙語字幕在 `subtitles/<file>.srt`（`love-reason-why`、`flop-around`、`lost-in-the-white`、`with-you`）。
- 對時：先 `node tools/probe-asr.mjs <slug> audio/<file>.mp3` 每 15 秒開 30 秒窗跑 whisper-cli（large.v3-turbo，DTW token 時間）→ `node tools/merge-asr.mjs <slug>` → `python3 tools/build-fill.py <ja> <zh> .zwork/<slug>/asr-merged.json .zwork/<slug>/fill-base.json .zwork/<slug>/fill.srt "曲名"`。整首對齊後句框偶爾會把間奏攤進句子裡或前後重疊，弱對齊的句子再用 `node tools/asr-window.mjs audio/<file>.mp3 <起> <訖> "提示詞"` 窄窗複聽確認，修正值寫進 `tools/patch-loveflops-fill.py` 的 `OVERRIDES`（1 起算行號 → `[開始, 結束]`），執行 `python3 tools/patch-loveflops-fill.py [slug ...]` 重算逐字填色與 SRT，四首一次完成。歌詞卡比人聲早 0.2 秒上卡，句內每個字平均分配在修正後的句框裡。
- 段落：四首都是完整版，前奏與間奏照 ASR 空白保留（例如 With You 的 99.4–111.4 秒、148.2–178.5 秒兩段間奏，lost in the white 的 201.1–223.0 秒與 265.3–273.0 秒），沒有硬把空白填成句子。
- 人物：官方角色頁 chara002–006 的透明全身立繪 `assets/ref/loveflops/p_002..p_006.png`（和泉沢愛生・アメリア・アーヴィング・イリーナ・イリューヒナ・バイ・モンファ・カリン・イステル，頭到鞋完整、alpha 邊界就是整張圖）。`tools/cutout-loveflops.py` 裁掉透明留白、計算頭部錨點、輸出 `assets/ref/cast/loveflops-0..4.png`、合成 1920×1080 主視覺 `assets/ref/loveflops/group.png`（紫→粉→金漸層、放射光與閃電）和雪白版 `group-white.png`，並把 `loveflops` 群寫進 `assets/ref/cast/cast.json`（`sheet: "loveflops/p_00N.png"`、`intact: true`）。五張 96×96 頭像接在 `assets/ref/cast/portraits.webp` 末尾（索引 983–987），`cast.json` 的 `portrait` 已回填；本機沒有 `sharp`，所以沒有重跑 `tools/recut-cast.cjs`。
- 主視覺與配色：OP 與 Flop Around 用 `loveflops`（紫羅蘭往上翻成粉紅與金色閃電，粒子 `spark`）；lost in the white 與 With You 用 `loveflopsWhite`（雪白世界與冰藍天光，粒子 `star`）。`pv.js` 的 `ARTS` 另有 `loveflops`／`loveflopsWhite` 兩張主視覺（臉部座標 `[[280,301],[1058,249],[1675,311],[1335,285],[641,302]]`），`CHARACTER_GROUPS` 走 `song.cast[0][0] === 'loveflops'` 分支（五位女主角、`solo: true`、`lineup: true`）。
- 播放清單：`pv.js` 的 `SONGS` 四條與 `v2.html` 的 `DEFAULT_SONGS` 四條（id `LoveReasonWhyLoveflops`、`FlopAroundLoveflops`、`LostInTheWhiteLoveflops`、`WithYouLoveflops`）都歸在 `category: {kind:"anime", label:"恋愛フロップス"}`；`v2.html` 的 `LEAD_NAMES`、`cast.html` 的圖庫分組、`dance-sprites.js` 的 `loveflops` 精靈設定也一併補上。
- 重跑流程：`python3 tools/cutout-loveflops.py` → `python3 tools/patch-loveflops-fill.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs`。

### 楽しきトキメキ／進化系Girl／はれるかなぁ：ガールフレンド（仮）（OP／第9話ED／ED）

《ガールフレンド（仮）》（Girlfriend Kari）是 2014 年改編自手機遊戲的電視動畫。這批補進三首同作品歌曲，人物一律使用官方角色頁 <https://girlfriend-kari-anime.jp/character> 的五位女主角；PV 收錄索引 303–305、播放器曲號 304–306。

| 曲名 | 定位 | 演唱 | 音源 | PV 索引／曲號 |
| --- | --- | --- | ---: | --- |
| 楽しきトキメキ | OP 主題歌 | にゅーろん★くりぃむそふと | 211.12 秒 | 303／304 |
| 進化系Girl | 第 9 話 ED | にゅーろん★くりぃむそふと | 237.99 秒 | 304／305 |
| はれるかなぁ | ED 主題歌 | 椎名心実（CV：佐藤聡美） | 259.83 秒 | 305／306 |

- 歌詞原文與繁體中文翻譯在 `assets/ref/girlfriend/<file>-lyrics-ja.txt`／`-lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/girlfriend/<file>.json`，雙語字幕在 `subtitles/<file>.srt`（`tanoshiki-tokimeki`、`shinka-kei-girl`、`hareru-kanaa`）。
- 對時：`node tools/probe-asr.mjs <slug> audio/<file>.mp3` → `node tools/merge-asr.mjs <slug>` → `python3 tools/build-fill.py <ja> <zh> .zwork/<slug>/asr-merged.json .zwork/<slug>/fill-base.json .zwork/<slug>/fill.srt "曲名"`，再用 `node tools/asr-window.mjs audio/<file>.mp3 <起> <訖>` 無提示詞複聽修正句框（有提示詞的切窗在這三首會提早約 2 秒，以無提示詞與整首分窗的結果為準），修正值寫在 `tools/patch-tanoshiki-fill.py`、`tools/patch-shinka-fill.py`、`tools/patch-hareru-fill.py` 的 `OVERRIDES`，逐首執行重算 json 與 SRT。歌詞卡比人聲早 0.2 秒上卡。
- 段落：楽しきトキメキ 1.0 秒就開唱，15.7–23.8 秒與 86.6–94.0 秒是間奏／拍手段落（ASR 聽成「パパパン」）；進化系Girl 16.2–30.0 秒與 159.3–179.5 秒是間奏；はれるかなぁ 開頭 0–20 秒與 95.7–105.0、182.0–195.0 秒是間奏，歌詞卡照實際起唱點上卡。
- 人物：官方角色頁 chara 的透明全身立繪 `assets/ref/girlfriend/p_002..p_006.png`（椎名心実・櫻井明音・村上文緒・クロエ・ルメール・望月エレナ，皆為頭到鞋的全身圖，聲優：佐藤聡美・佐藤利奈・名塚佳織・丹下桜・原田ひとみ）。`tools/cutout-girlfriend.py` 裁掉透明留白、計算頭部錨點、輸出 `assets/ref/cast/girlfriend-0..4.png`、合成 1920×1080 主視覺 `assets/ref/girlfriend/group.png`（粉紅波點與貼紙風），並把 `girlfriend` 群寫進 `assets/ref/cast/cast.json`（`intact: true`）。五張 96×96 頭像接在 `assets/ref/cast/portraits.webp` 末尾（索引 988–992，圖集高度擴到 63 列），本機沒有 `sharp` 所以直接以 PIL 追加。
- 主視覺與配色：楽しきトキメキ與 はれるかなぁ 用 `girlfriend`（粉紅波點與奶油黃，粒子 `spark`）與 `girlfriendHare`（晴天午後的粉藍與奶油黃，粒子 `petal`），主視覺是 `group.png`；進化系Girl 用 `girlfriendShinka`（舞台洋紅與鈷藍燈光，粒子 `star`），主視覺改用官方單曲封面 `assets/ref/girlfriend/cover-shinka.jpg`（`ARTS.girlfriendShinka`，750×421）。`ARTS.girlfriend` 的臉部座標是 `[[285,286],[672,303],[993,266],[1381,281],[1666,291]]`，`CHARACTER_GROUPS` 走 `song.cast[0][0] === 'girlfriend'` 分支（五位女主角、`solo: true`、`lineup: true`）。
- 播放清單：`pv.js` 的 `SONGS` 三條與 `v2.html` 的 `DEFAULT_SONGS` 三條（id `TanoshikiTokimekiGirlfriend`、`ShinkaKeiGirlGirlfriend`、`HareruKanaaGirlfriend`）都歸在 `category: {kind:"anime", label:"ガールフレンド（仮）"}`；`v2.html` 的 `LEAD_NAMES`、`cast.html` 的圖庫分組、`dance-sprites.js` 的 `girlfriend` 精靈設定也一併補上。
- 重跑流程：`python3 tools/cutout-girlfriend.py` → 三個 `patch-*-fill.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs`。

### 死んだ！：勇者が死んだ！ OP · 泥棒建設 カバー

〈死んだ！〉是オーイシマサヨシ（大石昌良）作詞、作曲、編曲（與 RINZO 共同編曲）的 2023 年 4 月 7 日單曲，也是 TV 動畫《勇者が死んだ！》的 OP。這個版本是 hololive「泥棒建設」在 2023 年 10 月 31 日於大神ミオ頻道公開的翻唱（YouTube `IKPeENn9C_Y`，3:43，音檔 223.21 秒），成員為猫又おかゆ、鷹嶺ルイ、大神ミオ、白上フブキ、ラプラス・ダークネス（戌神ころね未參加）；Illust ごろー＊、Sound Misato Ono、Mix 快晴P、Movie たいすけ。PV 收錄索引 337、播放器曲號 338。

- 歌詞原文與繁體中文翻譯在 `assets/ref/shinda/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/shinda.json`，日中雙語字幕在 `subtitles/shinda.srt`，共 57 句。日文原文保留使用者提供的全部句子，另補上原曲與音檔都有、開頭單獨拉長的「死んだ」（1.58–5.94 秒），並以官方讀音標註 `屍術師(ネクロマンサー)`、`丑三(うしみつ)`。
- 對時：Demucs 分離人聲後，以 faster-whisper large-v3-turbo 取詞級時間，再對照人聲 RMS 包絡的起音、換氣與句尾衰減逐句定框；重建指令為 `python3 tools/build-shinda-subtitles.py`（錨點寫在腳本內）。這首的重唱與喊聲讓 whisper.cpp 的 DTW token 時間明顯漂移（`tools/probe-asr.mjs shinda .zwork/shinda/vocals16.wav` 僅作交叉檢查），「踊れ!」「騒げ!」與拉長尾音（「切ろうか」「乗ろうか」的かーーー、「でしょ?」）都依包絡定位。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 段落：0–1.56 秒是前奏；1.58–5.94 秒是開場長吼「死んだ」；14.5–21.4、89.7–98.1、148.3–165.0 秒是純伴奏間奏；87.0–89.7 秒與 216.9–219.5 秒是無歌詞的「おー」和聲，不列歌詞卡；尾奏淡出至 223.21 秒。
- 人物：五位成員使用 hololive 官方角色頁的透明全身立繪（`assets/ref/shinda/src/raw-0-laplus.png`、`raw-1-fubuki.webp`、`raw-2-okayu.webp`、`raw-3-lui.webp`、`raw-4-mio.webp`，皆為 `bg_*_01` 完整姿勢），順序照封面縮圖由左至右。`python3 tools/cutout-shinda.py` 裁切、依角色自訂頭部錨點（有角與獸耳不能套通用公式）、輸出 `assets/ref/cast/shinda-0..4.png`（`intact: true`）、合成 1920×1080 主視覺 `assets/ref/shinda/group.png`（深夜紫→洋紅的萬聖夜舞台、滿月、星芒與施工警示斜紋），並把五張 96×96 頭像追加到 `assets/ref/cast/portraits.webp` 末尾（索引 1051–1055）。播放器封面使用官方縮圖 `assets/ref/shinda/cover.jpg`。
- 播放清單：`pv.js` 新增 `ARTS.shinda`（臉部座標 `[[199,387],[593,313],[963,294],[1332,298],[1683,326]]`）、`THEMES.shinda`（深夜紫到洋紅、滿月金黃與霓虹粉，粒子 `star`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS`（id `IKPeENn9C_Y`，預設播放本機 MP3，可切換 YouTube 音源）與 `LEAD_NAMES.shinda`、`dance-sprites.js` 的 `shinda` 精靈設定、`cast.html` 的圖庫分組也一併補上。分類為歌手／泥棒建設，主唱預設為索引 0 的ラプラス・ダークネス，名牌用官方日文寫法。
- 重跑流程：`python3 tools/cutout-shinda.py` → `python3 tools/build-shinda-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### Shape My Story：ステラ女学院高等科C³部 ED · やのあんな

〈Shape My Story〉是 TV 動畫《ステラ女学院高等科C3部》的片尾曲，由やのあんな演唱；音檔 253.10 秒（4:13）。PV 收錄索引 332，播放器曲號 332。

- 歌詞原文與繁體中文翻譯在 `assets/ref/shape-my-story/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/shape-my-story.json`，日中雙語字幕在 `subtitles/shape-my-story.srt`，共 43 句。日文原文保留全部句子，並以官方讀音標註 `鈍色(にびいろ)`、`躓(つまず)`、`歪(いびつ)`。
- 對時：faster-whisper large-v3-turbo 取詞級時間（`tools/asr.py`），再以 `tools/align-lyrics.py` 的 Levenshtein 對齊把 43 行歌詞對到 ASR 詞序列，補齊未對上的字並依 ASR 起音校回句首；重建指令為 `python3 tools/build-shape-my-story-subtitles.py`（錨點寫在腳本內）。0–14.66 秒前奏、75.42–87.58／148.18–155.68 秒間奏、234.44–253.10 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用《ステラ女学院高等科C3部》已擺好姿勢的六張整張立繪（`assets/ref/cast/cast.json` 的 `c3bu` 第 0–5 位，`intact: true`），封面上的鹿島そのら與大和ゆら也在其中；主唱設為封面左側的大和ゆら（索引 4），與〈弾けろ！しーきゅーぶ！〉一致。播放器封面使用單曲封面 `assets/ref/shape-my-story/cover.jpg`。
- 播放清單：`pv.js` 新增 `ARTS.shapeMyStory`（封面上兩位角色臉部座標 `[[190, 325], [585, 115]]`）、`THEMES.shapeMyStory`（森林迷霧的深綠與天光、櫻粉與天藍，粒子 `wind`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `shape-my-story`，本機 MP3）也一併補上。分類為動畫／ステラ女学院高等科C3部，名牌用官方日文寫法。
- 重跑流程：`python3 tools/build-shape-my-story-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### おいでよ亀有：こちら葛飾区亀有公園前派出所 · 両津勘吉とこち亀うぃ～ん少年合唱団

〈おいでよ亀有〉是《こちら葛飾区亀有公園前派出所》的角色歌，由両津勘吉とこち亀うぃ～ん少年合唱団演唱；音檔 201.26 秒（3:21）。PV 收錄於動畫／こちら葛飾区亀有公園前派出所分類，緊接〈葛飾ラプソディー〉之後。

- 歌詞原文與繁體中文翻譯在 `assets/ref/oideyo-kameari/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/oideyo-kameari.json`，日中雙語字幕在 `subtitles/oideyo-kameari.srt`，共 24 句。日文原文保留使用者提供的全部句子。
- 對時：faster-whisper large-v3-turbo 取詞級時間（`.zwork/oideyo-kameari/asr.json`），再以 `tools/align-lyrics.py` 的 Levenshtein 對齊把 24 行歌詞對到 ASR 詞序列，並依每句 ASR 音節邊界推導逐字時間；重建指令為 `python3 tools/build-oideyo-kameari-subtitles.py`（錨點寫在腳本內）。0–13.96 秒前奏、84.58–112.68 秒口白與間奏、196.08–201.26 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用《こちら葛飾区亀有公園前派出所》四位巡查的官方透明全身立繪（`assets/ref/cast/cast.json` 的 `kochikame` 第 0–3 位，`intact: true`），由 `tools/cutout-kochikame.py` 切出並合成 1920×1080 夏日海灘主視覺 `assets/ref/nagisa/group.png`。主唱預設為索引 0 的両津勘吉，名牌用官方日文寫法。
- 播放清單：`pv.js` 新增 `ARTS.oideyoKameari`（主視覺上四位角色臉部座標 `[[200, 240], [698, 225], [1130, 212], [1620, 268]]`）、`THEMES.oideyoKameari`（雨後午後與商店街的晴空、海風和金色夕照，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `oideyo-kameari`，本機 MP3）、`dance-sprites.js` 的 `kochikame` 精靈設定、`cast.html` 的圖庫分組也一併補上。
- 重跑流程：`python3 tools/build-oideyo-kameari-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### Everybody Can Do!：こちら葛飾区亀有公園前派出所 OP2 · TOKIO

〈Everybody Can Do!〉是 TV 動畫《こちら葛飾区亀有公園前派出所》的第 2 期片頭曲（OP2），由 TOKIO 演唱（作詞：山本成美、作曲：秋元直也）；音檔 254.37 秒（4:14）。PV 收錄於動畫／こちら葛飾区亀有公園前派出所分類，緊接〈おいでよ亀有〉之後，播放器曲號 80。

- 歌詞原文與繁體中文翻譯在 `assets/ref/everybody-can-do/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/everybody-can-do.json`，日中雙語字幕在 `subtitles/everybody-can-do.srt`，共 45 句。日文原文依官方歌詞與實際演唱校正使用者貼文（「渋滞続きのいつもの Highway」「数えきれない翼がある」「付き合ってもいいけど」），並移除歌詞頁混入的推薦清單。
- 對時：faster-whisper large-v3-turbo 取詞級時間（`initial_prompt` 帶入歌詞，`.zwork/everybody-can-do/asr-prompted.json`），再以 `tools/align-lyrics.py` 的 Levenshtein 對齊把 45 行歌詞對到 ASR 詞序列，英文句（I wanna dive into paradise／Running world!／Growin' up 等）依詞級時間修正錨點；重建指令為 `python3 tools/build-everybody-can-do-subtitles.py`（錨點寫在腳本內）。0–16.14 秒前奏、79.92–91.24／142.50–168.60 秒間奏、222.50–254.37 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用《こちら葛飾区亀有公園前派出所》四位巡查的官方透明全身立繪（`assets/ref/cast/cast.json` 的 `kochikame` 第 0–3 位，`intact: true`），由 `tools/build-everybody-can-do-art.py` 合成 1920×1080 晴空高架公路主視覺 `assets/ref/everybody-can-do/group.png` 與封面 `cover.jpg`。主唱預設為索引 0 的両津勘吉，名牌用官方日文寫法。
- 播放清單：`pv.js` 新增 `ARTS.everybodyCanDo`（主視覺上四位角色臉部座標 `[[200, 329], [694, 313], [1145, 303], [1626, 361]]`）、`THEMES.everybodyCanDo`（晴空藍、太陽金與疾走紅，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `everybody-can-do`，本機 MP3）與 `LEAD_NAMES.kochikame` 也一併補上。
- 重跑流程：`python3 tools/build-everybody-can-do-art.py` → `python3 tools/build-everybody-can-do-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### スマイル：ホフディラン カバー · 森七菜

〈スマイル〉是森七菜翻唱ホフディラン（作詞・作曲：渡辺慎）的歌曲，2020 年 7 月 19 日配信發行，由ホフディラン製作，並作為大塚製薬「オロナミンC」廣告曲；音檔 197.17 秒（3:17）。PV 收錄於歌手／森七菜分類，播放器曲號 347。

- 歌詞原文與繁體中文翻譯在 `assets/ref/smile/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/smile.json`，日中雙語字幕在 `subtitles/smile.srt`，共 30 句。日文原文依官方歌詞與實際演唱校正使用者貼文（「すぐスマイルするべきだ」「出かけりゃ」），並依實際換氣與間奏拆句；影片結尾 185.5–187.1 秒的「ご視聴ありがとうございました」是口白，不列歌詞卡。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo 取詞級時間（`.zwork/smile/asr*.json`），再對照人聲 RMS 包絡逐句校正起音；副歌的「yeah」與「yeah yeah yeah」依人聲辨識（イエーイ）與能量峰值定窗。重建指令為 `python3 tools/build-smile-subtitles.py`（錨點寫在腳本內）。0–9.06 秒前奏、56.55–63.26／110.75–118.44 秒間奏、164.84 秒後尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：依使用者指定使用《こちら葛飾区亀有公園前派出所》角色，不使用真人照片。沿用 `assets/ref/cast/cast.json` 的 `kochikame` 第 0–3 位（両津勘吉・中川圭一・秋本・カトリーヌ・麗子・大原大次郎，`intact: true`），主唱預設為索引 2 的秋本・カトリーヌ・麗子，名牌用官方日文寫法。PV 舞台沿用 `ARTS.oideyoKameari`（`assets/ref/nagisa/group.png`，四位巡查的夏日海灘合圖），播放器封面使用 `assets/ref/nagisa/cover.jpg`。
- 播放清單：`pv.js` 新增 `THEMES.smile`（晴空藍、草地新綠與向日葵金，粒子 `petal`）與 `SONGS` 一條（`art: 'oideyoKameari'`、`lead: 2`、cast 取 `kochikame` 0–3）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `smile`，本機 MP3，cast `kochikame`、lead 2）也一併補上。
- 重跑流程：`python3 tools/build-smile-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 淑女の夢は万華鏡：こちら葛飾区亀有公園前派出所 ED3 · 奥菜恵

〈淑女の夢は万華鏡〉是 TV 動畫《こちら葛飾区亀有公園前派出所》的第 3 期片尾曲（ED3），由奥菜恵演唱（作詞：森雪之丞、作曲：佐橋俊彦、編曲：岩本正樹），1997 年 5 月 28 日由日本コロムビア發行單曲；音檔 272.47 秒（4:32）。PV 收錄於動畫／こちら葛飾区亀有公園前派出所分類，緊接〈Everybody Can Do!〉之後，播放器曲號 81。

- 歌詞原文與繁體中文翻譯在 `assets/ref/lady-kaleidoscope/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/lady-kaleidoscope.json`，日中雙語字幕在 `subtitles/lady-kaleidoscope.srt`，共 31 句。日文原文依使用者提供歌詞與實際演唱排成 31 行（含結尾重複的副歌四行），並保留官方讀音標註 `淑女(レディー)`。
- 對時：faster-whisper large-v3-turbo 取詞級時間（`.zwork/lady-kaleidoscope/asr.json`），再以 `tools/align-lyrics.py` 的 Levenshtein 對齊把 31 行歌詞對到 ASR 詞序列，逐字錨點依詞級時間推導；`淑女(レディー)` 的填色依實際唱出的「レデ／ィー」切分，副歌「ごめんネ」的長音與第二段「たぶん迷うわ…私」的換氣停頓依 ASR 時間保留。重建指令為 `python3 tools/build-lady-kaleidoscope-subtitles.py`（錨點寫在腳本內）。0–21.86 秒前奏、96.14–103.06／177.64–198.16 秒間奏、244.14–272.47 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用《こちら葛飾区亀有公園前派出所》的 `kochikame` 第 0–3 位（両津勘吉・中川圭一・秋本・カトリーヌ・麗子・大原大次郎，`intact: true`），主唱設為索引 2 的秋本・カトリーヌ・麗子，名牌用官方日文寫法。播放器封面使用 1997 年單曲封面 `assets/ref/lady-kaleidoscope/cover.jpg`（両津勘吉、中川圭一與秋本麗子三人）。
- 播放清單：`pv.js` 新增 `ARTS.ladyKaleidoscope`（單曲封面上三位角色臉部座標 `[[187, 122], [55, 125], [120, 212]]`）、`THEMES.ladyKaleidoscope`（萬華鏡般轉動的洋紅、靛紫與土耳其藍，配金色星芒，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `lady-kaleidoscope`，本機 MP3，cast `kochikame`、lead 2）也一併補上。分類為動畫／こちら葛飾区亀有公園前派出所，`kicker` 為 `ED3`。
- 重跑流程：`python3 tools/build-lady-kaleidoscope-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 渚の女王様：こちら葛飾区亀有公園前派出所 OP · 8cm lover 〜男性 VOCAL〜

〈渚の女王様〉是 TV 動畫《こちら葛飾区亀有公園前派出所》第 1–12 話的片頭曲（電視播出時 credits 記為「夏が来た!」），由爆風スランプ的パッパラー河合與サンプラザ中野くん組成的覆面組合「8cm lover 〜男性 VOCAL〜」（主唱名義「女王様」）演唱，作詞 S中野、編曲 西脇辰弥，1996 年 7 月 8 日由 SONY 發行單曲（SRDL-4251）；音檔 247.90 秒（4:08）。PV 收錄於歌手／8cm lover 〜男性 VOCAL〜分類，排在曲庫末尾。

- 歌詞原文與繁體中文翻譯在 `assets/ref/nagisa/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/nagisa.json`，日中雙語字幕在 `subtitles/nagisa.srt`，共 61 句。使用者提供的完整歌詞共 95 行；這個 4:08 的單曲版音檔省略了「あの真夏の日のまぶしさ…WANT YOU!」整段與第一次的「美しい娘が貝を採っている…とりつかれちゃう～」（原歌詞第 27–60 行），直接從「美しい娘が貝を見せている」接續，因此歌詞檔與歌詞卡只放音檔實際唱出的 61 行（原第 1–26 行與第 61–95 行），原文與翻譯照使用者提供內容保留；結尾 240 秒後的「ご視聴ありがとうございました」是口白，不列歌詞卡。
- 對時：Demucs 分離人聲後，以 faster-whisper large-v3／large-v3-turbo（word_timestamps）取得整首與分段時間，再以 whisper.cpp（large-v3-turbo DTW token 時間，30 秒視窗、15 秒步進）取得逐音節時間交叉檢查，並以人聲 RMS 包絡與 librosa onset 峰值定出句間換氣、間奏與短促應答句（「来たね来たよ…」「ぷるぷる…」「あなたも見たね」×4 等）。重建指令為 `python3 tools/build-nagisa-subtitles.py`（錨點寫在腳本內）。0–9.26 秒前奏、69.23–78.90／123.60–128.80／175.20–182.39 秒間奏、240 秒後尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：使用《こちら葛飾区亀有公園前派出所》官方網站（https://kochikame-anime.com/）角色頁的全部四位透明全身立繪（`assets/ref/nagisa/src/raw-01..04.png`：両津勘吉、中川圭一、秋本・カトリーヌ・麗子、大原大次郎），四張都是已擺好姿勢的完整立繪（`intact: true`）。`python3 tools/cutout-kochikame.py` 裁切輸出 `assets/ref/cast/kochikame-0..3.png`、追加 96×96 頭像到 `portraits.webp`（索引 1056–1059）、合成 1920×1080 盛夏海灘主視覺 `assets/ref/nagisa/group.png` 與播放器封面 `assets/ref/nagisa/cover.jpg`（晴空、艷陽、海平線、浪花、沙灘與遮陽傘）。主唱預設為索引 0 的両津勘吉，名牌用官方日文寫法。
- 播放清單：`pv.js` 新增 `ARTS.nagisa`（臉部座標 `[[200, 270], [698, 253], [1127, 243], [1617, 303]]`）、`THEMES.nagisa`（盛夏晴空、碧海、沙灘與太陽金，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `nagisa-no-joousama`，本機 MP3，cast `kochikame`、lead 0）也一併補上。分類為歌手／8cm lover 〜男性 VOCAL〜，`kicker` 為 `OP`，`series`／`tv` 記為 `こちら葛飾区亀有公園前派出所`。
- 重跑流程：`python3 tools/cutout-kochikame.py` → `python3 tools/build-nagisa-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### ナイスな心意気：こちら葛飾区亀有公園前派出所 ED9 · 嵐

〈ナイスな心意気〉是 TV 動畫《こちら葛飾区亀有公園前派出所》的第 9 首片尾曲（ED9），由嵐演唱（作詞：戸沢暢美、作曲：飯田建彦、編曲：石塚知生），2002 年 4 月 17 日發行單曲；音檔 238.00 秒（3:58）。PV 收錄於動畫／こちら葛飾区亀有公園前派出所分類，緊接〈ジュゲム（こち亀バージョン）〉之後，播放器曲號 85。

- 歌詞原文與繁體中文翻譯在 `assets/ref/naisu-na-kokoroiki/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/naisu-na-kokoroiki.json`，日中雙語字幕在 `subtitles/naisu-na-kokoroiki.srt`，共 44 句。日文原文依官方歌詞校正使用者貼文（三次「Baby Do You Know Me」、和聲「(oh lucky boy)」與語氣詞「uuhu」），不列前奏與尾奏的「な、な、な」和聲。
- 對時：faster-whisper large-v3-turbo 取詞級時間（`.zwork/naisu-na-kokoroiki/asr.json`），再以 `tools/align-lyrics.py` 的 Levenshtein 對齊把 44 行歌詞對到 ASR 詞序列，補齊未對上的字並依實際起音校回句首；「ルックス」「たぶん」「すべて」「運」等漢字讀音、和聲「oh lucky boy」「yeah」「uuhu」與長音依分段重轉錄校正。重建指令為 `python3 tools/build-naisu-na-kokoroiki-subtitles.py`（錨點寫在腳本內）。0–15.70 秒前奏、73.00–81.68／138.94–171.46 秒間奏、215.54–238.00 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用《こちら葛飾区亀有公園前派出所》四位巡查的整張立繪（`assets/ref/cast/cast.json` 的 `kochikame` 第 0–3 位，`intact: true`），主唱設為索引 0 的両津勘吉，名牌用官方日文寫法。PV 舞台與播放器封面使用夏日海灘合圖 `assets/ref/naisu-na-kokoroiki/group.png`／`cover.jpg`。
- 播放清單：`pv.js` 新增 `ARTS.naisuNaKokoroiki`（主視覺上四位角色臉部座標 `[[200, 270], [698, 253], [1127, 243], [1617, 303]]`）、`THEMES.naisuNaKokoroiki`（盛夏晴空、檸檬黃與朱橙，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `naisu-na-kokoroiki`，本機 MP3，cast `kochikame`、lead 0）也一併補上。分類為動畫／こちら葛飾区亀有公園前派出所，`kicker` 為 `ED9`。
- 重跑流程：`python3 tools/build-naisu-na-kokoroiki-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### ダイヤモンドハッピー：蓮ノ空女学院スクールアイドルクラブ × アイカツ！コラボ

〈ダイヤモンドハッピー〉原是 TV 動畫《アイカツ！》第 2 期片頭曲（第 26 話起），由わか・ふうり・すなお from STAR☆ANIS 演唱（作詞：畑亜貴、作曲：石濱翔（MONACA））；此版本為《蓮ノ空女学院スクールアイドルクラブ》×《アイカツ！》合作企劃的翻唱，由乙宗 梢、夕霧 綴理、藤島 慈演唱，音檔 274.02 秒（4:34）。PV 收錄於遊戲／蓮ノ空女学院スクールアイドルクラブ分類，排在〈ジューク・イン・ザ・ボックス！〉之後，播放器曲號 323。

- 歌詞原文與繁體中文翻譯在 `assets/ref/diamond-happy/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/diamond-happy.json`，日中雙語字幕在 `subtitles/diamond-happy.srt`，共 46 句。日文原文依使用者貼文與官方讀音標註排成 46 行（保留 `幻想(ファンタジー)`），中文翻譯沿用並潤飾。
- 對時：faster-whisper large-v3-turbo 取詞級時間（`.zwork/diamond-happy/asr.json`），再以 `tools/align-lyrics.py` 的 Levenshtein 對齊把 46 行歌詞對到 ASR 詞序列；句首、「Ah!」與和聲「wow wow wow yeah!」「Go go Let's go!」「Chance with happy」「Chance for you」依分段重轉錄、側聲道（L−R）和聲包絡與中央聲道校正。重建指令為 `python3 tools/build-diamond-happy-subtitles.py`（錨點寫在腳本內）。0–1.62 秒前奏、78.00–88.28／166.60–185.54 秒間奏、232.44–274.02 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用 `assets/ref/cast/cast.json` 的 `hasunosora` 第 1 位乙宗梢、第 4 位夕霧綴理、第 7 位藤島慈（皆為 `intact: true` 的整張官方立繪），主唱設為索引 0 的乙宗梢，名牌用官方日文寫法（乙宗梢、夕霧綴理、藤島慈）。PV 舞台與播放器封面使用官方影片封面 `assets/ref/diamond-happy/cover.jpg`（粉紅邊框、三人偶像服與曲名標準字），臉部座標 `[[640, 205], [180, 290], [1010, 280]]`（依 cast 順序：乙宗梢、夕霧綴理、藤島慈）。
- 播放清單：`pv.js` 新增 `ARTS.diamondHappy`、`THEMES.diamondHappy`（粉紅偶像舞台、薄荷綠與檸檬金，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `diamond-happy`，本機 MP3，cast `diamondHappy`、lead 0）與 `dance-sprites.js` 的 `diamondHappy`（`hasunosora` 索引 `[1, 4, 7]`）也一併補上。分類為遊戲／蓮ノ空女学院スクールアイドルクラブ，`kicker` 為 `カバー`。
- 重跑流程：`python3 tools/build-diamond-happy-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 常夏☆サンシャイン：みらくらぱーく！ カバー · 蓮ノ空女学院スクールアイドルクラブ

〈常夏☆サンシャイン〉原是《ラブライブ！スーパースター!!》Liella!（澁谷かのん、唐 可可、嵐 千砂都、平安名すみれ）的單曲主打曲（作詞：宮嶋淳子、作曲：EFFY）；此版本為《ラブライブ！蓮ノ空女学院スクールアイドルクラブ》みらくらぱーく！（大沢瑠璃乃、藤島慈、安養寺姫芽）的「歌ってみた」翻唱，音檔 122.13 秒（2:02 短版，唱到第一次副歌結束，最後 121 秒的口白「ご視聴ありがとうございました」不列歌詞卡）。PV 收錄於遊戲／蓮ノ空女学院スクールアイドルクラブ分類，排在〈ダイヤモンドハッピー〉之後，播放器曲號 324。

- 歌詞原文與繁體中文翻譯在 `assets/ref/manatsu-sunshine/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/manatsu-sunshine.json`，日中雙語字幕在 `subtitles/manatsu-sunshine.srt`，共 18 句（短版只唱到第一次副歌「感じてフォーリン・ライブ」）。日文原文依使用者貼文；`☆`、`&`、`・`、全角空格與標點不計入填色字。
- 對時：Demucs 分離人聲（`.zwork/manatsu-sunshine/demucs/htdemucs/manatsu-sunshine/vocals.wav`），faster-whisper large-v3-turbo 取詞級時間（`.zwork/manatsu-sunshine/asr-vocals.json`）；ASR 聽錯的「パッションなYou&Me」「Shake it up」「常夏」「Kiss」「いっぱい」「フォーリン・ライブ」依實際音節與人聲能量重排，人聲 0.80 秒才進歌、第 2 句「くれた」長音持續到 16.95 秒、第 17 句 85.90 秒起音皆依人聲包絡校正。重建指令為 `python3 tools/build-manatsu-sunshine-subtitles.py`（錨點寫在腳本內）。0–0.80 秒前奏、16.95–28.66 秒間奏、65.30–66.42 秒過門、94.46–122.13 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用 `assets/ref/cast/cast.json` 的 `hasunosora` 第 6 位大沢瑠璃乃、第 7 位藤島慈、第 8 位安養寺姫芽（皆為 `intact: true` 的整張官方立繪），主唱設為索引 0 的大沢瑠璃乃，名牌用官方日文寫法。PV 舞台使用 `tools/build-manatsu-sunshine-art.py` 以三位全身立繪合成的盛夏海灘主視覺 `assets/ref/manatsu-sunshine/group.png`（臉部座標依 cast 順序 `[[864, 336], [1603, 339], [304, 344]]`）；播放器封面 `assets/ref/manatsu-sunshine/cover.jpg` 取自使用者提供的官方影片截圖（裁去底部播放列）。
- 播放清單：`pv.js` 新增 `ARTS.manatsuSunshine`、`THEMES.manatsuSunshine`（盛夏晴空、碧海與沙灘的亮藍金黃，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `manatsu-sunshine`，本機 MP3，cast `mirapa`、lead 0，沿用 `dance-sprites.js` 既有的 `mirapa` 精靈）。分類為遊戲／蓮ノ空女学院スクールアイドルクラブ，`kicker` 為 `カバー`。
- 重跑流程：`python3 tools/build-manatsu-sunshine-art.py` → `python3 tools/build-manatsu-sunshine-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 夏色えがおで1,2,Jump!：μ's カバー · 蓮ノ空女学院スクールアイドルクラブ

〈夏色えがおで1,2,Jump!〉原是 μ's 的第 3 張單曲主打曲（作詞：畑亜貴、作曲：奥松誠，2011 年 8 月 24 日 Lantis 發行）；此版本為《蓮ノ空女学院スクールアイドルクラブ》全員翻唱，音檔 285.61 秒（4:46）。PV 收錄於遊戲／蓮ノ空女学院スクールアイドルクラブ分類，排在〈常夏☆サンシャイン〉之後，播放器曲號 325。

- 歌詞原文與繁體中文翻譯在 `assets/ref/natsuiro-egao/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/natsuiro-egao.json`，日中雙語字幕在 `subtitles/natsuiro-egao.srt`，共 55 句。日文原文依使用者貼文；前奏人聲多出一段「Summer wing」回聲，另立一句歌詞卡。括號和聲（「(キラキラキラってまぶしい気分)」「(Summer wing)」等）與主旋律同時唱，併入同一張歌詞卡並以人聲實際起訖平均填色。
- 對時：Demucs 分離人聲（`.zwork/natsuiro-egao/demucs/htdemucs/natsuiro-egao/vocals.wav`），faster-whisper large-v3-turbo 取詞級時間（`.zwork/natsuiro-egao/asr-vocals.json`）；句首依人聲 RMS 校正，和聲句與最後副歌「うなずいてVacation」的銜接以分段重轉錄確認。重建指令為 `python3 tools/build-natsuiro-egao-subtitles.py`（規格寫在腳本內）。0–0.30 秒前奏、4.00–5.95／9.50–14.45／18.10–22.72 秒前奏間隙、100.70–110.24／176.70–199.74 秒間奏、246.12–285.61 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用 `assets/ref/cast/cast.json` 的 `hasunosora` 九位（日野下花帆、乙宗梢、百生吟子、村野さやか、夕霧綴理、徒町小鈴、大沢瑠璃乃、藤島慈、安養寺姫芽，皆為 `intact: true` 的整張官方立繪），主唱設為索引 0 的日野下花帆，名牌用官方日文寫法。PV 舞台與播放器封面使用盛夏海灘九人合圖 `assets/ref/natsuiro-egao/group.png`（`tools/build-natsuiro-egao-art.py` 合成，前排五人、後排四人）與 `cover.jpg`。
- 播放清單：`pv.js` 新增 `ARTS.natsuiroEgao`（九人臉部座標 `[[1013, 382], [455, 234], [250, 384], [717, 235], [1189, 219], [1495, 249], [524, 434], [1328, 389], [1613, 427]]`）、`THEMES.natsuiroEgao`（盛夏晴空、碧海沙灘與夏色粉黃，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `natsuiro-egao`，本機 MP3，cast `hasunosora`、lead 0）也一併補上。分類為遊戲／蓮ノ空女学院スクールアイドルクラブ，`kicker` 為 `カバー`。
- 重跑流程：`python3 tools/build-natsuiro-egao-art.py` → `python3 tools/build-natsuiro-egao-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 僕らのLIVE 君とのLIFE：μ's カバー · 蓮ノ空女学院スクールアイドルクラブ

〈僕らのLIVE 君とのLIFE〉原是 μ's 的首張單曲主打曲（作詞：畑亜貴、作曲：田代智一、編曲：高田暁，2010 年 12 月 Lantis 發行）；此版本為《蓮ノ空女学院スクールアイドルクラブ》初期六人（日野下花帆、乙宗梢、村野さやか、夕霧綴理、大沢瑠璃乃、藤島慈）的「全員で歌ってみた」翻唱，音檔 165.42 秒（2:45 短版，只唱第一段主歌與第一次副歌，117.4 秒之後為純伴奏尾奏）。PV 收錄於遊戲／蓮ノ空女学院スクールアイドルクラブ分類，排在〈夏色えがおで1,2,Jump!〉之後，播放器曲號 326。

- 歌詞原文與繁體中文翻譯在 `assets/ref/bokura-no-live/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/bokura-no-live.json`，日中雙語字幕在 `subtitles/bokura-no-live.srt`，共 16 句。使用者貼文為完整版 32 句，此短版音檔只唱前 15 句（「確かな今よりも…」到「ゆずらない瞳がだいすき…」），隔 3.65 秒伴奏後再唱「ダイスキ!」，另立第 16 句歌詞卡；後半 16 句（第二段主歌與第二次副歌）不在此音檔中，不收錄。`O.K.` 的句點、全角空格與標點不計入填色字。
- 對時：Demucs 分離人聲（`.zwork/bokura-no-live/demucs/htdemucs/bokura-no-live/vocals.wav`），faster-whisper large-v3-turbo 取詞級時間（`.zwork/bokura-no-live/asr.json`）；ASR 把句首「確かな」標到 26.98 秒（人聲 28.00 秒才起音）、「大胆に」標到 35.34 秒（36.85 秒起音）等處，依人聲 RMS 包絡的實際起音重寫整句錨點，「望みは大きくね」「背のびだってば」「まぶしいあした…」「全部叶えよう」「そうだよ…」的起訖同樣依包絡修正。重建指令為 `python3 tools/build-bokura-no-live-subtitles.py`（錨點寫在腳本內）。0–28.00 秒前奏、43.35–46.30／54.25–55.15 等句間空隙、117.30–165.42 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用 `assets/ref/cast/cast.json` 的 `hasunosora` 第 0 位日野下花帆、第 1 位乙宗梢、第 3 位村野さやか、第 4 位夕霧綴理、第 6 位大沢瑠璃乃、第 7 位藤島慈（皆為 `intact: true` 的整張官方立繪），主唱設為索引 0 的日野下花帆，名牌用官方日文寫法。PV 舞台使用 `tools/build-bokura-no-live-art.py` 以六位全身立繪合成的春日校園主視覺 `assets/ref/bokura-no-live/group.png`（後排梢、綴理、さやか，前排瑠璃乃、花帆、慈；臉部座標依 cast 順序 `[[1013, 377], [436, 224], [1486, 217], [991, 187], [242, 423], [1598, 393]]`）；播放器封面 `assets/ref/bokura-no-live/cover.jpg` 取自使用者提供的官方影片截圖。
- 播放清單：`pv.js` 新增 `ARTS.bokuraNoLive`、`THEMES.bokuraNoLive`（粉紅、檸檬黃與晴空的春日校園配色，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `bokura-no-live`，本機 MP3，cast `bokuraNoLive`、lead 0）、`LEAD_NAMES.bokuraNoLive` 六人名單，以及 `dance-sprites.js` 的 `SETS.bokuraNoLive`（hasunosora 精靈 `[0, 1, 3, 4, 6, 7]`）。分類為遊戲／蓮ノ空女学院スクールアイドルクラブ，`kicker` 為 `カバー`。
- 重跑流程：`python3 tools/build-bokura-no-live-art.py` → `python3 tools/build-bokura-no-live-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### Welcome!：ゲーマーズCMソング · 乙宗 梢（蓮ノ空女学院スクールアイドルクラブ）

〈Welcome!〉原是 1998 年 GAMERS（ゲーマーズ）電視 CM 曲，由 真田アサミ（でじこ）與 かとうひろこ（ゲーマ）演唱（作詞：コゲどんぼ、作曲・編曲：坂本裕介）；此版本為《蓮ノ空女学院スクールアイドルクラブ》乙宗 梢（CV.花宮初奈）翻唱的「金澤 GAMERS 看板娘」版本（官方 Lyric Video，YouTube `9eGkn0jhS8A`），音檔 270.98 秒（4:31）。PV 收錄於遊戲／蓮ノ空女学院スクールアイドルクラブ分類，排在〈僕らのLIVE 君とのLIFE〉之後，播放器曲號 327（後續新增曲目會再順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/welcome/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/welcome.json`，日中雙語字幕在 `subtitles/welcome.srt`，共 45 句。使用者貼文的「(で)」「(か)」是原唱（でじこ／かとうひろこ）的演唱者標記，歌詞卡不顯示。主歌與三次副歌照使用者貼文排成 30 句；最後一次副歌依實際演唱與官方影片只唱一句「待ってるにょ」，尾聲的「待ってるにょ」應和另立 8 句。
- 172.40–196.64 秒是官方影片的 Q 版「看板娘活動」段落，使用者貼文沒有這段：依影片畫面（`9eGkn0jhS8A` 1080p 逐格核對）補上 7 句「足音パタパタ おそうじピカピカ／夕日はユラユラ 子猫はフワフワ／つまらないこと 気にしないにょ／ミスっちゃっても転んじゃっても／過ぎちゃったこと 振り返らないにょ／失敗しちゃっても恥ずかしくっても／落ち込まないで 戦闘モードにょ」。0–1.00 秒、16.44–30.94 秒為前奏，69.48–73.80／99.72–104.48／142.66–147.02／167.86–172.40／196.64–200.96 秒為間奏，242.35–270.98 秒為尾奏（265 秒的「ご視聴ありがとうございました」是口白，不列歌詞卡）。
- 對時：faster-whisper large-v3-turbo 取詞級時間（`.zwork/welcome/asr.json`，並以帶歌詞提示的分段轉錄校正「にょ」「ドジな」「足音」等誤聽），「Welcome to my house／heart」與尾聲應和以官方影片畫面、人聲包絡與互相關（同一人聲取樣每 4.8 秒重複一輪）核對。重建指令為 `python3 tools/build-welcome-subtitles.py`（錨點寫在腳本內）。歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物：沿用 `assets/ref/cast/cast.json` 的 `hasunosora` 索引 1 乙宗 梢（`intact: true` 的整張官方立繪），單人卡司、主唱索引 0，名牌用官方日文寫法。PV 舞台與播放器封面使用官方 Lyric Video 主視覺 `assets/ref/welcome/cover.jpg`（橘色圍裙、書架與 Welcome! 標誌）。
- 播放清單：`pv.js` 新增 `ARTS.welcome`（主視覺臉部座標 `[[552, 148]]`）、`THEMES.welcome`（GAMERS 書店的薰衣草紫、薄荷綠、檸檬黃與圍裙橘，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `welcome`，本機 MP3，cast `welcome`、lead 0）、`LEAD_NAMES.welcome` 與 `dance-sprites.js` 的 `SETS.welcome`（`hasunosora` 索引 1 單人）也一併補上。分類為遊戲／蓮ノ空女学院スクールアイドルクラブ，`kicker` 為 `ゲーマーズCMソング`。
- 重跑流程：`python3 tools/build-welcome-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 浅草Guilty Girlの歌：いきづらい部！ 高橋ポルカ 1st Solo Single（イキヅライブ！ LOVELIVE! BLUEBIRD）

〈浅草Guilty Girlの歌〉是《イキヅライブ！ LOVELIVE! BLUEBIRD》（いきづらい部！）高橋ポルカ（CV.綾咲穂音）的個人單曲，作詞：公野櫻子、作曲・編曲：田村優太，2025 年 8 月 27 日發行，官方 Lyric Video 為 YouTube `04t_L8Okvbg`；音檔 224.55 秒（3:44），以使用者提供的原檔存 `audio/asakusa-guilty-girl.mp3`。PV 收錄於動畫／イキヅライブ！ LOVELIVE! BLUEBIRD 分類，排在既有曲目之後（新增曲目會順移曲號）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/asakusa-guilty-girl/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/asakusa-guilty-girl.json`，日中雙語字幕在 `subtitles/asakusa-guilty-girl.srt`，共 29 句，與歌ネット（song 378007）官方歌詞逐字一致。`宿題(ゾンビ)`、`テスト(お化け)` 以讀音標註呈現（主詞填色、讀音小字在上）；`忘れ物(魑魅魍魎)` 的讀音是漢字，播放器不當讀音標註，歌詞卡顯示為「忘れ物魑魅魍魎」並逐字填色。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示）取詞級時間（`.zwork/asakusa/asr.json`），重建指令為 `python3 tools/build-asakusa-guilty-girl-subtitles.py`（錨點寫在腳本內）；ASR 聽錯處依實際演唱修正（ぎゅっとずっと、損した、晴天、暗転、千円ぽっきり得だね）。0–24.24 秒開場不列歌詞卡：2.86–13.42 秒是高橋ポルカ的自我介紹口白（「はじめまして 私 高橋ポルカ 数学が大の苦手…」），15.66–21.66 秒是「よいしょ そりそりそりそり よいしょ」的吆喝；73.14–84.14／133.54–154.32 秒間奏、161.34–164.84 秒過門、205.92–224.55 秒尾奏（イエーイ／よいしょ／それそれそれそれ 等應和口號）也不列卡。歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：沿用 `assets/ref/cast/cast.json` 的 `ikizurai` 第 0 位高橋ポルカ（`intact: true` 的官方全身立繪，來源為官方角色頁 `img/character/01_polka.png`），單人卡司、主唱索引 0，名牌用官方日文「高橋ポルカ」。`tools/build-asakusa-guilty-girl-art.py` 以官方立繪合成 1920×1080 主視覺 `assets/ref/asakusa-guilty-girl/group.png`：歌詞影片縮圖的檸檬黃斜紋與青綠白格紋邊、水玉點點、金色紙吹雪、淺草雷門燈籠與五重塔剪影（臉部座標 `[[1003, 214]]`）；播放器封面 `assets/ref/asakusa-guilty-girl/cover.jpg` 取自官方 Lyric Video 縮圖。
- 播放清單：`pv.js` 新增 `ARTS.asakusaGuiltyGirl`、`THEMES.asakusaGuiltyGirl`（檸檬黃斜紋、青綠水玉與淺草朱紅，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `asakusa-guilty-girl`，本機 MP3，cast `asakusaGuiltyGirl`、lead 0）、`LEAD_NAMES.asakusaGuiltyGirl` 與 `dance-sprites.js` 的 `SETS.asakusaGuiltyGirl`（`ikizurai` 索引 0 單人）。`lyric-text.js`／`pv.js`／`v2.html` 的讀音標註規則新增「片假名主詞＋平假名起頭的讀音」（`テスト(お化け)`），不影響其他歌曲的解析。
- 重跑流程：`python3 tools/build-asakusa-guilty-girl-art.py` → `python3 tools/build-asakusa-guilty-girl-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### Dou-Da？ DOING！：いきづらい部！ 2nd Single（イキヅライブ！ LOVELIVE! BLUEBIRD）

〈Dou-Da？ DOING！〉是《イキヅライブ！ LOVELIVE! BLUEBIRD》（いきづらい部！）第二張單曲《Dou-Da? DOING! / REGAIN AGAIN LLLLOVE》主打歌，作詞：畑亜貴、作曲・編曲：光増ハジメ（FirstCall），2026 年 6 月 10 日發行，官方動畫 MV 為 YouTube `1rh28c5sVZ4`（6:29）；音檔 229.07 秒（3:49），以使用者提供的原檔存 `audio/dou-da-doing.mp3`。PV 收錄於動畫／イキヅライブ！ LOVELIVE! BLUEBIRD 分類，排在曲庫末尾（曲號 356，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/dou-da-doing/lyrics-ja.txt`／`lyrics-zh.txt`（各 57 句），逐字填色時間軸在 `assets/ref/timings/dou-da-doing.json`，日中雙語字幕在 `subtitles/dou-da-doing.srt`，重建指令為 `python3 tools/build-dou-da-doing-subtitles.py`（錨點寫在腳本內）。`Lan lan lan(わくわく)`、`Dan dan dan(きらきら)` 的括號和聲依播放器的讀音規則不列入填色字。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo 取詞級時間（`.zwork/dou-da-doing/asr-vocals.json`、`asr-full.json`），再依人聲能量包絡修正 ASR 漏聽或誤聽的段落（失敗Time＝経験Time、Dou-Da？ どうだ？ All right！！、実験Piece→冒険Piece、エールは空へ Dan dan dan、Keep Dou-Da？ DOING！、それ以上にね）。0–3.48 秒前奏、19.20–26.30／96.45–103.35 秒間奏、222.40–229.07 秒尾奏不列歌詞卡；第一段副歌後的「Dou-Da？ DOING！」單獨落在 93.45–96.45 秒。歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：`assets/ref/cast/cast.json` 新增 `ikizurai` 群十位（高橋ポルカ・麻布麻衣・五桐 玲・駒形花火・金澤奇跡・調布のりこ・春宮ゆくり・此花輝夜・山田真緑・佐々木翔音，`intact: true` 的官方全身立繪，來源為官方角色頁 `img/character/01_polka.png` … `10_shion.png`，原圖存 `assets/ref/ikizurai/src/`）。`tools/cutout-ikizurai.py` 切出 `assets/ref/cast/ikizurai-0..9.png`、追加 `portraits.webp` 頭像 1060–1069，並合成 1920×1080 主視覺 `assets/ref/dou-da-doing/group.png`（藍天、白雲、金色拱框與二階舞台，高橋ポルカ置於下排中央，臉部座標依 cast 順序 `[[984,608],[244,611],[577,132],[587,606],[1333,607],[1675,130],[239,119],[947,142],[1685,578],[1317,106]]`）；播放器封面 `assets/ref/dou-da-doing/cover.jpg` 取自官方 MV 縮圖。`cast.html` 圖鑑新增「イキヅライブ！ LOVELIVE! BLUEBIRD · いきづらい部！」分組。
- 播放清單：`pv.js` 新增 `ARTS.douDaDoing`、`THEMES.douDaDoing`（湛藍晴空、金色拱框舞台與粉黃彩紙，粒子 `spark`）與 `SONGS` 一條（lead 0、kicker 2nd Single）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `dou-da-doing`，本機 MP3，cast `douDaDoing`、lead 0）、`LEAD_NAMES.douDaDoing` 與 `dance-sprites.js` 的 `SETS.douDaDoing`（`ikizurai` 索引 0–9 十人）。
- 重跑流程：`python3 tools/cutout-ikizurai.py` → `python3 tools/build-dou-da-doing-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 恋するフォーチュンクッキー：いきづらい部！ カバー（イキヅライブ！ LOVELIVE! BLUEBIRD）

〈恋するフォーチュンクッキー〉是 AKB48 2013 年 8 月 21 日發行的第 32 張單曲，作詞：秋元康、作曲：島崎貴光、編曲：増田武史；本曲由いきづらい部！的 CHAKI！ 翻唱（高橋ポルカ、麻布麻衣、五桐 玲、駒形花火），音檔 284.07 秒（4:44），以使用者提供的原檔存 `audio/koi-suru-fortune-cookie.mp3`。PV 收錄於動畫／イキヅライブ！ LOVELIVE! BLUEBIRD 分類，排在曲庫末尾（曲號 358，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/koi-suru-fortune-cookie/lyrics-ja.txt`／`lyrics-zh.txt`（各 57 句），逐字填色時間軸在 `assets/ref/timings/koi-suru-fortune-cookie.json`，日中雙語字幕在 `subtitles/koi-suru-fortune-cookie.srt`，重建指令為 `python3 tools/build-koi-suru-fortune-cookie-subtitles.py`（錨點寫在腳本內）。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示、分段辨識）取詞級時間（`.zwork/koi-suru-fortune-cookie/asr-vocals.json`、`jobs.json`），再依人聲能量包絡（0.02 秒框）修正行首；「Yeah!」「Hey!」連續應和逐次定位（如第 22 句 104.10–108.46 秒、第 42 句 192.60–196.98 秒、第 54 句 251.62–255.94 秒）。0–24.18 秒前奏（16.56–19.86 秒的「ご視聴ありがとうございました」為口白）、122.80–128.44 秒間奏、211.28–223.10 秒間奏（217.3–220.5 秒口白）、269.05–284.07 秒尾奏（279.2–280.8 秒口白）不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：使用 `assets/ref/cast/cast.json` 的 `ikizurai` 第 0–3 位（高橋ポルカ、麻布麻衣、五桐 玲、駒形花火，`intact: true` 的官方全身立繪），主唱索引 0（高橋ポルカ置中偏左）。`tools/build-koi-suru-fortune-cookie-art.py` 合成 1920×1080 主視覺 `assets/ref/koi-suru-fortune-cookie/group.png`：粉紅→檸檬黃→薄荷綠晴空、32 道放射光芒、彩帶圓點、手繪幸運餅乾與愛心、白色舞台地板與紙吹雪（臉部座標 `[[839, 309], [1232, 305], [259, 333], [1627, 310]]`）；播放器封面 `assets/ref/koi-suru-fortune-cookie/cover.jpg` 取自使用者提供的封面截圖。
- 播放清單：`pv.js` 新增 `ARTS.koiSuruFortuneCookie`、`THEMES.koiSuruFortuneCookie`（粉紅晴空、檸檬黃與薄荷綠，粒子 `spark`）與 `SONGS` 一條（lead 0、kicker カバー）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `koi-suru-fortune-cookie`，本機 MP3，cast `koiSuruFortuneCookie`、lead 0）、`LEAD_NAMES.koiSuruFortuneCookie` 與 `dance-sprites.js` 的 `SETS.koiSuruFortuneCookie`（`ikizurai` 索引 0–3 四人）。
- 重跑流程：`python3 tools/build-koi-suru-fortune-cookie-art.py` → `python3 tools/build-koi-suru-fortune-cookie-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 君じゃなきゃダメみたい：Plumina（いきづらい部！）カバー（イキヅライブ！ LOVELIVE! BLUEBIRD）

〈君じゃなきゃダメみたい〉是オーイシマサヨシ（大石昌良）2014 年為 TV 動畫《月刊少女野崎くん》演唱的 OP，由いきづらい部！的三人小隊 Plumina（春宮ゆくり、此花輝夜、山田真緑）翻唱，編曲：牧野太洋，官方 Lyric Video 為 YouTube `2ETR6ohPveg`；音檔 231.05 秒（3:51），以使用者提供的原檔存 `audio/kimi-ja-nakya-dame-mitai.mp3`。PV 收錄於動畫／イキヅライブ！ LOVELIVE! BLUEBIRD 分類，排在曲庫末尾（曲號 357，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/kimi-ja-nakya/lyrics-ja.txt`／`lyrics-zh.txt`（各 38 句），逐字填色時間軸在 `assets/ref/timings/kimi-ja-nakya.json`，日中雙語字幕在 `subtitles/kimi-ja-nakya.srt`，重建指令為 `python3 tools/build-kimi-ja-nakya-subtitles.py`（錨點寫在腳本內）。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示）取詞級時間（`.zwork/kimi-ja-nakya/asr.json`、`probe.py`、`probe2.py`），括號中的應和「(君じゃなきゃダメみたい)」「(君じゃなきゃ意味がない)」緊接主句之後；第 14 句的「oh」、第 25 句 154.40–157.80 秒的長音「Ah」、第 31 句「そう」在 179.65–180.25 秒後休止到 182.42 秒，以及第 38 句結尾的「hoo」都依人聲能量包絡定位。0–14.74 秒前奏、74.00–80.62 秒間奏、140.45–154.40 秒間奏、158.40–161.42 秒過門、212.50–216.98 秒休止、219.90–231.05 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：沿用 `assets/ref/cast/cast.json` 的 `ikizurai` 第 6–8 位（春宮ゆくり、此花輝夜、山田真緑，`intact: true` 的官方全身立繪），主唱索引 1（此花輝夜置中）。`tools/build-kimi-ja-nakya-art.py` 合成 1920×1080 主視覺 `assets/ref/kimi-ja-nakya/group.png`：水藍白格紋、斜向白色緞帶與成員名（YUKURI／AURORA／MIDORI）、粉彩「会いたい」對話泡泡與亮藍圓角外框（臉部座標 `[[468, 314], [934, 293], [1460, 280]]`）；播放器封面 `assets/ref/kimi-ja-nakya/cover.jpg` 取自官方 Lyric Video 縮圖置中裁切。
- 播放清單：`pv.js` 新增 `ARTS.kimiJaNakya`、`THEMES.kimiJaNakya`（水藍晴空、粉彩粉紅泡泡與檸檬黃，粒子 `spark`）與 `SONGS` 一條（lead 1、kicker カバー）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `kimi-ja-nakya`，本機 MP3，cast `plumina`、lead 1）、`LEAD_NAMES.plumina` 與 `dance-sprites.js` 的 `SETS.plumina`（`ikizurai` 索引 6–8 三人）。
- 重跑流程：`python3 tools/build-kimi-ja-nakya-art.py` → `python3 tools/build-kimi-ja-nakya-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 大胆! Party time!：Plumina（いきづらい部！）ユニット曲（イキヅライブ！ LOVELIVE! BLUEBIRD）

〈大胆! Party time!〉是《イキヅライブ！ LOVELIVE! BLUEBIRD》（いきづらい部！）的三人小隊 Plumina（春宮ゆくり、此花輝夜、山田真緑）原創曲，作詞・作曲：佐野仁美，編曲：中村純一，2026 年 3 月 15 日數位發行（Lantis，品番 LZC-3437），官方 Lyric Video 縮圖為「Plumina from いきづらい部！『Daitan Party Time』リリックビデオ」；音檔 257.68 秒（4:18），以使用者提供的原檔存 `audio/daitan-party-time.mp3`。PV 收錄於動畫／イキヅライブ！ LOVELIVE! BLUEBIRD 分類，排在曲庫末尾（曲號 359，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/daitan-party-time/lyrics-ja.txt`／`lyrics-zh.txt`（各 78 句），逐字填色時間軸在 `assets/ref/timings/daitan-party-time.json`，日中雙語字幕在 `subtitles/daitan-party-time.srt`，重建指令為 `python3 tools/build-daitan-party-time-subtitles.py`（錨點寫在腳本內）。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示）取詞級時間（`.zwork/daitan-party-time/asr-vocals.json`、`asr-full.json`），括號中的應和（(Yeah)、(足るわけない!)、(キミといたい!)、(my love!)、(Hey!)、(hey!)、(Fu!)、(one more time!)）依人聲能量包絡接在主句之後。0–2.76 秒前奏、5.2–11.9 秒純器樂 hook、21.9–24.7／68.0–69.46／180.04–184.66 秒間奏、220.2–221.22 秒休止、253.4–257.68 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：沿用 `assets/ref/cast/cast.json` 的 `ikizurai` 第 6–8 位（春宮ゆくり、此花輝夜、山田真緑，`intact: true` 的官方全身立繪），主唱索引 1（此花輝夜置中）。`tools/build-daitan-party-time-art.py` 合成 1920×1080 主視覺 `assets/ref/daitan-party-time/group.png`：官方歌詞影片縮圖的亮藍圓角外框、粉紅／檸檬黃／薄荷綠斜紋、水玉圓點、三角旗、氣球與紙吹雪，三人由左至右為山田真緑、此花輝夜、春宮ゆくり（臉部座標依 cast 順序 `[[1578, 294], [934, 308], [351, 226]]`）；播放器封面 `assets/ref/daitan-party-time/cover.jpg` 取自官方 Lyric Video 縮圖。
- 播放清單：`pv.js` 新增 `ARTS.daitanPartyTime`、`THEMES.daitanPartyTime`（亮藍外框、粉紅與檸檬黃斜紋、薄荷綠水玉，粒子 `spark`）與 `SONGS` 一條（lead 1、kicker ユニット曲）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `daitan-party-time`，本機 MP3，cast `plumina`、lead 1），沿用既有的 `LEAD_NAMES.plumina` 與 `dance-sprites.js` 的 `SETS.plumina`（`ikizurai` 索引 6–8 三人）。
- 重跑流程：`python3 tools/build-daitan-party-time-art.py` → `python3 tools/build-daitan-party-time-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### REGAIN AGAIN LLLLOVE：いきづらい部！ 2nd Single（イキヅライブ！ LOVELIVE! BLUEBIRD）

〈REGAIN AGAIN LLLLOVE〉是《イキヅライブ！ LOVELIVE! BLUEBIRD》（いきづらい部！）第二張單曲《Dou-Da? DOING! / REGAIN AGAIN LLLLOVE》的另一首主打歌，歌：いきづらい部！、作詞：畑亜貴、作曲・編曲：佐々倉有吾，官方 Lyric Video 為 YouTube `UfPLXW8cpT8`（4:58）；音檔 109.85 秒（1:50），以使用者提供的試聽動畫音檔（YouTube `cGHHadk6bP0`）存 `audio/regain-again.mp3`。PV 收錄於動畫／イキヅライブ！ LOVELIVE! BLUEBIRD 分類，排在曲庫末尾（曲號 360，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/regain-again/lyrics-ja.txt`／`lyrics-zh.txt`（各 34 句，對應試聽版實際唱到的段落），逐字填色時間軸在 `assets/ref/timings/regain-again.json`，日中雙語字幕在 `subtitles/regain-again.srt`，重建指令為 `python3 tools/build-regain-again-subtitles.py`（錨點寫在腳本內）。
- 對時：試聽版是重新編曲的 1:49.85 版本，前奏、尾奏與完整 Lyric Video 不同，因此全部時間以 `audio/regain-again.mp3` 本身為準。Demucs 分離人聲後以 faster-whisper large-v3-turbo／large-v3（帶歌詞提示）取詞級時間（`.zwork/regain-again/asr*.json`），ASR 誤聽的英文與擬聲詞（Wow wow lost love なんで?、l-l-l-love、hoo、go!）依人聲能量包絡與頻譜通量起始點修正；0–0.68 秒前奏、2.40–7.84 秒無歌詞人聲和聲、21.00–21.30 秒換氣、62.1–62.5 秒換氣與 109.16–109.85 秒尾奏不列歌詞卡。第一段與尾段副歌（7.84–21.00 秒、96.00–109.16 秒）旋律相同，逐句對齊同一組字。歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：沿用 `assets/ref/cast/cast.json` 的 `ikizurai` 0–9（高橋ポルカ、麻布麻衣、五桐 玲、駒形花火、金澤奇跡、調布のりこ、春宮ゆくり、此花輝夜、山田真緑、佐々木翔音，`intact: true` 的官方全身立繪），十人卡司、主唱索引 0。`tools/build-regain-again-art.py` 合成 1920×1080 主視覺 `assets/ref/regain-again/group.png`：靛紫到洋紅霓虹漸層、發光愛心、放射光芒、青粉雙色光框與兩排成員（臉部座標 `[[340, 295], [667, 272], [931, 245], [1259, 265], [1620, 269], [165, 380], [595, 369], [937, 381], [1332, 326], [1717, 339]]`）；播放器封面 `assets/ref/regain-again/cover.jpg` 取自官方 Lyric Video 縮圖。
- 播放清單：`pv.js` 新增 `ARTS.regainAgain`、`THEMES.regainAgain`（霓虹靛紫夜空、洋紅與青色光框，粒子 `spark`）與 `SONGS` 一條（lead 0、kicker 2nd Single）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `regain-again`，本機 MP3，cast `regainAgain`、lead 0）、`LEAD_NAMES.regainAgain` 與 `dance-sprites.js` 的 `SETS.regainAgain`（`ikizurai` 索引 0–9 十人）。
- 重跑流程：`python3 tools/build-regain-again-art.py` → `python3 tools/build-regain-again-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### Silent Stella：SH1ON from いきづらい部！（佐々木翔音）ソロ曲（イキヅライブ！ LOVELIVE! BLUEBIRD）

〈Silent Stella〉是《イキヅライブ！ LOVELIVE! BLUEBIRD》（いきづらい部！）中 SH1ON（佐々木翔音，CV.涼ノ瀬葵音）的個人曲，作詞：吸血亭 賛美，作曲・編曲：Yuta Sakai，2026 年 3 月 15 日數位發行（Lantis，品番 LZC-3439），官方 Lyric Video 為 YouTube `S0qI04wA4Is`（「SH1ON from いきづらい部！『Silent Stella』リリックビデオ」）；音檔 214.61 秒（3:35），以使用者提供的原檔存 `audio/silent-stella.mp3`。PV 收錄於動畫／イキヅライブ！ LOVELIVE! BLUEBIRD 分類，排在曲庫末尾（曲號 361，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/silent-stella/lyrics-ja.txt`／`lyrics-zh.txt`（各 56 句），逐字填色時間軸在 `assets/ref/timings/silent-stella.json`，日中雙語字幕在 `subtitles/silent-stella.srt`，重建指令為 `python3 tools/build-silent-stella-subtitles.py`（錨點寫在腳本內）。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示）取詞級時間（`.zwork/silent-stella/prompted.json`、`asr.json`），再依人聲能量包絡與官方 Lyric Video 畫面逐句校正錨點。括號中的低聲應和［今更］（44.6–45.7 秒）、［さよなら］（112.0–112.5 秒）與「(True lit in a light)」（70.30–70.98 秒）都照原曲時序接在主句之後。0–7.76 秒前奏、118.64–136.36 秒間奏、210.95–214.61 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：使用 `assets/ref/cast/cast.json` 的 `ikizurai` 第 9 位（佐々木翔音，`intact: true` 的官方全身立繪），單人卡司、主唱索引 0。`tools/build-silent-stella-art.py` 合成 1920×1080 主視覺 `assets/ref/silent-stella/group.png`：官方 Lyric Video 的午夜藍（#191970）星空、軌道環、月牙行星與星點（臉部座標 `[[624, 176]]`）；播放器封面 `assets/ref/silent-stella/cover.jpg` 取自官方 Lyric Video 縮圖。
- 播放清單：`pv.js` 新增 `ARTS.silentStella`、`THEMES.silentStella`（午夜藍星空 `#191970`、淡藍星光與翔音粉，粒子 `star`，深色字墨與角色底色）與 `SONGS` 一條（lead 0、kicker ソロ曲）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `silent-stella`，本機 MP3，cast `silentStella`、lead 0）、`LEAD_NAMES.silentStella` 與 `dance-sprites.js` 的 `SETS.silentStella`（`ikizurai` 索引 9）。
- 重跑流程：`python3 tools/build-silent-stella-art.py` → `python3 tools/build-silent-stella-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### 大大大大大好きな君へ♡：月ノ美兎×星川サラ×文野環×周央サンゴ×ソフィア・ヴァレンタイン カバー（君のことが大大大大大好きな100人の彼女）

〈大大大大大好きな君へ♡〉是 TV 動畫《君のことが大大大大大好きな100人の彼女》的 OP，由五位女主角聲優本渡楓・富田美憂・長縄まりあ・瀬戸麻沙美・朝井彩加演唱（原曲 YouTube `cBhaKIqvUrQ`）；本曲由にじさんじ的月ノ美兎、星川サラ、文野環、周央サンゴ、ソフィア・ヴァレンタイン翻唱，作詞：安藤紗々，作曲・編曲：田淵智也、睦月周平、滝澤俊輔（TRYTONELABO）、eba，官方翻唱影片為 YouTube `Dn5BzHwm-GM`（3:45）；音檔 225.38 秒（3:45），以使用者提供的原檔存 `audio/daisuki-na-kimi-he.mp3`。PV 收錄於動畫／君のことが大大大大大好きな100人の彼女 分類，排在曲庫末尾（曲號 362，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/daisuki-na-kimi-he/lyrics-ja.txt`／`lyrics-zh.txt`（各 50 句），逐字填色時間軸在 `assets/ref/timings/daisuki-na-kimi-he.json`，日中雙語字幕在 `subtitles/daisuki-na-kimi-he.srt`，重建指令為 `python3 tools/build-daisuki-na-kimi-he-subtitles.py`（錨點寫在腳本內）。「彼氏(ひと)」的讀音標註不列入填色字，「×」「＝」「＆」與標點只顯示不填色。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示與分段探測）取詞級時間（`.zwork/daisuki/asr-prompt.json`、`probe.py`、`probes.log`、`probes2.log`、`jobs3/jobs4.json`），再依人聲能量包絡（0.04–0.05 秒框）修正行首與快速副歌（第 29–30、42–43 句的「だいだいだい だい好きな彼氏」）。括號中的應和（(ほんと！)、(ぎゅっ)、(なんだって君のためなら)ねっ、(いっぱい！)、(ちゅっ)、(あーん)、(んだからねっ)）緊接主句；第 38 句的 (んだからねっ) 是 159.28–159.46 秒的輕聲耳語。16.15–25.62 秒前奏、87.0–97.70 秒間奏、122.0–124.26 秒墊音（不列歌詞卡）、150.72–152.83 秒過門、201.44 秒之後尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：`assets/ref/cast/cast.json` 新增 `nijisanji5` 群五位（月ノ美兎、星川サラ、文野環、周央サンゴ、ソフィア・ヴァレンタイン，`intact: true` 的官方全身立繪，來源為官方角色頁 `nijisanji.jp/talents` 的 full-body PNG，原圖存 `assets/ref/nijifive/src/`）。`tools/cutout-nijisanji5.py` 切出 `assets/ref/cast/nijisanji5-0..4.png`、追加 `portraits.webp` 的 96×96 頭像、登錄 `cast.json`，並合成 1920×1080 主視覺 `assets/ref/daisuki-na-kimi-he/group.png`：官方翻唱縮圖的紅粉格紋與圓角白框、水玉、大愛心與星芒，五人由左至右為周央サンゴ、ソフィア・ヴァレンタイン、月ノ美兎（主唱置中）、星川サラ、文野環（臉部座標 `[[959, 191], [1365, 259], [1683, 232], [237, 245], [534, 221]]`）；播放器封面 `assets/ref/daisuki-na-kimi-he/cover.jpg` 取自官方翻唱影片縮圖。
- 播放清單：`pv.js` 新增 `ARTS.daisukiNaKimiHe`、`THEMES.daisukiNaKimiHe`（深紅到草莓粉格紋、水玉與愛心，粒子 `spark`）與 `SONGS` 一條（lead 0、kicker カバー）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `daisuki-na-kimi-he`，本機 MP3，cast `nijisanji5`、lead 0）、`LEAD_NAMES.nijisanji5` 與 `dance-sprites.js` 的 `SETS.nijisanji5`（`nijisanji5` 索引 0–4 五人）；`cast.html` 圖庫新增 `nijisanji5` 群。
- 重跑流程：`python3 tools/cutout-nijisanji5.py` → `python3 tools/build-daisuki-na-kimi-he-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### What is my LIFE?：いきづらい部！ 1st Single（イキヅライブ！ LOVELIVE! BLUEBIRD）

〈What is my LIFE?〉是《イキヅライブ！ LOVELIVE! BLUEBIRD》（いきづらい部！）的出道單曲，作詞：畑亜貴、作曲：光増ハジメ，官方 Lyric Video 為 YouTube `XUa9d7E081A`（2025 年 5 月 12 日公開）；音檔 311.66 秒（5:12），以使用者提供的原檔存 `audio/what-is-my-life.mp3`。PV 收錄於動畫／イキヅライブ！ LOVELIVE! BLUEBIRD 分類，排在〈浅草Guilty Girlの歌〉之後（新增曲目會順移曲號）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/what-is-my-life/lyrics-ja.txt`／`lyrics-zh.txt`，逐字填色時間軸在 `assets/ref/timings/what-is-my-life.json`，日中雙語字幕在 `subtitles/what-is-my-life.srt`，共 63 句。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示）取詞級時間（`.zwork/what-is-my-life/asr.json`、`prompted.json`），重建指令為 `python3 tools/build-what-is-my-life-subtitles.py`（錨點寫在腳本內）。括號中的應和（(何それ？知らん？らん！)、(とんでとんで、とんでっちゃえ！)、(今日は今日がだいじです！)、(みんなみんな、みんなで！)、(なーい！)、(だけど？)）與主旋律同時或緊接唱出，依人聲包絡放在主句尾端之後。0–5.24 秒前奏、8.06–13.76 秒前奏、102.16–117.32／211.80–229.30 秒間奏、292.64–311.66 秒尾奏（309 秒的「ご視聴ありがとうございました」是口白）不列歌詞卡。歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：使用 `assets/ref/cast/cast.json` 的 `ikizurai` 0–9（高橋ポルカ、麻布麻衣、五桐 玲、駒形花火、金澤奇跡、調布のりこ、春宮ゆくり、此花輝夜、山田真緑、佐々木翔音，`intact: true` 的官方全身立繪），十人卡司、主唱索引 0，名牌用官方日文寫法。`tools/build-what-is-my-life-art.py` 以十張立繪合成 1920×1080 主視覺 `assets/ref/what-is-my-life/group.png`：歌詞影片縮圖的亮藍外框、晴空放射光芒、白雲、紙吹雪與兩排成員（臉部座標 `[[332, 270], [658, 254], [931, 236], [1269, 248], [1630, 242], [164, 354], [596, 351], [937, 365], [1331, 307], [1718, 312]]`）；播放器封面 `assets/ref/what-is-my-life/cover.jpg` 取自官方 Lyric Video 縮圖。
- 播放清單：`pv.js` 新增 `ARTS.whatIsMyLife`、`THEMES.whatIsMyLife`（晴空放射光芒、檸檬黃舞台與粉紅紙吹雪，粒子 `spark`）與 `SONGS` 一條；`v2.html` 的 `DEFAULT_SONGS` 一條（id `what-is-my-life`，本機 MP3，cast `whatIsMyLife`、lead 0）、`LEAD_NAMES.whatIsMyLife` 與 `dance-sprites.js` 的 `SETS.whatIsMyLife`（`ikizurai` 索引 0–9）。
- 重跑流程：`python3 tools/build-what-is-my-life-art.py` → `python3 tools/build-what-is-my-life-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### それゆけ！学級委員長：月ノ美兎 1st Single（にじさんじ）

〈それゆけ！学級委員長〉是月ノ美兎（にじさんじ）的 1st Single，作詞・作曲：ササキトモコ，2020 年 10 月 7 日發行，官方 MV 為 YouTube `mkGN7jTRwfI`；音檔 271.27 秒（4:31），以使用者提供的原檔存 `audio/gakkyu-iinchou.mp3`。PV 收錄於歌手／にじさんじ分類，排在曲庫末尾（後續新增曲目會順移曲號）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/gakkyu-iinchou/lyrics-ja.txt`／`lyrics-zh.txt`（各 52 句），逐字填色時間軸在 `assets/ref/timings/gakkyu-iinchou.json`，日中雙語字幕在 `subtitles/gakkyu-iinchou.srt`（52 句），重建指令為 `python3 tools/build-gakkyu-iinchou-subtitles.py`（錨點寫在腳本內）。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示）取詞級時間（`.zwork/gakkyu-iinchou/asr.json`、`probe.py`、`probe2.py`），原曲與人聲分軌再以 RMS 能量包絡交叉比對（起立！きをつけ！與第二次キンコンカンコンの句間空隙由包絡定位）。英文應和「Here comes the GAKKYU IINCHOU」逐字母填色，しゃららん、キンコンカンコン各自成句。0–15.30 秒前奏、41.90–43.16／47.54–49.64／80.40–81.44／97.75–109.45 秒間奏、135.84–137.16／141.44–142.60 秒句間空隙、191.55–215.10 秒電話短劇（歌詞未收錄）、266.65–271.27 秒尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：`assets/ref/cast/cast.json` 新增 `tsukino` 一組（月ノ美兎，官方全身立繪 `assets/ref/cast/tsukino-0.png`，800×2675，`intact: true`，頭像加入 `portraits.webp`，`cast.html` 群組清單同步加入）。`tools/build-gakkyu-iinchou-art.py` 合成 1920×1080 主視覺 `assets/ref/gakkyu-iinchou/group.png`：黑板綠板面與木框、粉筆手寫歌名及「GAKKYU-IINCHOU」、板擦與粉筆，月ノ美兎立於右側（臉部座標 `[[1400, 157]]`）；播放器封面 `assets/ref/gakkyu-iinchou/cover.jpg` 取自官方 MV 縮圖。
- 播放清單：`pv.js` 新增 `ARTS.gakkyuIinchou`、`THEMES.gakkyuIinchou`（黑板綠、粉筆黃與粉紅，粒子 `spark`）與 `SONGS` 一條（lead 0、kicker 1st Single、category 歌手／にじさんじ，`noBike`、`featureVocals`、`outroMontage`）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `gakkyu-iinchou`，本機 MP3，cast `tsukino`、lead 0）、`LEAD_NAMES.tsukino` 與 `dance-sprites.js` 的 `SETS.tsukino`（`tsukino` 索引 0）。
- 重跑流程：`python3 tools/build-gakkyu-iinchou-art.py` → `python3 tools/build-gakkyu-iinchou-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### キラッとアイズ：根羽清ココロ 1st Original Song（ロート製薬公式Vtuber）

〈キラッとアイズ〉是ロート製薬公式Vtuber 根羽清ココロ（ねばせいココロ）的 1st Original Song，作詞：TOPHAMHAT-KYO，作曲・編曲：TAKAROT，2022 年 10 月公開，官方 MV 為 YouTube `SaxvkjytuyM`（「【Official MV】キラッとアイズ／根羽清ココロ【ロート製薬公式Vtuber】」）；音檔 235.28 秒（3:55），以使用者提供的原檔存 `audio/kiratto-eyes.mp3`。PV 收錄於歌手／根羽清ココロ分類，排在曲庫末尾（曲號 364，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/kiratto-eyes/lyrics-ja.txt`／`lyrics-zh.txt`（各 85 句），逐字填色時間軸在 `assets/ref/timings/kiratto-eyes.json`，日中雙語字幕在 `subtitles/kiratto-eyes.srt`（85 句），重建指令為 `python3 tools/build-kiratto-eyes-subtitles.py`（錨點寫在腳本內）。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示）取詞級時間（`.zwork/kiratto/asr.json`、`probe2.py`），再以人聲 RMS 能量包絡修訂英文應和與句間空隙。0.42 秒人聲起唱；「Never, never, never say never」「Peace, peace, peace, yeay!」在副歌與結尾各自成句；229.70 秒後口白「ご視聴ありがとうございました」與尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡。
- 人物與畫面：`assets/ref/cast/cast.json` 新增 `nebasei` 一組（根羽清ココロ，官方全身立繪 `assets/ref/cast/nebasei-0.png`，716×1700，`intact: true`，頭像加入 `portraits.webp`，`cast.html` 群組清單同步加入）。`tools/cutout-kokoro.py` 以 rembg 的 `isnet-anime` 與 `birefnet-general-lite` 兩張遮罩取交集，清除官方立繪的背板與白色光暈，再切出全身透明立繪。`tools/build-kiratto-eyes-art.py` 合成 1920×1080 主視覺 `assets/ref/kiratto-eyes/group.png`：官方 MV 的亮青蜂巢格、檸檬黃放射與粉紅點綴、藍框歌詞卡（「キラキラ パチパチ ウルルル」「推せ推せ いっせーのーせで合図」「ぱっちり瞳で Eye love you」），根羽清ココロ立於右側（臉部座標 `[[1410, 156]]`）；播放器封面 `assets/ref/kiratto-eyes/cover.jpg` 取自官方 MV 縮圖。
- 播放清單：`pv.js` 新增 `ARTS.kirattoEyes`、`THEMES.kirattoEyes`（亮青、檸檬黃與粉紅，粒子 `spark`）與 `SONGS` 一條（lead 0、kicker 1stオリジナル曲、category 歌手／根羽清ココロ，`noBike`、`featureVocals`、`outroMontage`）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `kiratto-eyes`，本機 MP3，cast `nebasei`、lead 0）、`LEAD_NAMES.nebasei` 與 `dance-sprites.js` 的 `SETS.nebasei`（`nebasei` 索引 0）。
- 重跑流程：`python3 tools/build-kiratto-eyes-art.py` → `python3 tools/build-kiratto-eyes-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

### Music S.T.A.R.T!!：μ's 6th Single（ラブライブ！）

〈Music S.T.A.R.T!!〉是 μ's 的 6th Single，作詞：畑亜貴，作曲・編曲：山口朗彦，2013 年 11 月 27 日由 Lantis 發行，中心成員為西木野真姫；音檔 294.52 秒（4:55），以使用者提供的原檔存 `audio/music-start.mp3`。PV 收錄於歌手／μ's 分類，排在曲庫末尾（曲號 367，後續新增曲目會順移）。

- 歌詞原文與繁體中文翻譯在 `assets/ref/music-start/lyrics-ja.txt`／`lyrics-zh.txt`（各 50 句），逐字填色時間軸在 `assets/ref/timings/music-start.json`，日中雙語字幕在 `subtitles/music-start.srt`（50 句），重建指令為 `python3 tools/build-music-start-subtitles.py`（錨點寫在腳本內）。
- 對時：Demucs 分離人聲後以 faster-whisper large-v3-turbo（帶歌詞提示）取詞級時間（`.zwork/music-start/asr-prompt.json`），再以 wav2vec2 CTC（`jonatasgrosman/wav2vec2-large-xlsr-53-japanese`）逐句對齊（`.zwork/music-start/ctc-lines.json`）交叉核對，句首被 ASR 提前處依 CTC 與人聲 RMS 包絡修正；英文詞（Welcome song、Never ending stage、La la la LoveLive、Music、Let's go、miracle、maxim）依實際唱出的區間平均分配字母，括號應和（(聴いてね)、(どうする?)、(君と)、(踊る)、(とまらないみんな)、(踊ろう)）依 CTC 與包絡定位。0–1.36 秒前奏、13.52–29.95 秒、90.14–101.00 秒、174.42–200.20 秒、215–218.9 秒間奏與 272.82 秒後尾奏不列歌詞卡；歌詞卡比人聲早 0.2 秒上卡，填色從第一個字真正唱到的那一格開始。
- 人物與畫面：卡司沿用 `assets/ref/cast/cast.json` 的 `mus` 群九人（高坂穂乃果、絢瀬絵里、南ことり、園田海未、星空凛、西木野真姫、東條希、小泉花陽、矢澤にこ，與〈これからのSomeday〉共用同一組 μ's 立繪與頭像，主唱索引 5 為西木野真姫）。主視覺 `assets/ref/music-start/group.png` 使用官方《SIF2 MIRACLE LIVE!》840×1200 透明立繪（存 `assets/ref/music-start/src/`），由 `tools/cutout-muse.py` 切成暫存立繪後合成：晴空放射光芒、九色三角旗、彩虹標題「Music S.T.A.R.T!!」與「μ's · Welcome song! ひとつになる心」標籤，西木野真姫置中，其餘八人左右排開（臉部座標 `[[434, 582], [1418, 581], [166, 603], [1751, 592], [311, 526], [963, 469], [697, 517], [1571, 535], [1223, 512]]`）；播放器封面 `assets/ref/music-start/cover.jpg` 取自使用者提供的單曲封面。原曲歌詞未使用官方歌詞頁，依使用者貼文排成 50 行。
- 播放清單：`pv.js` 新增 `ARTS.muse`、`THEMES.muse`（晴空藍到檸檬黃的放射舞台、桃紅與星芒，粒子 `star`）與 `SONGS` 一條（lead 5、kicker 6th Single、category 歌手／μ's，`noBike`、`featureVocals`、`outroMontage`）；`v2.html` 的 `DEFAULT_SONGS` 一條（id `music-start`，本機 MP3，cast `mus`、lead 5），`LEAD_NAMES.mus` 與 `dance-sprites.js` 的 `SETS.mus` 沿用既有 μ's 設定。
- 重跑流程：`python3 tools/cutout-muse.py` → `python3 tools/build-music-start-subtitles.py` → `node tools/build-track-durations.mjs` → `node tools/build-song-tables.mjs` → `node tools/build-about-stats.mjs`。

## 人物動畫 PV
![人物動畫 PV 預覽](assets/ref/character-pv-preview.png)

- 開啟 `http://127.0.0.1:8765/pv.html?mode=characters` 或從歌詞 PV 按「人物 PV」。也可使用 `serve.sh` 的 8765 埠。
- 完整歌曲、1920×1080、30 fps；一般歌曲會輪替十二人制服與便服、屋頂六人、RISE 五人演出服、黃昏九人舞台服（每 15 秒換一組），持續到配樂結束，並隨整首歌曲驅動節拍、側擺、微跳、聚光與轉場；招財喵布布則固定用幸運八人這一組。
- [人物切圖一覽](https://neweffects.vercel.app/cast.html)可預覽及下載透明 PNG。〈SUNRISE〉雙版本發行時的圖庫共 23 組、160 張重繪切圖，同一人物的不同造型分開計算。
- 這批切圖取自 53 張透明原圖。黃昏舞台的九位角色各有獨立立繪。執行 `node tools/recut-cast.cjs` 可從現有 PNG 重建頭像圖集與索引，重新拆圖的步驟見[人物切圖說明](assets/ref/CUTOUTS.md)。
- 執行 `node render-pv.mjs 1 --mode characters` 匯出〈SUNRISE〉人物版。可用 `--from` 和 `--to` 指定片段，省略收錄索引會匯出整個曲庫。
- macOS 可加 `--encoder h264_videotoolbox` 使用硬體 H.264 編碼（16 Mbps）；預設仍使用 `libx264`。
- 每支壓縮至 100 MB 以下：`node tools/compress-pv.mjs`。輸出至 `pv/characters/under100mb/`，保留全曲、原解析度與幀率；使用兩遍 H.264 編碼、128 kbps AAC 音訊，並驗證實際大小及完整解碼。MB 以 1,000,000 bytes 計算，預留 5% 空間。可用 `--in 資料夾 --out 資料夾 --max-mb 100` 自訂。
- 切換配樂時保留人物模式，也能跳轉播放進度。人物版 MP4 預設留在本機，〈SUNRISE〉兩版一同發行至 GitHub Releases。Git 僅收錄程式與素材。

鏡頭依歌詞與音訊自動編排：片頭立體貼紙字標題、膠卷逐字歌詞（左日文右中文）、成員視窗＋搜尋列歌詞、大字逐字蹦出、副歌舞台（LED 螢幕、聚光燈、彩帶）、騎自行車段落、尾聲拍立得。**每個鏡頭裡的角色都是 `SpriteRig` 實際在跳的**（膠卷鏡頭中央的視窗放兩位成員跳舞，不是靜態主視覺；尾聲的拍立得也是全員在框裡跳，見下節）。節拍由 MP3 偵測，舞步、轉場與 HUD（時間碼、小節、段落）都跟著節拍走。BEST 4U 封面在 `assets/best4u-cover.webp`。輸出的 MP4 在 `pv/`，不進 repo。

### 尾聲拍立得

尾聲不是貼上靜態主視覺，而是把該首歌的卡司排進拍立得框裡、用同一套 `SpriteRig` 跳舞（`groupPhoto()`）：依人數排一～三排、主唱放前排正中央，每個人錯開一點拍點，手臂大擺、雙腿開合、身體微跳與側傾。

- 框內底色是主題色漸層＋一盞柔光，**不用主視覺的柔焦當底**：模糊的人物疊在半透明底圖上會在背景留下像殘影的重影。
- 擺幅刻意保守（見下節），立繪的腿是切圖拼的，擺太大會在髖部扯出殘影與破口。

### 殘影

去背立繪的傀儡動畫靠「每個像素的權重和為 1」疊回原圖，羽化帶上的權重會留給身體層；某一層擺動後，那一層留在原位的半透明副本就是殘影。目前把會露餡的帶壓到最窄：

- 背景底圖（`C.blur`）用重模糊，只留大塊色塊分布，看不出角色輪廓；否則每個鏡頭的半透明背景都會浮出人物的重影。
- 手臂上下緣羽化 `fBand`、肩關節混合帶 `r0`、兩腿之間的混合帶 `r2` 都收窄；兩腿之間的帶也不能窄到硬切，否則裙襬／圍裙會被兩腿扯成兩半。

不用開瀏覽器也能檢查分鏡：`node tools/pv-smoke.mjs 5` 會用假的 canvas context 載入 `pv.js`、依真正的 SRT 建好分鏡，再把每個鏡頭函式在該段落的所有時間點各呼叫一次，確認不會丟出例外（沒有 Chrome 或 headless Chrome 起不來時很好用）。

### 騎自行車段落

長間奏（空檔超過 4 秒）與每三句主歌會換成「騎自行車」鏡頭：遠山視差、捲動的路面、速度線，每位成員各騎一台側面視角的自行車（輪圈輻條會轉、車身隨踩踏上下微動），主唱在最前面放大。自行車是 `pv.js` 的 `drawBicycle()` 直接畫出來的，沒有額外素材；車架後半畫在角色後面，前輪與踏板畫在前面。

踏板不是自己繞曲柄轉，而是**先算出雙腳實際踩到的位置，再把踏板畫在腳底下**（`drawRider()` 讀 `SpriteRig.bake()` 的腿層範圍推算腳底落點），曲柄臂從五通連到腳，所以不管立繪的腿怎麼擺，腳都一定踩在踏板上。兩腿是一前一後擺（正面立繪在側面視角下讀起來就是踩踏），不是同向擺。

### 切圖傀儡（dance-rig.js）

`dance-rig.js` 讓平面的去背立繪真的會抬手、踏步，PV 與播放器共用：

- 先量測輪廓，推估肩線、髖線，並逐欄找出手臂的實際剪影（斜的手臂也抓得到）。
- **權重混色而不是硬性拆解**：每個像素依位置分配到手臂／腿／身體的權重（和為 1），各層用同一張原圖乘上自己的權重，再以加法混色疊回離屏畫布。Σ權重 = 1 所以靜止時畫面等於原圖（實測與原圖平均差 2–3/255、輪廓沒有多出像素），關節附近權重是漸變的，手臂抬起時底下的身體會自動填補該區（線性混合蒙皮），不會破洞、不會硬切。羽化帶愈窄殘影愈淡，目前收到 `fBand = 手臂厚度×.15`、`r0 = 手臂厚度×.6`、`r2 = 圖寬×.012`（見「殘影」一節）。
- 角色圖層以 LRU 快取，第一次畫到才烘焙；預設容納 12 位，播放器依卡司人數調整容量（上限 32 位），V西2025 可保留全部 17 位。
- 需要特定姿勢（例如騎車）時可傳 `armA` / `armB` / `legA` / `legB` 直接指定關節角度。

## 歌曲檔案

內建歌曲的 MP3 放在 [audio/](audio/)，對應的 SRT 放在 [subtitles/](subtitles/)。兩個資料夾都隨播放器部署。

「統一發票頭獎得主鋒兄威力彩頭獎得主塗哥」是 Suno 生成的曲子（`v6`，141.6 秒），沒有 YouTube 影片，播放器直接播本機 MP3。它的中文 SRT 是拿歌詞對音訊做強制對齊產生的：`ffmpeg` 轉 16 kHz 單聲道，用本機 `faster-whisper medium` 取詞級時間戳（`language=zh`、`word_timestamps`），再把歌詞逐字對到 ASR 詞上。音訊檔是從 Suno 分享頁的 CDN 取回、以 AES-CTR 解密後轉成 MP3。

「ぴ」的 SRT 是拿官方歌詞對本機 MP3 做強制對齊產生的：日中逐句雙語，中文行用「嗶」代替日文歌詞裡的「ぴ」（播放器以「是否含假名」判斷哪一行是翻譯，中文行若含假名會失效）。

「私は、わたしの事が好き。」的 SRT 走同一條流程，工具留在 `tools/`：`faster-whisper medium` 取詞級時間戳後，`tools/align-lyrics.py` 把歌詞逐字與 ASR 逐字做 Levenshtein 對齊（對上的字沿用 ASR 時間），再由 `tools/build-srt.py` 寫成日中雙語 SRT 並把每句結束時間收到下一句開始前。ASR 對唱歌的辨識本來就零散，但對齊後每句仍有 5–12 個字對上，時間軸足夠貼合。

「カニ☆Do-Luck! [あいうらぶ]」已加入兩版歌曲清單（PV 收錄索引 7），使用使用者提供的 `カニ☆Do-Luck!.mp3` 與日中雙語 `カニ☆Do-Luck!.srt`。日文保留使用者提供的歌詞，字幕依音訊逐句對時。人物使用使用者提供封面中的天谷奏香、岩沢彩生、上原歩子三人，預設主唱為奏香；歌詞 PV、人物 PV 與第二版播放器均使用這三位，人物 PV 固定此組造型。透明素材由內建 imagegen 參照封面重建，補齊原圖被遮擋與裁掉的下半身；原圖存為 `assets/ref/aiura-cover.png`，圖集為 `assets/ref/aiura-sprites.png`。執行 `node tools/build-aiura.mjs` 可重建三張獨立切圖、`cast.json` 與 `assets/ref/aiura-group.png`；提示記錄於 [assets/ref/AIURA.md](assets/ref/AIURA.md)。音檔內附的 YouTube ID `lk7NsqwWiA0` 用於播放器切換音源。本曲音訊與字幕已納入 repo，供部署版播放及顯示字幕。

新增歌曲時，把音檔和字幕放入對應資料夾，再將檔名填入 `pv.js` 的 `SONGS` 與 `v2.html` 的 `DEFAULT_SONGS`。例如，`audio/歌曲.mp3` 和 `subtitles/字幕.srt` 在第二版播放器的設定如下。

```js
{id: 'YouTube 影片 ID', title: '歌名', audio: '歌曲.mp3', subs: '字幕.srt', lead: 0}
```

`lead` 是前排主唱（`pv.js` 的 `SONGS[].lead`，預設第一位；播放器的 `DEFAULT_SONGS[].lead` 用同一個編號）。介面的主唱選單會依目前這首歌的卡司重建，可以覆寫每首歌的設定。

字幕檔為中日雙語 SRT：每段第一行日文、第二行繁中翻譯（不含假名的那一行會被當成翻譯）。純日文或純中文 SRT（每段只有一行）也能照常使用。

```
1
00:00:10,772 --> 00:00:21,339
手をとっては競い合って　少しずつ僕ら進んでゆく
牽起手來彼此較勁　我們一步步向前邁進
```

## 人物素材

播放器的「參考人物」和 PV 共用 `assets/ref/cast/` 的透明切圖。`dance-sprites.js` 依歌曲載入對應人物，由 `dance-rig.js` 控制動作。素材無法載入時自動改用 Canvas Q 版舞者。

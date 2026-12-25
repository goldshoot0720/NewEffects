# NewEffects CLI

在 macOS、Linux、Windows CMD 或 PowerShell 播放 367 首歌曲，跟著音樂看逐字歌詞和翻譯。也可以聽 16 部鋒兄音樂劇場和 6 部鋒兄劇場的音軌，同步看歌詞或台詞。

請先準備 Node.js 20.3 以上版本、npm 和含 `ffplay` 的 FFmpeg，確認 `node --version` 與 `ffplay -version` 都能執行。

安裝和升級使用同一份腳本。Windows 下載 [install.cmd](https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/install.cmd) 後雙擊執行，macOS 或 Linux 下載 [install.sh](https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/install.sh) 後執行 `sh install.sh`。若已下載安裝包，可將它和腳本放在同一資料夾，執行 `./install.cmd --local` 或 `sh install.sh --local`。更新後按 Q 離開舊版，再開啟播放器。

## Windows CMD

可在任意目錄執行下列指令。若之前出現 `EALLOWREMOTE`，請複製完整的一行，保留 `--allow-remote=root`。這個參數只在本次安裝允許直接指定的套件網址，不會變更 npm 的永久設定。

```bat
npm.cmd install -g --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz
```

安裝成功後，輸入 `neweffects.cmd` 開啟選單，或用 `neweffects.cmd --version` 確認版本。請注意 `neweffects` 結尾的 `s`。

若已[下載 CLI 安裝包 1.0.5](https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz)，也可以在檔案所在的資料夾執行 `npm.cmd install -g .\neweffects-cli-1.0.5.tgz`，不用解壓縮。

## Windows PowerShell

```powershell
npm.ps1 install -g --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz
neweffects.ps1
```

若執行原則限制 `.ps1`，可直接使用上方的 `npm.cmd` 和 `neweffects.cmd`，無須變更執行原則。

## macOS 終端機

以下指令會將 CLI 安裝到個人目錄，避免寫入 `/usr/local/bin` 時發生 `EACCES`。不需要 `sudo`。

```sh
npm install -g --prefix "$HOME/.local" --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz
export PATH="$HOME/.local/bin:$PATH"
neweffects
```

若新開終端機後出現 `zsh: command not found: neweffects`，可先用 `~/.local/bin/neweffects --version` 確認安裝，再將上方的 `export PATH` 那一行加入 `~/.zshrc`。

## Linux 終端機（Bash / Zsh）

Ubuntu 或 Debian 若缺少 `ffplay`，可先執行 `sudo apt update && sudo apt install ffmpeg`。以下指令將 CLI 安裝到個人目錄。

```sh
npm install -g --prefix "$HOME/.local" --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.5.tgz
export PATH="$HOME/.local/bin:$PATH"
neweffects
```

若新開終端機後找不到指令，將上述 `export PATH` 那行加入 `~/.bashrc` 或 `~/.zshrc`，也可以直接執行 `~/.local/bin/neweffects`。

## 選歌與播放

播放器預設音量為 **100%**，沿用目前的系統音量，不會更改系統設定。播放時按 ↑ 或 ↓ 可調高或調低 5 個百分點，也可以用 `--volume 50` 指定本次啟動的音量。

選「歌詞 PV」後，依序選主分類、次分類和歌曲。例如「動畫 → 01–04 Extreme Hearts → 02 HELLO HERO」。選「全部分類」可以瀏覽整份歌單，選「全部動畫」可以跨作品連播。也可以直接輸入曲號、歌名、歌手或作品名稱。

輸入曲號（如 `305` 或 `３０５`）會跳到該曲，連播時沿用原本的清單。用文字搜尋時，P、N 和自動連播只在搜尋結果中切換。播放時按 Esc 回到搜尋結果，再按一次清除搜尋。

若載入音檔失敗，修復網路或檔案後按 Enter 重試，也可以按 Esc 返回選單或按 Q 離開。

| 按鍵 | 選單 | 播放中 |
| --- | --- | --- |
| ↑ / ↓ | 首尾循環選取，第一項按 ↑ 跳到最後一項 | 調整音量 |
| Enter | 進入分類或播放 | |
| Esc | 回上一層，有搜尋文字時先清除 | 停止播放並回歌單 |
| Q | 離開 CLI | 離開 CLI |
| 空白鍵 | | 暫停或繼續 |
| ← / → | 返回或進入 | 後退或快進 5 秒 |
| P / N | | 上一首或下一首，朗讀時切換章節或頁面 |
| L | | 在支援多語言的作品中切換語言 |
| A | | 開關目前清單的自動連播 |

## 劇場與朗讀

「鋒兄音樂劇場」的《請叫我的名字》可切換開場與口白，保留日語演唱和繁中字幕。「鋒兄劇場 → 劇場播放」的《高考三級資訊處理榜首鋒兄小劇場》和《退婚流》會一起切換配音和字幕。六種語言為國語 `zh-TW`、台語 `nan`、客語 `hak`、英語 `en`、日語 `ja`、粵語 `yue`。

「鋒兄劇場 → 小說／漫畫」可選作品、章節或頁碼，再選國語、英語、日語或粵語。小說依句子朗讀，漫畫顯示格次、角色與對白。圖像版請見[網頁閱讀器](https://neweffects.vercel.app/theater.html?version=comic&page=1#story)。切換語言時保留劇場時間，朗讀則依該頁的播放比例接續。

指定 `--lang` 開啟小說或漫畫目錄，章名和時長會依所選語言顯示，按 Enter 就能直接朗讀。預設只播放單頁，按 A 可切換為自動播放下一頁。

## 關於

選「匯出 PDF」或「匯出 PowerPoint」即可將簡介存到目前的資料夾。兩份檔案都收在安裝包中，離線也能匯出，無須啟動 FFplay。若檔案已存在，請另取檔名。PowerPoint 使用可編輯的 .pptx 格式。

```sh
neweffects about pdf
neweffects about ppt
neweffects about pptx "我的簡介.pptx"
```

網頁、手機 App、電腦 App 三支宣傳片各有 90 秒的國語合成旁白和原片配樂。電影、電視劇、DVD 預告分別長 60、30、15 秒，可選高考或退婚流，播放原片音軌。「程式碼行數」列出封裝時的 cloc 統計。

## 指令範例

也可以直接執行指令。在 PowerShell 可將下列 `neweffects` 寫成 `neweffects.ps1`。

```sh
neweffects list
neweffects search 305
neweffects search "Dannie May"
neweffects play 175
neweffects play 305 --from 1:53 --volume 25 --next
neweffects music 1
neweffects story engagement
neweffects music duet --lang nan
neweffects story exam --lang en
neweffects story engagement --lang hak
neweffects novel exam --lang en
neweffects novel exam 1 --lang ja
neweffects comic engagement 2 --lang yue
neweffects about web
neweffects about cinema
neweffects about cinema exam
neweffects about tv engagement
neweffects about dvd exam
neweffects about stats
neweffects --help
```

## 線上與離線播放

安裝包內含曲目、歌詞和時間軸。選曲後會從正式站下載當首完整音檔至暫存目錄再播放，換曲或正常結束播放後清除。已有完整專案時，可將 `NEWEFFECTS_ROOT` 設為專案根目錄以離線播放。從專案根目錄執行 `node cli/neweffects.mjs` 預設使用本機音檔，加上 `--online` 可測試正式站音檔。

## 測試與封裝

更新曲庫、字幕或 CLI 後，請在專案根目錄執行 `npm --prefix cli test` 和 `npm --prefix cli run bundle`，重新驗證並產生安裝包。

更新 `cli/guides.json` 的旁白後，在有 Microsoft Hanhan Desktop 語音和 FFmpeg 的 Windows PowerShell 執行 `powershell.exe -NoProfile -File tools/build-cli-guides.ps1`，再封裝。程式碼行數由 `node tools/build-about-stats.mjs` 產生。

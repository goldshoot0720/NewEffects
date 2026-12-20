# NewEffects CLI

在 macOS、Linux、Windows CMD 或 PowerShell 播放 333 首歌曲，跟著音樂看逐字歌詞和翻譯。也可以聽 16 部鋒兄音樂劇場和 6 部鋒兄劇場的音軌，同步看歌詞或台詞。

請先準備 Node.js 20.3 以上版本、npm 和含 `ffplay` 的 FFmpeg，確認 `node --version` 與 `ffplay -version` 都能執行。

## Windows CMD 和 PowerShell

可在任意目錄執行下列指令。若之前出現 `EALLOWREMOTE`，請複製完整的一行，保留 `--allow-remote=root`。這個參數只在本次安裝允許直接指定的套件網址，不會變更 npm 的永久設定。

```powershell
npm.cmd install -g --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.0.tgz
```

安裝成功後，輸入 `neweffects.cmd` 開啟選單，或用 `neweffects.cmd --version` 確認版本。請注意 `neweffects` 結尾的 `s`。

若已[下載 CLI 安裝包 1.0.0](https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.0.tgz)，也可以在檔案所在的資料夾執行 `npm.cmd install -g .\neweffects-cli-1.0.0.tgz`，不用解壓縮。

## macOS 終端機

```sh
npm install -g --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.0.tgz
neweffects
```

## Linux 終端機（Bash / Zsh）

Ubuntu 或 Debian 若缺少 `ffplay`，可先執行 `sudo apt update && sudo apt install ffmpeg`。以下指令將 CLI 安裝到個人目錄。

```sh
npm install -g --prefix "$HOME/.local" --allow-remote=root --ignore-scripts https://raw.githubusercontent.com/goldshoot0720/NewEffects/main/cli/neweffects-cli-1.0.0.tgz
export PATH="$HOME/.local/bin:$PATH"
neweffects
```

若新開終端機後找不到指令，將上述 `export PATH` 那行加入 `~/.bashrc` 或 `~/.zshrc`，也可以直接執行 `~/.local/bin/neweffects`。

## 選歌與播放

選「歌詞 PV」後，依序選主分類、次分類和歌曲。例如「動畫 → 01–04 Extreme Hearts → 02 HELLO HERO」。選「全部分類」可以瀏覽整份歌單，選「全部動畫」可以跨作品連播。也可以直接輸入曲號、歌名、歌手或作品名稱。

| 按鍵 | 選單 | 播放中 |
| --- | --- | --- |
| ↑ / ↓ | 移動選取列 | 調整音量 |
| Enter | 進入分類或播放 | |
| Esc | 回上一層，有搜尋文字時先清除 | 停止播放並回歌單 |
| Q | 離開 CLI | 離開 CLI |
| 空白鍵 | | 暫停或繼續 |
| ← / → | 返回或進入 | 後退或快進 5 秒 |
| P / N | | 上一首或下一首 |
| A | | 開關目前清單的自動連播 |

## 指令範例

也可以直接執行指令。在 PowerShell 可將下列 `neweffects` 寫成 `neweffects.cmd`。

```sh
neweffects list
neweffects search "Dannie May"
neweffects play 169
neweffects play 299 --from 1:53 --volume 25 --next
neweffects music 1
neweffects story engagement
neweffects --help
```

## 線上與離線播放

安裝包內含曲目、歌詞和時間軸。選曲後會從正式站下載當首完整音檔至暫存目錄再播放，換曲或正常結束播放後清除。已有完整專案時，可將 `NEWEFFECTS_ROOT` 設為專案根目錄以離線播放。從專案根目錄執行 `node cli/neweffects.mjs` 預設使用本機音檔，加上 `--online` 可測試正式站音檔。

## 測試與封裝

更新曲庫、字幕或 CLI 後，請在專案根目錄執行 `npm --prefix cli test` 和 `npm --prefix cli run bundle`，重新驗證並產生安裝包。

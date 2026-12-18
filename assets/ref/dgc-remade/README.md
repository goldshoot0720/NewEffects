# PARTY☆NIGHT (D-POP version) 三人立繪（D.U.P.）

〈PARTY☆NIGHT (D-POP version)〉是《令和のデ・ジ・キャラット》第 15 話「パーティナイト2023にょ」的插曲，
由聲優單位 **D.U.P.** 演唱：デ・ジ・キャラット（通称でじこ，CV 真田アサミ）、プチ・キャラット（通称ぷちこ，
CV 沢城みゆき）、ラ・ビ・アン・ローズ（通称うさだ，CV 氷上恭子）。歌詞的段落標記（うさだ／でじこ／ぷちこ）
就是這三位。

## 素材來源

| 檔案 | 內容 | 出處 |
| --- | --- | --- |
| `cover.png` | 單曲 jacket（使用者提供），封面中央是でじこ、左側ぷちこ、右側うさだ | 使用者提供 |
| `official-dejiko.png` / `official-puchiko.png` / `official-usada.png` | 令和のデ・ジ・キャラット官方角色頁的大頭圖 | [官方角色頁](https://digicharat-reiwa.com/character/) |
| `classic-digiko.gif` | でじこ全身立繪（綠髮、兩個鈴鐺、貓耳） | [でじこのへや](https://www.broccoli.co.jp/dejiko/chara.php) |
| `classic-usada.gif` | うさだ全身立繪（粉髮雙辮、紅蝴蝶結、心形裝飾） | 同上 |
| `classic-petit.gif` | ぷちこ全身立繪（虎斑貓耳帽、鈴鐺吊飾） | 同上 |

`enhanced-*.png` 是超解析後的原圖，`transparent-*.png` 是去背後的透明原圖。

## 製作流程

官方入口網站的立繪 GIF 只有 170～232 像素寬，直接使用會糊掉，因此：

1. `ffmpeg` 取 GIF 第一格轉 PNG（`src-*.png`）。
2. 3 倍 Lanczos 放大（`pre-*.png`），再用內建 `enhance_image` 做 2× 超解析 → `enhanced-*.png`
   （でじこ 1242×2100、うさだ 1392×2100、ぷちこ 1020×1326）。
3. `python3 tools/key-white-bg.py assets/ref/dgc-remade/enhanced-N.png assets/ref/dgc-remade/transparent-N.png 18`
   由邊界連通填色去掉白底，被深色線稿包住的白襯衫、白襪不會被挖掉 → `transparent-*.png`。
4. `/usr/bin/python3 tools/build-dgc.py` 裁透明邊、加 8px 邊距、等比縮至最高 1100 像素，輸出
   `assets/ref/cast/dgc-0..2.png`、更新 `cast.json` 的 `dgc` 群組、寫入 `portraits.webp` 的頭像格，
   並合成 1920×1080 群像 `assets/ref/dgc-group.png`（派對霓虹風格，でじこ 站前排中央）。

三位都是 Q 版頭身比，頭像格另外調大取景（`tools/recut-cast.cjs` 的 `portraitCenters` 與 `portraitSpans`），
否則虎斑貓耳帽與兔耳會把臉切掉。

## 立繪造型說明

這組立繪是 1999 年原案（`でじこのへや`）的官方造型，與 D-POP 版封面同一套配色與配件：
でじこ 是白／海軍藍的鈴鐺連衣裙、ぷちこ 是白／綠水手裝配虎斑貓耳帽、うさだ 是粉髮紅蝴蝶結配心形裝飾。
封面上的 D-POP 版本造型是 2022 年的重新設計，官方沒有公開可切圖的全身素材；
若要改成封面造型，可在帳號額度恢復後用 `prompts.json` 的提示重繪（見下）。

## imagegen 重繪嘗試（暫緩）

`prompts.json` 是以單曲封面＋官方大頭圖為參考、依每位角色分別重畫 D-POP 版全身立繪的完整提示，
`tools/build-dgc-request.mjs` 可依上傳後的暫存網址重新產生請求檔。
目前帳號的圖片生成餘額不足（`err_code: 402`，需先有 100 credits 或方案額度），
因此先以官方立繪完成本組；額度恢復後可用同一份提示補做 D-POP 造型版。

## 重建

```bash
/usr/bin/python3 tools/build-dgc.py
```

重跑不會改動頭像編號（接在其他群組之後），也會清掉上一次執行留在圖集尾端的格子。

©BROCCOLI　©Bushiroad　©令和のデ・ジ・キャラット

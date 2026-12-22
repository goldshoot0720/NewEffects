# 複雜場景去背與人物切圖

## 全身圖分批重繪

圖庫有 135 組、1,034 筆，合併共用檔案後為 1,022 張。從專案根目錄執行 `node tools/redraw-cast.cjs` 查看完成組數和張數。依 `cast.html` 圖庫順序由上往下，組內依畫面順序逐張重繪，跳過已驗收的圖片。每批只處理一組，大組可分批。整組驗收後在 GitHub 提交一次，共用圖隨第一組同步更新，無須重複提交。舊版 `mirai` 合圖不計入。

一次只生成一張。每次生成前執行 `node tools/redraw-cast.cjs --wait`，等指令結束才可送出。無論生成成功或失敗，立即執行 `node tools/redraw-cast.cjs --finish` 記錄完成時間。利用冷卻時間驗收，隨後執行 `--wait` 等完剩餘時間。每次冷卻滿 65 秒就立即回報已驗收張數、組數及下一位角色，最後一張也要回報。重試和換組都沿用同一個冷卻紀錄。

1. 先確認沒有其他批次執行。用 `mkdir .zwork/cast-redraw/active` 標示批次開始，結束或暫停時用 `rmdir .zwork/cast-redraw/active` 解除。若目錄已存在，先核對前一批是否仍在執行，避免重複生成。查閱 `.zwork/cast-redraw/` 的批次 JSON，繼續上次未匯入的圖。每批最多生成 9 張，含重試。
2. 檢視原圖再逐張精修。一般比例可參考 `hasunosora-0.png` 的線條與光影，Q 版可參考 `jikan-0.png`。半身原圖須依角色補齊全身。比對原圖的五官、髮型、配件、服裝和姿勢，再檢查手指、頭頂、鞋底與透明邊緣。
3. 每張驗收後記入當批 JSON。鍵為圖庫檔名，`png` 指向生成檔，`head` 是雙眼中央相對整張圖的橫向與縱向比例，從左上角起算。每批使用獨立檔名。下方為格式示例。

```json
{
  "example-0.png": { "png": "/path/to/approved.png", "head": [0.52, 0.13] }
}
```

4. 匯入需要 Node.js 和 sharp。若本機尚未安裝，可執行 `npm install --prefix .zwork/cast-redraw sharp`。以下指令以第三批為例。

```sh
export NODE_PATH="$PWD/.zwork/cast-redraw/node_modules${NODE_PATH:+:$NODE_PATH}"
node tools/redraw-cast.cjs .zwork/cast-redraw/003.json
node tools/test-full-body-cast.cjs
node tools/test-playlist-portraits.cjs
node tools/redraw-cast.cjs
```

5. 匯入工具會將原圖留在 `.zwork/cast-originals/`，更新直接引用切圖的 PV 封面、頭像圖集與 `cast.json`，保留 `intact`。在本機 `cast.html` 篩選本批組別，檢查縮圖、下載檔及對應的人物 PV。以清單的完成數為準，所有圖完成後停用排程。

## 音樂演出切圖

早期圖庫有 81 組、709 張透明 PNG。當時前 205 張由內建 imagegen 參考專案角色重新繪製。前一批的 20 張與第二批的 140 張共用 53 張透明原圖。《gnosinA -ODYSSEY-》的六人各用一張透明原圖，依專輯封面由左至右、由上至下排列。《gnosinA》與《gnosinA -Beyond-》的 13 張立繪來自另外 5 張透明原圖。《紫雲寺家の子供たち》的卡片與飲料兩組造型、《Turkey!》的保齡球部及 KiRaRe 通學服合計 21 張立繪，來自 8 張透明原圖。〈Yes, We Are!!!〉的オルタンシア兩人與ステラマリス三人各用一張合圖，共五張獨立立繪。《自動販売機に生まれ変わった俺は迷宮を彷徨う》的 15 張立繪取自使用者提供的透明原圖，人物 PV 每組五位輪播，三張歌曲封面依ハッコン和ラッミス的原圖分別繪製。舊 mirai 合圖不列入圖庫。

《学園アイドルマスター》的 15 張半身立繪來自[官方角色頁](https://gakuen.idolmaster-official.jp/idol/)。曲目 101–105 的歌詞版顯示演唱者，人物版另列 15 位角色。兩版皆保留原圖的姿勢和比例。

《令和のデ・ジ・キャラット》D.U.P. 三人組（〈PARTY☆NIGHT (D-POP version)〉）的 3 張立繪來自官方入口網站[でじこのへや](https://www.broccoli.co.jp/dejiko/chara.php)的全身立繪 GIF（でじこ／うさだ／ぷちこ）。原始 GIF 僅 170～232 像素寬，先 3 倍 Lanczos 放大再用內建 `enhance_image` 做 2× 超解析，最後以 `tools/key-white-bg.py` 從邊界連通填色去白底；`/usr/bin/python3 tools/build-dgc.py` 重建切圖、索引與派對霓虹群像 `assets/ref/dgc-group.png`。D-POP 版封面造型的重繪提示存於 `assets/ref/dgc-remade/prompts.json`，待帳號圖片生成餘額恢復後補做。

曲目 106–112 依使用者提供的三張封面重繪 16 張立繪，包含 LiGHTs 五位成員、天狼群四位成員與《異世界はスマートフォンとともに。》七位角色。〈私たちのSTARTRAIL〉沿用原全員封面。

曲目 113–117 的全身立繪來自[ミリプロ所屬成員](https://milpr.com/talents)（12 位）和[RIOT MUSIC 的 ALL 名單](https://riot-music.com/artist/)（11 位）。ミリプロ使用各成員個人頁的完整立繪，保留頭飾、配件和鞋子。

曲目 118–123 沿用 RIOT MUSIC 圖庫。124–125 使用[星間國家官網](https://seikankokka-anime.com/character/)的九位角色，包含兩個時期的リアム。126–129 使用[宇宙人ムームー官網](https://ucyujin-mumu.com/)全十位角色的立繪。

113–129 與 112 沿用相同分鏡。歌詞版依樂段切換膠卷、分窗、歌詞字卡、舞台及尾聲合照。人物版分兩組輪替，每組 4–6 位，主唱在第一組居中，腳下預留字幕區。立繪使用 intact 保留完整姿勢，依拍點左右擺動、上下移動。第 124、125 首分別選用青年期、幼少期的リアム，前世造型留在圖鑑。舞台背板改為動態頻譜，避免同框重複。

曲目 130–162 新增 10 組、136 張全身立繪。人物 PV 的大型陣容分組輪替，主唱在第一組。各組按原姿勢整張顯示。角色與造型參考如下。

- 130–132 採用[プラオレ！](https://puraore.com/index.html)七位球員，並依提供的截圖重繪[学校の怪談](https://pierrot.jp/archive/2000/tv00_04.html)五位學生與翻唱者織夢りちぇ。片尾曲僅使用五位學生。
- 133–139 採用[地獄先生ぬ〜べ〜](https://nube-anime.com/character/)十五位與[16bitセンセーション](https://16bitsensation-al.com/character/)七位角色。
- 140–151 依專輯封面和[神のみぞ知るセカイ第二季](https://www.tv-tokyo.co.jp/anime/kaminomi2/chara/)與[女神篇](https://www.tv-tokyo.co.jp/anime/kaminomi3/chara/)的角色造型重繪十六位角色和 2B PENCILS 五人組。
- 152–158 採用[トリリオンゲーム](https://trilliongame-anime.com/character/)十六位角色的重繪立繪、[LIAR GAME](https://www.liargame-anime.com/character/)三十四位與[ホテル・インヒューマンズ](https://hotel-inhumans.com/character.html)二十三位角色。
- 159–162 的《誰ソ彼ホテル》七位角色依提供的塚原音子截圖與[遊戲角色頁](https://se-ec.co.jp/appgames/tasokarehotel-re/character/neko-tsukahara/)重繪。

曲目 163〈未完成婚姻論〉使用 Dannie May 原唱音檔。七位人物中，五位依提供的截圖重繪，[ロボ子さん](https://hololive.hololivepro.com/talents/roboco-san/)與[水宮枢](https://hololive.hololivepro.com/talents/mizumiya-su/)使用 hololive 官方全身立繪。司賀りこ為封面人物。最後兩位暫按造型標示。

曲目 244〈世界でいちばん熱い夏〉（《八月のシンデレラナイン／真夏のサイレン》）新增 `hachinai` 群四人：有原翼、東雲龍、野崎夕姫、河北智恵。四張全身制服立繪取自[官方角色頁](https://hachinai.com/character)（原圖已含 alpha，存於 `assets/ref/hachinai/*-full.png`），`python3 tools/cutout-hachinai.py` 依 alpha 取最大連通塊、裁掉透明邊界並補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/hachinai-0.png`～`hachinai-3.png`，登錄 `cast.json` 的 `hachinai` 群（頭像編號 743–746），並合成 2×2 合圖 `assets/ref/hachinai/cover.png` 當歌詞 PV 的主視覺。

曲目 246〈Chance! & Revenge!〉（《幼なじみが絶対に負けないラブコメ》OP）新增 `osamake` 群五人：丸末晴、志田黒羽、可知白草、桃坂真理愛、甲斐哲彦。五張全身立繪取自[官方角色頁](https://osamake.com/character.html)（原圖已含 alpha，存於 `assets/ref/osamake/*-full.png`），`/usr/bin/python3 tools/cutout-osamake.py` 依 alpha 取最大連通塊、裁掉透明邊界並補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/osamake-0.png`～`osamake-4.png`，登錄 `cast.json` 的 `osamake` 群（頭像編號 747–751），並合成五人並排的 1600×720 合圖 `assets/ref/osamake/cover.png` 當歌詞 PV 的主視覺。曲目 248〈戦略的で予測不能なラブコメディのエンディング曲〉另用 `/usr/bin/python3 tools/build-osamake-ed-cover.py` 把黒羽、白草、真理愛、末晴排成 2×2 的 `assets/ref/osamake/ed-cover.png`，供該曲的封面使用。

曲目 249〈selfish〉（《乙女ゲー世界はモブに厳しい世界です》ED）新增 `mobseka` 群九人：リオン・フォウ・バルトファルト、オリヴィア、アンジェリカ・ラファ・レッドグレイブ、マリエ・フォウ・ラーファン、ユリウス・ラファ・ホルファート、ジルク・フィア・マーモリア、ブラッド・フォウ・フィールド、ルクシオン、クリス・フィア・アークライト。九張全身立繪取自[官方角色頁](https://mobseka.com/1st/character.html)（原圖已含 alpha，存於 `assets/ref/mobseka/*-full.png`），`python3 tools/cutout-mobseka.py` 依 alpha 取最大連通塊、裁掉透明邊界並補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/mobseka-0.png`～`mobseka-8.png`，登錄 `cast.json` 的 `mobseka` 群（頭像編號 752–760），並合成 3×3 的 1080×1080 合圖 `assets/ref/mobseka/cover.png` 當歌詞 PV 的主視覺。

播放清單的頭像來自同一批 PNG。歌詞 PV 依各曲的 cast 選角，人物 PV 另有屋頂、演出服和黃昏舞台三組造型。各組的「播放人物 PV」可直接進入對應分鏡。黃昏舞台使用九張獨立立繪。舞台、演出服、屋頂及學生會組依個別圖寬排列。

### 重建演出切圖

請使用 Node.js 和 sharp。於專案根目錄執行下列指令，既有的去背 PNG 即可重建圖庫，不需要原始合圖。

```sh
node tools/recut-cast.cjs
python3 tools/check-image-assets.py
node tools/test-song-categories.mjs
```

若要重新拆分演出原圖，使用 `node tools/recut-cast.cjs /path/to/live`。可提供完整資料夾或要替換的部分原圖。制服與便服使用 0、2、4、6、8、10 六張雙人 PNG，roof.png 為屋頂前三人，idola.png 與 idolb.png 為演出服。其餘 44 張以「組別-起始索引.png」命名，索引從 0 開始，拆分時按 `cast.json` 中各來源的人物順序排列。清單中的 live/ 是原圖來源標記，網站僅需 cast 目錄中的成品。

新增或更換其他切圖後，再執行一次重建指令更新頭像圖集和索引。保留角色排序和原本的 intact 設定。招財喵布布組有五位角色保留平舉雙臂的姿勢，供程式控制四肢。其餘角色以完整立繪演出。原圖座標依新圖更新。

## 舊版素材與擷取紀錄

月に向かって撃て十一人的透明角色卡已含 alpha，`tools/cutout-tsuki.py` 只保留每張卡的最大連通塊（人物本體），去掉左側名字與裝飾星，並拼成 `assets/ref/tsuki-group.png` 群像。

風の中的官方 OP 六人本身就是透明立繪，直接裁切即可；第七位單曲封面少女在封面裡被裁掉雙腿，改以內建 imagegen 參照封面補畫全身，再用 `tools/key-white-bg.py` 把白底填成 alpha，見 [kaze/README.md](kaze/README.md)。

ひまわりサーカス十人素材與內建 imagegen 去背提示見 [growup/README.md](growup/README.md)，執行 `node tools/build-growup.mjs` 可保留 alpha 重建切圖與 5×2 群像。

制服／便服十二人使用內建 imagegen 逐位重製，透明原圖、來源與完整提示見 [casual-remade/README.md](casual-remade/README.md)。執行 `node tools/build-casual-remade.mjs` 會保留 alpha 重建 `casual-0.png`～`casual-11.png`、`cast.json` 與 6×2 群像；`tools/cutout.mjs` 會略過此組舊色條切割，避免再次帶入鄰居殘片。

其他白底素材沿用 `tools/cutout.mjs` 的背景填充。屋頂與舞台使用內建 imagegen 分離背景，保留生成 PNG 的 alpha，再使用同一個切圖工具切分角色。屋頂與黃昏原切圖未補畫被其他人物遮擋的部位；新版制服／便服則補齊人物相接處的缺口。

## 招財喵布布八人（單張立繪）

目前七位人物已由使用者原圖以內建 imagegen 去背，索引 6、7 分別為新替換的 Claude 娘與 GPT 娘，透明圖與提示存於 [lucky-remade/README.md](lucky-remade/README.md)。執行 `node tools/rebuild-lucky.mjs` 或 `node tools/cutout-solo.mjs` 會保留新素材的 alpha 並重建群像；下列 Vision 遮罩與白底填充為早期處理記錄。

`assets/ref/lucky1.png`～`lucky8.png` 是一張一位角色的 T-pose 立繪，不是多人合圖，改用另一條工具鏈：

- 兩隻貓（`lucky5.png`、`lucky6.png`）的背景是場景照，先用 macOS Vision 的前景遮罩產生灰階 alpha，存成 `assets/ref/lucky5-matte.png`、`lucky6-matte.png`：

  ```sh
  python3 tools/matte-vision.py assets/ref/lucky5.png assets/ref/lucky5-matte.png
  ```

- 其餘六張是白／淺灰底，直接用邊緣背景填充去背。

  ```sh
  node tools/cutout-solo.mjs     # → assets/ref/cast/lucky-0.png … lucky-7.png
  node tools/build-group.mjs     # → assets/ref/lucky8.png（1920×1080 群像主視覺）
  ```

`build-group.mjs` 會印出 `pv.js` 的 `ARTS.lucky8.faces` 要用的臉部座標；主視覺是拼出來的，不是使用者提供的合圖。

## 屋頂透明圖層

保存於 `assets/ref/rooftop6-matte.png`。最終提示：

```text
Use case: background-extraction. Edit target: the six school-uniform anime characters on a rooftop. Remove ONLY the entire background (sky, plants, buildings, bench, floor, shadows) to actual alpha transparency. Keep EXACTLY the six original characters and the guitar: same pixels/linework, colors, faces, costumes, proportions, poses, positions, scale, and original 1536x1024 canvas. Preserve all six full bodies including every shoe and the leftmost extended hands. The central guitar remains with its owner. Remove background through all gaps between arms, hair, legs. No redraw, no new pose, no new costume, no labels, no background, no glow, no painted checkerboard. Output transparent PNG.
```

## 黃昏透明圖層

保存於 `assets/ref/stage9-matte.png`。最終提示：

```text
Use case: background-extraction. Edit target: nine anime idols in matching white-and-blue dresses at sunset. Remove ONLY all background (sunset sky, buildings, floor, reflections and shadows) to real alpha transparency. Preserve EXACTLY all nine original full-body characters including every shoe, raised hand, ribbons, flowing hair and detailed layered skirts. Match original linework, colors, faces, poses, positions and proportions. Keep original wide composition and 1774x887 canvas framing; no character clipped. No redraw, no new characters, no altered clothes, no text, no glow, no painted checkerboard. Make transparent all visible empty gaps between limbs and skirts. Output transparent PNG.
```

- 第 166 首起使用《[ドズル社 · ミックスナッツ](https://www.dozle.jp/members/)》角色圖庫，共 5 張立繪。

- 第 167 首起使用《[夢限大みゅーたいぷ](https://anime.bang-dream.com/yumemita/character/)》角色圖庫，共 9 張立繪。

- 第 174 首起使用《[ブルーロック](https://tv.bluelock-pr.com/tv1st/character/)》角色圖庫，共 26 張立繪。

- 第 176 首起使用《[キャプテン翼](https://www.tv-tokyo.co.jp/anime/captaintsubasa2018/chara/)》角色圖庫，共 24 張立繪。

- 第 186 首起使用《[美少年探偵団](https://bishonen-tanteidan.com/character/)》角色圖庫，共 12 張立繪。

- 第 191 首起使用《[BLEACH](https://bleach-anime.com/character/)》角色圖庫，共 98 張立繪。

- 第 206 首起使用《[乙女ゲームの破滅フラグしかない悪役令嬢に転生してしまった…](https://hamehura-anime.com/1st/character/)》角色圖庫，共 10 張立繪。

- 第 212 首起使用《[悪役令嬢レベル99 ～私は裏ボスですが魔王ではありません～](https://akuyakulv99-anime.com/chara/)》角色圖庫，共 7 張立繪。

- 第 216 首起使用《[クラスで２番目に可愛い女の子と友だちになった](https://kuranika.asmik-ace.co.jp/chara/)》角色圖庫，共 4 張立繪。

- 第 219 首起使用《[男女の友情は成立する？（いや、しないっ!!）](https://danjoru.com/)》角色圖庫，共 6 張立繪。

- 第 225 首起使用《[焼きたて!!ジャぱん](https://www.yakitate-japan.com/character/index.html)》角色圖庫，共 11 張立繪。

- 第 250 首〈喜劇〉使用《[SPY×FAMILY](https://spy-family.net/tvseries/)》官方角色頁的四張全身立繪（ロイド・ヨル・アーニャ・ボンド），原圖已含 alpha。

- 第 252 首〈色彩〉（《SPY×FAMILY》第2クール ED）另立 `spyfamily` 群四人：ロイド・フォージャー、アーニャ・フォージャー、ヨル・フォージャー、ユーリ・ブライア。四張全身立繪取自[官方角色頁](https://spy-family.net/tvseries/)（原圖已含 alpha，存於 `assets/ref/spyfamily/chara_*.png`），`/usr/bin/python3 tools/cutout-spyfamily.py` 依 alpha 取最大連通塊、裁掉透明邊界並補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/spyfamily-0.png`～`spyfamily-3.png`，登錄 `cast.json` 的 `spyfamily` 群（頭像編號 765–768），並合成 2×2 合圖 `assets/ref/spyfamily/cover.png` 當歌詞 PV 的主視覺。逐字時間軸由 `node tools/probe-shikisai.mjs`（每 5 秒開一個 30 秒視窗）與 `python3 tools/consensus-shikisai-asr.py`（逐字取各視窗的中位數）產生，再交給 `tools/build-fill.py` 排出中日雙語字幕。

- 第 256 首〈雨上がりのミライ〉（百瑠璃せいらん＆夢羽ヒメ＆庭咲ぴよ＆千鳥ひな）另立 `ameagari` 群四人。素材是官方 MV 的縮圖（插畫：くりもり 様，https://www.youtube.com/watch?v=xQwI0anfPVY），四人橫排在藍天網格背景前，畫面下方壓著標題字，存於 `assets/ref/ameagari/kv.png`。`python3 tools/cutout-ameagari.py` 先用 `tools/vision-cutout.swift`（macOS Vision 前景遮罩）把每個人去背（切到標題字以上就不會帶到字），再取最大連通塊、裁掉透明邊界並補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/ameagari-0.png`～`ameagari-3.png`，登錄 `cast.json` 的 `ameagari` 群（百瑠璃せいらん／千鳥ひな／庭咲ぴよ／夢羽ヒメ，頭像編號 841–844）。逐字時間軸由 `node tools/probe-ameagari.mjs`（整首帶歌詞提示詞跑 whisper-cli）、`node tools/probe-ameagari-multi.mjs`（每 5 秒開一個 30 秒視窗）與 `python3 tools/patch-ameagari-asr.py`（修正聽錯的字、rap 段落改用單窗重跑結果）產生，再交給 `tools/build-fill.py` 排出中日雙語字幕。

- 第 246 首〈星のダイアローグ〉（《少女☆歌劇 レヴュースタァライト -Re LIVE-》OP）使用[官方角色頁](https://revuestarlight.bushimo.jp/character/)的全體角色，共 33 張「レヴュー衣装」全身立繪，原圖自帶 alpha。`node tools/fetch-revue.mjs` 抓圖並讀出官方聲優，存於 `assets/ref/revue/<slug>-full.png`；`/usr/bin/python3 tools/cutout-revue.py` 依 alpha 取最大連通塊、裁掉透明邊界並補上與 `tools/recut-cast.cjs` 相同的留白，輸出 `assets/ref/cast/revue-0.png`～`revue-32.png`，登錄 `cast.json` 的 `revue` 群（頭像編號 845–877），並拼成四排的舞台合照 `assets/ref/revue/cover.png`（1920×1080）當歌詞 PV 的主視覺。

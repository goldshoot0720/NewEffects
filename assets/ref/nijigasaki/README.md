# 虹ヶ咲学園スクールアイドル同好会素材

- `cover.jpg`：使用者提供的《どこにいても君は君》專輯封面（12 人方塊圖，720×720）。
- `kanata-cover.jpg`：《どこにいても君は君》近江彼方盤封面（水下人魚造型，1200×1200），作為歌詞 PV 主視覺。
- `src/*.png`：12 位成員的官方全身立繪透明原圖（依官方日文名牌，無空格；外國人姓名使用官方間隔號「・」）：

| 立繪 | 角色 | CV | 官方立繪來源 |
| --- | --- | --- | --- |
| `nijigasaki-0.png` | 上原歩夢 | 大西亜玖璃 | 電視動畫角色立繪（制服） |
| `nijigasaki-1.png` | 中須かすみ | 相良茉優 | 電視動畫角色立繪（制服） |
| `nijigasaki-2.png` | 桜坂しずく | 前田佳織里 | 電視動畫角色立繪（制服） |
| `nijigasaki-3.png` | 朝香果林 | 久保田未夢 | 官方制服全身立繪 |
| `nijigasaki-4.png` | 宮下愛 | 村上奈津実 | 電視動畫角色立繪（制服） |
| `nijigasaki-5.png` | 近江彼方 | 鬼頭明里 | 官方制服全身立繪 |
| `nijigasaki-6.png` | 優木せつ菜 | 林鼓子 | 電視動畫角色立繪（制服） |
| `nijigasaki-7.png` | エマ・ヴェルデ | 指出毬亜 | 電視動畫角色立繪（制服） |
| `nijigasaki-8.png` | 天王寺璃奈 | 田中ちえ美 | 官方制服全身立繪（璃奈板） |
| `nijigasaki-9.png` | 三船栞子 | 小泉萌香 | 官方制服全身立繪 |
| `nijigasaki-10.png` | 鐘嵐珠 | 法元明菜 | 官方制服全身立繪 |
| `nijigasaki-11.png` | ミア・テイラー | 内田秀 | 官方制服全身立繪 |

立繪皆自帶透明背景、已擺好姿勢，登錄為 `cast.json` 的 `intact: true`，並以 `tools/register-nijigasaki-cast.py` 產出 `assets/ref/cast/nijigasaki-0..11.png` 與頭像格位 1039–1050。

## Daydream Mermaid

- 近江彼方（CV：鬼頭明里）個人曲，收錄於 2024 年 9 月 25 日發行的迷你專輯《どこにいても君は君》（Lantis），並為電影《ラブライブ！虹ヶ咲学園スクールアイドル同好会 完結編 第1章》插入歌。
- 作詞：Ayaka Miyake；作曲：Ereka Suzuki、Mash Tanaka；編曲：Mash Tanaka。
- 逐字時間由 `tools/build-daydream-mermaid.py` 產生；日文句對齊 Demucs 分離後人聲的 faster-whisper large-v3 詞級時間，英文鉤句以人聲起音、能量與相鄰日文錨點定窗，句內依音節與拍點分配。

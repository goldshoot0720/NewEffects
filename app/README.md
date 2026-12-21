# NewEffects 鋒兄劇場

[GitHub Releases 下載 1.0.3](https://github.com/goldshoot0720/NewEffects/releases/tag/apps-v1.0.3)

Avalonia 桌面版提供《退婚流》及《高考三級資訊處理榜首鋒兄小劇場》的離線繁體中文小說、漫畫、字級切換、章節選擇和翻頁。閱讀進度在本次啟動期間保留。平板橫放、直放或分割視窗時，會依可用寬度切換一欄、兩欄。

線上片庫和影片連至 NewEffects 正式站，需連網。兩部影片的配音與字幕支援國語、台語、客語、英語、日語、粵語。從「鋒兄音樂劇場」開啟《請叫我的名字》時，主持人開場和歌中人名、口白沿用所選語言，演唱保留日語。系統無法播放時可用「瀏覽器開啟」。

## 下載與安裝

| 平台 | 下載檔 | 使用方式 |
| --- | --- | --- |
| Windows x64 | NewEffects-win-x64.zip | 解壓整個資料夾，執行 NewEffects.Desktop.exe |
| Linux x64 | NewEffects-linux-x64.tar.gz | 解壓後在桌面環境執行 `./NewEffects.Desktop`，需中文字型 |
| macOS Apple Silicon | NewEffects-osx-arm64.zip | 解壓後開啟 NewEffects.app，採本機簽章，尚未經 Apple 公證 |
| Android 7 以上 | NewEffects-android.apk | 在裝置上開啟已簽署的 APK 安裝 |
| iOS 16 以上模擬器 | NewEffects-ios-simulator-arm64.zip | 在 Apple Silicon Mac 開啟 Xcode 的 Simulator，將解壓的 NewEffects.app 拖入模擬器 |
| iPhone、iPad | NewEffects-ios-Xcode.zip | 解壓整包，從 `native/ios/NewEffects.xcodeproj` 開啟。選擇 NewEffects target 的 Signing & Capabilities，指定自己的 Team 和可用的 Bundle Identifier，再選實機執行 |
| iOS 實機組建 | NewEffects-ios-arm64-unsigned.ipa | 未簽署，需使用有效的 Apple 憑證和描述檔重新簽署，無法直接點選安裝 |

原生 Android 使用 Java 與 Android SDK，原生 iOS 使用 SwiftUI。兩者都將插圖與文字保存在裝置內，按作品記住上次閱讀頁面。影片、歌詞 PV、音樂劇場與朗讀均在 App 內播放。點選「播放影片」或「線上朗讀」後會自動開始。從朗讀畫面返回時，閱讀器會停留在原本的章節或漫畫頁。

Android 書架的「播放影片」會直接開啟 App 內的 Android 原生播放器，支援六種配音、章節跳轉和全螢幕。想看程式碼影片或 Metal 版本，點「其他版本」即可在 App 內切換。首頁的 NewEffects 下方會顯示版本號。舊版使用者可直接安裝新版 APK 更新。

## 原生手機版建置

GitHub Actions 的 **NewEffects native mobile** 可選擇兩個平台一起或分開建置。發行時在本機用保管的 Android 金鑰簽署 release APK。之後更新請沿用同一把金鑰並增加 versionCode。測試用 APK 僅供模擬器使用。

在專案根目錄執行以下命令，先產生並檢查兩個平台共用的離線書庫。

```sh
node app/library.cjs --native
node app/native/check.cjs
# Android 需要 JDK 17、Gradle 8.11.1 和 Android SDK 35
gradle -p app/native/android assembleRelease
# iOS 需要 Mac、Xcode 和 XcodeGen
bash app/native/ios/package.sh
```

## 自動發行

此專案的簽署 Mac 已透過 Git 本機設定啟用 neweffects.autoRelease。掛鉤確認 main 推送成功後，若桌面或原生程式、離線書庫來源或插圖有異動，就會執行 bash app/release.sh。一般網站與說明文件變更不發 App 版本。可在簽署 Mac 以 git config --local neweffects.autoRelease false 暫停，以 true 恢復。

流程逐次增加 apps-v1.0.x 版號，在 Mac 建置三種桌面包，透過 GitHub Actions 編譯及測試原生手機版，接著在本機簽署 Android APK。簽署用的 android-release.p12 與 password 保存在 ~/.config/neweffects，請另作安全備份。建置需要 .NET 10、JDK 17、Node.js 和已登入的 GitHub CLI。安裝最新版本的 GitHub CLI，以便取得工作流程網址。

公開前會核對 main、建置提交、已上傳檔案的大小和 SHA-256。遇到錯誤時，到 .zwork/app-build 查看提交版本對應的紀錄。可在同一版 main 執行 bash app/release.sh 重試。它會沿用該次提交尚未公開的草稿，已公開的版本會跳過。

## Avalonia 開發與測試

在專案根目錄使用 .NET 10 SDK 及 Node.js 22 或更新版本。建置時會從 theater/ 讀取分鏡與中文內容並嵌入應用程式。檔案不包含影片。

```sh
dotnet run --project app/Desktop/Desktop.csproj
dotnet run --project app/Checks/Checks.csproj
mkdir -p .zwork/screens
dotnet run --project app/Checks/Checks.csproj -- .zwork/screens
```

測試遍歷兩部作品的所有章節與漫畫，並切換手機與平板尺寸。傳入目錄參數可輸出介面截圖。

## Avalonia 桌面版與舊版手機專案打包

原有的 NewEffects apps 工作流程保留 Avalonia 手機版供比較。GitHub Release 的原生手機版使用上方獨立流程。Windows 版解壓後執行 NewEffects.Desktop.exe，Linux 版執行 NewEffects.Desktop，需有桌面環境及中文字型。Mac 版在 Apple Silicon 上使用，解壓後開啟 NewEffects.app。Mac 包使用本機簽章，未經 Apple 公證。Android APK 為測試簽章，支援 ARM64 和 x64。iOS 壓縮檔供 Apple Silicon Mac 上的 iPhone 和 iPad 模擬器安裝，實機發行須另設 Apple 開發者簽章和描述檔。

```sh
bash app/package-mac.sh .zwork/packages
dotnet publish app/Desktop/Desktop.csproj -c Release -r win-x64 --self-contained true
dotnet publish app/Desktop/Desktop.csproj -c Release -r linux-x64 --self-contained true
# Android 需 Android SDK、JDK 和 .NET Android 工作負載
dotnet publish app/Android/Android.csproj -c Release -p:RunAOTCompilation=false
# iOS 需 Mac、對應的 Xcode 和 .NET iOS 工作負載
dotnet build app/iOS/iOS.csproj -c Debug -r iossimulator-arm64
```

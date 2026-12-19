# NewEffects 鋒兄劇場

Avalonia 共用介面提供《退婚流》及《高考三級資訊處理榜首鋒兄小劇場》的離線繁體中文小說、漫畫、字級切換、章節選擇和翻頁。閱讀進度在本次啟動期間保留。平板橫放、直放或分割視窗時，會依可用寬度切換一欄、兩欄。

線上片庫和影片連至 NewEffects 正式站，需連網。兩部影片的配音與字幕支援國語、台語、客語、英語、日語、粵語。從「鋒兄音樂劇場」開啟《請叫我的名字》時，主持人開場和歌中人名、口白沿用所選語言，演唱保留日語。系統無法播放時可用「瀏覽器開啟」。

## 開發與測試

在專案根目錄使用 .NET 10 SDK 及 Node.js 22 或更新版本。建置時會從 theater/ 讀取分鏡與中文內容並嵌入應用程式。檔案不包含影片。

```sh
dotnet run --project app/Desktop/Desktop.csproj
dotnet run --project app/Checks/Checks.csproj
mkdir -p .zwork/screens
dotnet run --project app/Checks/Checks.csproj -- .zwork/screens
```

測試遍歷兩部作品的所有章節與漫畫，並切換手機與平板尺寸。傳入目錄參數可輸出介面截圖。

## 打包

在 GitHub Actions 選取 NewEffects apps 並手動執行即可分別打包。Windows 版解壓後執行 NewEffects.Desktop.exe，Linux 版執行 NewEffects.Desktop，需有桌面環境及中文字型。Mac 版在 Apple Silicon 上使用，解壓後開啟 NewEffects.app。Mac 包使用本機簽章，未經 Apple 公證。Android APK 為測試簽章，支援 ARM64 和 x64。iOS 壓縮檔供 Apple Silicon Mac 上的 iPhone 和 iPad 模擬器安裝，實機發行須另設 Apple 開發者簽章和描述檔。

```sh
bash app/package-mac.sh .zwork/packages
dotnet publish app/Desktop/Desktop.csproj -c Release -r win-x64 --self-contained true
dotnet publish app/Desktop/Desktop.csproj -c Release -r linux-x64 --self-contained true
# Android 需 Android SDK、JDK 和 .NET Android 工作負載
dotnet publish app/Android/Android.csproj -c Release -p:RunAOTCompilation=false
# iOS 需 Mac、對應的 Xcode 和 .NET iOS 工作負載
dotnet build app/iOS/iOS.csproj -c Debug -r iossimulator-arm64
```

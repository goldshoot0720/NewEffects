import SwiftUI
import UIKit
import WebKit

private struct Panel: Decodable {
    let file, words: String
    let x, y, w, h: CGFloat

    func artwork() -> UIImage? {
        let path = Library.root.appendingPathComponent(file).path
        guard let original = UIImage(contentsOfFile: path)?.cgImage else { return nil }
        let width = CGFloat(original.width), height = CGFloat(original.height)
        let rect = CGRect(x: x * width, y: y * height, width: w * width, height: h * height)
        guard let cut = original.cropping(to: rect) else { return nil }
        return UIImage(cgImage: cut)
    }
}

private struct Chapter: Decodable {
    let title, prose: String
    let panels: [Panel]
    let ending: String?
}

private struct Book: Identifiable, Decodable {
    let id, title: String
    let pages: [Chapter]
    var cover: Panel { pages[0].panels[id == "engagement" ? 3 : 0] }
}

private enum Library {
    static let root = Bundle.main.bundleURL.appendingPathComponent("Library")
    static let books: [Book] = {
        do {
            let data = try Data(contentsOf: root.appendingPathComponent("library.json"))
            return try JSONDecoder().decode([Book].self, from: data)
        } catch {
            print("NewEffects: \(error)")
            return []
        }
    }()
    static func site(_ path: String) -> URL { URL(string: "https://neweffects.vercel.app/" + path)! }
    static let languages = [("zh-TW", "國語"), ("nan", "台語"), ("hak", "客語"),
                            ("en", "英語"), ("ja", "日語"), ("yue", "粵語")]
}

@main
struct NewEffectsApp: App {
    var body: some Scene {
        WindowGroup {
            NavigationStack { Shelf() }
                .tint(Color(red: 0.36, green: 0.27, blue: 0.79))
        }
    }
}

private struct Artwork: View {
    let panel: Panel
    @State private var picture: UIImage?
    var body: some View {
        Color.secondary.opacity(0.08).aspectRatio(16.0 / 9.0, contentMode: .fit)
            .overlay {
                if let picture {
                    Image(uiImage: picture).resizable().scaledToFill()
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .accessibilityHidden(true)
            .task(id: "\(panel.file)-\(panel.x)-\(panel.y)") {
                picture = panel.artwork()
            }
    }
}

private struct Shelf: View {
    @AppStorage("filmLanguage") private var language = "zh-TW"
    private let links = [("歌詞 PV", "pv.html"), ("人物 PV", "pv.html?mode=characters"),
                         ("鋒兄音樂劇場", "theater.html#music"), ("鋒兄劇場", "theater.html#story"),
                         ("角色圖鑑", "characters.html"), ("人物切圖", "cast.html"),
                         ("關於 NewEffects", "about.html")]
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Text("鋒兄劇場").font(.largeTitle.bold())
                Text("小說與漫畫可離線閱讀。影片和朗讀需連網。")
                    .foregroundStyle(.secondary).font(.subheadline)
                if Library.books.isEmpty { Text("無法載入離線書庫。") }
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 280), spacing: 24)], alignment: .leading, spacing: 28) {
                    ForEach(Library.books) { book in
                        feature(book)
                    }
                }
                Divider()
                Text("線上片庫").font(.title2.bold())
                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], alignment: .leading, spacing: 12) {
                    ForEach(links, id: \.1) { name, path in
                        NavigationLink {
                            OnlinePlayer(url: Library.site(path))
                        } label: {
                            Text(name).frame(minHeight: 44)
                        }
                    }
                }.font(.subheadline.weight(.medium))
            }
            .padding(18).frame(maxWidth: 1080)
        }
        .navigationTitle("NewEffects").navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .navigationBarTrailing) {
                Picker("影片語言", selection: $language) {
                    ForEach(Library.languages, id: \.0) { code, name in Text(name).tag(code) }
                }.pickerStyle(.menu)
            }
        }
        .onAppear {
            if Library.books.count == 2 && Library.books.allSatisfy({ $0.cover.artwork() != nil }) {
                FileHandle.standardOutput.write(Data("NewEffects native library ready\n".utf8))
            }
        }
    }

    private func feature(_ book: Book) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Artwork(panel: book.cover)
            Text(book.title).font(.title3.bold()).fixedSize(horizontal: false, vertical: true)
            Text("小說 \(book.pages.count) 章　全彩漫畫 \(book.pages.count) 頁")
                .font(.subheadline).foregroundStyle(.secondary)
            HStack {
                NavigationLink("播放影片") {
                    OnlinePlayer(url: Library.site("theater.html?autoplay=1&lang=\(language)#\(book.id)"))
                }.buttonStyle(.borderedProminent)
                NavigationLink("小說") { Reader(book: book, comic: false) }
                NavigationLink("漫畫") { Reader(book: book, comic: true) }
            }.buttonStyle(.bordered).controlSize(.large)
        }
    }
}

private struct Reader: View {
    let book: Book
    @State private var comic: Bool
    @State private var index: Int
    @State private var listening = false
    @AppStorage("textSize") private var size = 20
    private var chapter: Chapter { book.pages[index] }
    private var unit: String { comic ? "頁" : "章" }
    private var link: URL {
        let mode = comic ? "comic" : "novel"
        return Library.site("theater.html?autoplay=1&version=\(mode)&page=\(index+1)#\(book.id)")
    }

    init(book: Book, comic: Bool) {
        self.book = book
        _comic = State(initialValue: comic)
        let saved = UserDefaults.standard.integer(forKey: book.id)
        _index = State(initialValue: book.pages.indices.contains(saved) ? saved : 0)
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Picker("目錄", selection: $index) {
                    ForEach(book.pages.indices, id: \.self) { i in
                        Text("\(i+1)　\(book.pages[i].title)").tag(i)
                    }
                }.pickerStyle(.menu)
                Text(chapter.title).font(.largeTitle.bold())
                if comic {
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 280), spacing: 18)], spacing: 22) {
                        ForEach(chapter.panels.indices, id: \.self) { i in
                            let panel = chapter.panels[i]
                            VStack(alignment: .leading, spacing: 8) {
                                Artwork(panel: panel)
                                Text(panel.words.replacingOccurrences(of: "›", with: "　"))
                                    .font(.headline).fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                } else {
                    Artwork(panel: chapter.panels[0])
                    Text(chapter.prose).font(.system(size: CGFloat(size), design: .serif))
                        .lineSpacing(10).textSelection(.enabled)
                }
                if let ending = chapter.ending { Text(ending).bold().foregroundStyle(.secondary) }
            }
            .frame(maxWidth: comic ? 1080 : 740, alignment: .leading).padding(18)
        }
        .id("\(index)-\(comic)")
        .navigationTitle(book.title).navigationBarTitleDisplayMode(.inline)
        .navigationDestination(isPresented: $listening) { OnlinePlayer(url: link) }
        .toolbar {
            ToolbarItem(placement: .navigationBarTrailing) {
                Menu {
                    Button(comic ? "讀小說" : "看漫畫") { comic.toggle() }
                    if !comic {
                        Picker("字級", selection: $size) {
                            ForEach([17,20,23,26], id: \.self) { value in Text("\(value)").tag(value) }
                        }
                    }
                    Button("線上朗讀") { listening = true }
                } label: { Label("閱讀選項", systemImage: "ellipsis.circle") }
            }
        }
        .safeAreaInset(edge: .bottom) {
            HStack {
                Button("上一\(unit)") { index -= 1 }.disabled(index == 0)
                Spacer()
                Text("\(index+1) / \(book.pages.count)").monospacedDigit()
                Spacer()
                Button(index+1 == book.pages.count ? "回到開頭" : "下一\(unit)") {
                    index = (index+1) % book.pages.count
                }
            }.buttonStyle(.bordered).controlSize(.large).padding(12).background(.regularMaterial)
        }
        .onChange(of: index) { value in UserDefaults.standard.set(value, forKey: book.id) }
    }
}

private struct OnlinePlayer: View {
    let url: URL
    @State private var failed = false
    @State private var reload = 0

    var body: some View {
        Group {
            if failed {
                Text("載入失敗，請檢查網路連線後重新載入。").padding()
            } else {
                PlayerPage(url: url, failed: $failed).id(reload)
            }
        }
        .navigationTitle("NewEffects").navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .navigationBarTrailing) {
                Button("重新載入") { reload += 1; failed = false }
            }
        }
    }
}

private struct PlayerPage: UIViewRepresentable {
    let url: URL
    @Binding var failed: Bool

    final class Coordinator: NSObject, WKNavigationDelegate {
        let page: PlayerPage
        init(_ page: PlayerPage) { self.page = page }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let target = action.request.url, target.scheme == "https",
                  target.host == page.url.host, (target.port ?? 443) == 443 else {
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                     withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { page.failed = true }
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { page.failed = true }
        }
    }

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.load(URLRequest(url: url))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
        view.navigationDelegate = nil
        view.pauseAllMediaPlayback(completionHandler: nil)
        view.stopLoading()
    }
}

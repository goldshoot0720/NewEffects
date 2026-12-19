using Avalonia.Interactivity;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Input;
using Avalonia.Layout;
using Avalonia.Media;
using Avalonia.Media.Imaging;

namespace NewEffects;

public sealed class TheaterView : UserControl
{
    static readonly IBrush Ink = Brush.Parse("#231F35"), Accent = Brush.Parse("#5944C6"),
        Muted = Brush.Parse("#615C73"), Tint = Brush.Parse("#EEEAFB"), Paper = Brush.Parse("#FAF9F6");
    readonly Book[] books = Library.Load();
    readonly Dictionary<string, Bitmap> images = new();
    readonly Dictionary<string, int> positions = new();
    readonly Grid shell = new() { RowDefinitions = new("Auto,*"), Background = Paper };
    readonly ContentControl bar = new() { HorizontalContentAlignment = HorizontalAlignment.Stretch };
    readonly ContentControl main = new() { HorizontalContentAlignment = HorizontalAlignment.Stretch, VerticalContentAlignment = VerticalAlignment.Stretch };
    static readonly (string Code, string Label)[] locales =
    [
        ("zh-TW", "國語"), ("nan", "台語"), ("hak", "客語"),
        ("en", "English"), ("ja", "日本語"), ("yue", "粵語")
    ];
    int language, textSize = 20;
    Book? book;
    bool comics;
    NativeWebView? browser;
    UniformGrid? responsive;
    TopLevel? top;

    public TheaterView()
    {
        // Let the top level apply the system insets once, including on rotation.
        TopLevel.SetAutoSafeAreaPadding(this, true);
        Grid.SetRow(main, 1);
        shell.Children.Add(bar);
        shell.Children.Add(main);
        Content = shell;
        shell.SizeChanged += (_, _) => Resize();
        AttachedToVisualTree += (_, _) =>
        {
            top = TopLevel.GetTopLevel(this);
            if (top == null) return;
            top.BackRequested += Back;
        };
        DetachedFromVisualTree += (_, _) =>
        {
            if (top != null) top.BackRequested -= Back;
        };
#if DEBUG
        if (OperatingSystem.IsIOS()) Loaded += (_, _) => Console.WriteLine("NewEffects theater ready");
#endif
        Home();
    }

    void Back(object? sender, RoutedEventArgs args)
    {
        if (book == null && browser == null) return;
        Home();
        args.Handled = true;
    }

    void Resize()
    {
        if (responsive != null) responsive.Columns = shell.Bounds.Width >= 740 ? 2 : 1;
    }

    static TextBlock Text(string value, double size, IBrush? color = null, bool bold = false) =>
        new() { Text = value, FontSize = size, Foreground = color ?? Ink,
            TextWrapping = TextWrapping.Wrap, FontWeight = bold ? FontWeight.SemiBold : FontWeight.Normal,
            VerticalAlignment = VerticalAlignment.Center };

    static Button ActionButton(string title, Action onClick, bool primary = false)
    {
        var button = new Button
        {
            Content = title, CornerRadius = new CornerRadius(9), MinHeight = 44,
            FontSize = 15, FontWeight = FontWeight.SemiBold,
            HorizontalContentAlignment = HorizontalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Stretch,
            Padding = new Thickness(6, 7), BorderThickness = new Thickness(0),
            Foreground = primary ? Brushes.White : Accent, Background = primary ? Accent : Tint
        };
        button.Click += (_, _) => onClick();
        return button;
    }

    void Header(Control left, Control right)
    {
        var row = new Grid { ColumnDefinitions = new("*,Auto"), Margin = new Thickness(12,8), ColumnSpacing = 8 };
        Grid.SetColumn(right, 1);
        row.Children.Add(left);
        row.Children.Add(right);
        bar.Content = row;
    }

    static StackPanel Stack(int gap = 12) => new() { Spacing = gap };
    static ScrollViewer Scroll(Control view) => new()
    {
        Content = view, HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled,
        VerticalScrollBarVisibility = ScrollBarVisibility.Auto
    };
    static Border Card(Control content) => new()
    {
        Child = content, Background = Brushes.White, CornerRadius = new CornerRadius(14),
        Padding = new Thickness(14), Margin = new Thickness(6), ClipToBounds = true
    };
    Image Picture(PanelArt panel) => new()
    {
        Source = Library.Picture(panel, images), Stretch = Stretch.Uniform,
        HorizontalAlignment = HorizontalAlignment.Stretch, MaxHeight = 360
    };

    void Reset()
    {
        if (browser != null) browser.Navigate(new Uri("about:blank"));
        main.Content = null;
        browser = null;
        book = null;
        responsive = null;
        foreach (var image in images.Values) image.Dispose();
        images.Clear();
    }

    public void Home()
    {
        Reset();
        var langs = new ComboBox { ItemsSource = locales.Select(locale => locale.Label).ToArray(),
            SelectedIndex = language, MinWidth = 115, MinHeight = 44 };
        Avalonia.Automation.AutomationProperties.SetName(langs, "影片配音與字幕");
        langs.SelectionChanged += (_, _) => language = Math.Max(0, langs.SelectedIndex);
        Header(Text("NewEffects", 23, Accent, true), langs);
        var list = Stack(8);
        list.MaxWidth = 1160;
        list.Margin = new Thickness(8, 4, 8, 28);
        list.Children.Add(Text("鋒兄劇場", 27, Ink, true));
        list.Children.Add(Text("影片可切換配音與字幕，小說和漫畫可離線閱讀。", 15, Muted));
        responsive = new UniformGrid();
        Resize();
        void Play(string id) => Online($"theater.html?lang={locales[language].Code}#{id}");
        foreach (var item in books)
        {
            var story = Stack();
            story.Children.Add(Picture(item.Pages[0].Panels[item.Id == "engagement" ? 3 : 0]));
            story.Children.Add(Text(item.Title, 20, Ink, true));
            story.Children.Add(Text($"{item.Pages.Length} 章小說　·　{item.Pages.Length} 頁全彩漫畫", 14, Muted));
            var actions = new UniformGrid { Columns = 3, ColumnSpacing = 7 };
            actions.Children.Add(ActionButton("播放影片", () => Play(item.Id), true));
            actions.Children.Add(ActionButton("小說", () => Read(item, false)));
            actions.Children.Add(ActionButton("漫畫", () => Read(item, true)));
            story.Children.Add(actions);
            responsive.Children.Add(Card(story));
        }
        list.Children.Add(responsive);
        list.Children.Add(Text("線上片庫", 20, Ink, true));
        var links = new UniformGrid { Columns = 2, RowSpacing = 8, ColumnSpacing = 8, Margin = new Thickness(6) };
        void AddLink(string label, Action open) => links.Children.Add(ActionButton(label, open));
        AddLink("歌詞 PV", () => Online("pv.html"));
        AddLink("人物 PV", () => Online("pv.html?mode=characters"));
        AddLink("鋒兄音樂劇場", () => Play("duet"));
        AddLink("鋒兄劇場", () => Play("exam"));
        AddLink("角色圖鑑", () => Online("characters.html"));
        AddLink("人物切圖", () => Online("cast.html"));
        list.Children.Add(links);
        main.Content = Scroll(list);
    }

    void Online(string path)
    {
        Reset();
        var uri = Library.Site(path);
        var external = ActionButton("瀏覽器開啟", () => { if (top != null) _ = top.Launcher.LaunchUriAsync(uri); });
        Header(ActionButton("‹ 片庫", Home), external);
        var web = new NativeWebView();
        browser = web;
        web.NavigationCompleted += (_, args) =>
        {
            if (browser == web && !args.IsSuccess)
                main.Content = Card(Text("無法載入影片，請確認網路連線，或改用瀏覽器開啟。小說與漫畫可離線閱讀。", 18));
        };
        main.Content = web;
        web.Source = uri;
    }

    public void Read(Book item, bool comic, int? target = null)
    {
        Reset();
        book = item;
        comics = comic;
        var at = Math.Clamp(target ?? positions.GetValueOrDefault(item.Id), 0, item.Pages.Length - 1);
        positions[item.Id] = at;
        var page = item.Pages[at];
        var nav = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 6 };
        if (!comic)
            nav.Children.Add(ActionButton("字級 " + textSize, () => { textSize = textSize == 26 ? 17 : textSize + 3; Read(item, false); }));
        nav.Children.Add(ActionButton(comic ? "讀小說" : "看漫畫", () => Read(item, !comic)));
        Header(ActionButton("‹ 片庫", Home), nav);
        var body = Stack(10);
        body.Margin = new Thickness(12, 0, 12, 18);
        body.MaxWidth = comic ? 1080 : 760;
        body.Children.Add(Text(item.Title, 14, Muted));
        var selector = new ComboBox
        {
            ItemsSource = item.Pages.Select((p, i) => $"{i + 1:00}　{p.Title}").ToArray(),
            SelectedIndex = at, HorizontalAlignment = HorizontalAlignment.Stretch, MinHeight = 44
        };
        selector.SelectionChanged += (_, _) =>
        {
            if (selector.SelectedIndex >= 0 && selector.SelectedIndex != at && book == item)
                Read(item, comic, selector.SelectedIndex);
        };
        body.Children.Add(selector);
        if (comic)
        {
            responsive = new UniformGrid();
            Resize();
            foreach (var panel in page.Panels)
            {
                var panelView = Stack(8);
                panelView.Children.Add(Picture(panel));
                panelView.Children.Add(Text(panel.Words.Replace("›", "　"), 17, Ink, true));
                responsive.Children.Add(Card(panelView));
            }
            body.Children.Add(responsive);
        }
        else
        {
            body.Children.Add(Picture(page.Panels[0]));
            foreach (var paragraph in page.Prose.Split('\n'))
            {
                var text = Text(paragraph, textSize);
                text.LineHeight = textSize * 1.78;
                body.Children.Add(text);
            }
        }
        if (page.Ending != null) body.Children.Add(Text(page.Ending, 32, Accent, true));
        var foot = new Grid { ColumnDefinitions = new("*,Auto,*"), ColumnSpacing = 12, Margin = new Thickness(0, 8) };
        var prev = ActionButton(comic ? "上一頁" : "上一章", () => Read(item, comic, at - 1));
        prev.IsEnabled = at > 0;
        var counter = Text($"{at + 1} / {item.Pages.Length}", 15, Muted);
        var next = ActionButton(at == item.Pages.Length - 1 ? "回到開頭" : comic ? "下一頁" : "下一章",
            () => Read(item, comic, (at + 1) % item.Pages.Length), true);
        Grid.SetColumn(counter, 1);
        Grid.SetColumn(next, 2);
        foot.Children.Add(prev);
        foot.Children.Add(counter);
        foot.Children.Add(next);
        var reader = new Grid { RowDefinitions = new("*,Auto"), Margin = new Thickness(4, 0, 4, 4) };
        Grid.SetRow(foot, 1);
        reader.Children.Add(Scroll(body));
        reader.Children.Add(foot);
        main.Content = reader;
    }

    protected override void OnKeyDown(KeyEventArgs e)
    {
        base.OnKeyDown(e);
        if (e.Handled || book == null || e.Source is ComboBox) return;
        if (e.Key is Key.Left or Key.Right)
        {
            Read(book, comics, positions[book.Id] + (e.Key == Key.Left ? -1 : 1));
            e.Handled = true;
        }
    }
}

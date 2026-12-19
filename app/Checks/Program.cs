using Avalonia;
using Avalonia.Controls;
using Avalonia.Headless;
using Avalonia.Threading;
using Avalonia.VisualTree;
using NewEffects;

AppBuilder.Configure<TheaterApp>().UseSkia()
    .UseHeadless(new AvaloniaHeadlessPlatformOptions { UseHeadlessDrawing = false })
    .SetupWithoutStarting();
var view = new TheaterView();
var window = new Window { Width = 390, Height = 844, Content = view };
window.Show();
void Capture(string name)
{
    Dispatcher.UIThread.RunJobs();
    using var frame = window.CaptureRenderedFrame() ?? throw new Exception("No application frame.");
    if (args.Length != 0) frame.Save(Path.Combine(args[0], name + ".png"), Avalonia.Media.Imaging.PngBitmapEncoderOptions.Default);
    foreach (var button in view.GetVisualDescendants().OfType<Button>())
        if (button.IsVisible && button.Bounds.Width <= 0) throw new Exception("Missing control");
}
Capture("home");
foreach (var (width, height) in new[] { (320, 640), (768, 1024), (932, 430), (1024, 768) })
{
    window.Width = width;
    window.Height = height;
    Capture($"home-{width}");
    var stories = view.GetVisualDescendants().OfType<Avalonia.Controls.Primitives.UniformGrid>().First();
    if (stories.Columns != (width >= 740 ? 2 : 1)) throw new Exception($"Card columns at {width}");
    foreach (var item in Library.Load())
    {
        view.Read(item, true, 1);
        Capture($"{item.Id}-panels-{width}");
        view.Read(item, false, 1);
        Capture($"{item.Id}-chapter-{width}");
        view.Home();
    }
}
window.Width = 390;
window.Height = 844;
foreach (var item in Library.Load())
{
    var total = item.Pages.Sum(page => page.Panels.Length);
    if (total != (item.Id == "exam" ? 64 : 73)) throw new Exception(item.Id);
    for (int i = 0; i < item.Pages.Length; i++)
    {
        view.Read(item, true, i);
        view.Read(item, false, i);
    }
    view.Read(item, false, 0);
    Capture(item.Id + "-novel");
    window.Width = 920;
    view.Read(item, true, 0);
    Capture(item.Id + "-comic");
    view.Home();
    Capture("desktop");
    window.Width = 390;
    Console.WriteLine($"{item.Id} • {item.Pages.Length} chapters, {total} panels");
}
window.Close();

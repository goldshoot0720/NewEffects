using Avalonia;
using NewEffects;

internal static class Program
{
    [STAThread]
    public static void Main(string[] args) =>
        AppBuilder.Configure<TheaterApp>().UsePlatformDetect().StartWithClassicDesktopLifetime(args);
}

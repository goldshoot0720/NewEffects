using Avalonia.iOS;
using Foundation;
using NewEffects;
using UIKit;

[Register("AppDelegate")]
public sealed class AppDelegate : AvaloniaAppDelegate<TheaterApp> { }

public static class Program
{
    public static void Main(string[] args) => UIApplication.Main(args, null, typeof(AppDelegate));
}

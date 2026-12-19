using Avalonia.iOS;
using Foundation;
using UIKit;

namespace NewEffects.iOS;

[Register("NewEffectsAppDelegate")]
public partial class AppDelegate : AvaloniaAppDelegate<TheaterApp> { }

public static class Program
{
    public static void Main(string[] args) => UIApplication.Main(args, null, typeof(AppDelegate));
}

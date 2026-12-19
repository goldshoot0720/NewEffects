using System.Runtime.InteropServices;
using Avalonia.iOS;
using Foundation;
using SkiaSharp;
using UIKit;

namespace NewEffects.iOS;

[Register("NewEffectsAppDelegate")]
public partial class AppDelegate : AvaloniaAppDelegate<TheaterApp> { }

public static class Program
{
    public static void Main(string[] args)
    {
        // When the SDK targets an older iOS version than SkiaSharp's iOS assembly,
        // NuGet selects the portable assembly. Its imports use the bare library name.
        NativeLibrary.SetDllImportResolver(typeof(SKImageInfo).Assembly, (name, _, _) =>
            name == "libSkiaSharp"
                ? NativeLibrary.Load(Path.Combine(NSBundle.MainBundle.BundlePath,
                    "Frameworks", "libSkiaSharp.framework", "libSkiaSharp"))
                : IntPtr.Zero);
        UIApplication.Main(args, null, typeof(AppDelegate));
    }
}

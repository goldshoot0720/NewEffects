using Android.App;
using Android.Content.PM;
using Android.Runtime;
using Avalonia.Android;
using NewEffects;

[Application]
public sealed class TheaterApplication : AvaloniaAndroidApplication<TheaterApp>
{
    public TheaterApplication(IntPtr handle, JniHandleOwnership transfer) : base(handle, transfer) { }
}

[Activity(Name = "com.goldshoot0720.neweffects.MainActivity", Label = "NewEffects", MainLauncher = true, Exported = true,
    Theme = "@android:style/Theme.Material.Light.NoActionBar",
    ConfigurationChanges = ConfigChanges.Orientation | ConfigChanges.ScreenSize |
        ConfigChanges.UiMode | ConfigChanges.SmallestScreenSize | ConfigChanges.KeyboardHidden)]
public sealed class MainActivity : AvaloniaMainActivity { }

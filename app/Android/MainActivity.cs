using Android.App;
using Android.Content.PM;
using Avalonia.Android;
using NewEffects;

[Activity(Label = "NewEffects", MainLauncher = true, Exported = true,
    Theme = "@android:style/Theme.Material.Light.NoActionBar",
    ConfigurationChanges = ConfigChanges.Orientation | ConfigChanges.ScreenSize |
        ConfigChanges.UiMode | ConfigChanges.SmallestScreenSize | ConfigChanges.KeyboardHidden)]
public sealed class MainActivity : AvaloniaMainActivity<TheaterApp> { }

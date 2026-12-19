using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Styling;
using Avalonia.Themes.Fluent;

namespace NewEffects;

public sealed class TheaterApp : Application
{
    public override void Initialize()
    {
        Styles.Add(new FluentTheme());
        RequestedThemeVariant = ThemeVariant.Light;
    }

    public override void OnFrameworkInitializationCompleted()
    {
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
            desktop.MainWindow = new Window
            {
                Width = 1120, Height = 810, MinWidth = 360, MinHeight = 520,
                Title = "NewEffects · 鋒兄劇場", Content = new TheaterView()
            };
        else if (ApplicationLifetime is IActivityApplicationLifetime activities)
            activities.MainViewFactory = () => new TheaterView();
        else if (ApplicationLifetime is ISingleViewApplicationLifetime mobile)
            mobile.MainView = new TheaterView();
        base.OnFrameworkInitializationCompleted();
    }
}

using System.Text.Json;
using System.Text.Json.Serialization;
using Avalonia;
using Avalonia.Media.Imaging;

namespace NewEffects;

public record PanelArt(string File, double X, double Y, double W, double H, string Words);
public record Chapter(string Title, string Prose, PanelArt[] Panels, string? Ending);
public record Book(string Id, string Title, string Subtitle, Chapter[] Pages);

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(Book[]))]
internal partial class LibraryContext : JsonSerializerContext { }

public static class Library
{
    private static Stream Open(string name) =>
        typeof(Library).Assembly.GetManifestResourceStream(name) ?? throw new FileNotFoundException(name);

    public static Book[] Load()
    {
        using var json = Open("library.json");
        return JsonSerializer.Deserialize(json, LibraryContext.Default.BookArray)!;
    }

    public static CroppedBitmap Picture(PanelArt panel, IDictionary<string, Bitmap> cache)
    {
        if (!cache.TryGetValue(panel.File, out var source))
        {
            using var stream = Open(panel.File);
            cache.Add(panel.File, source = Bitmap.DecodeToWidth(stream, 1440));
        }
        var size = source.PixelSize;
        return new CroppedBitmap(source, new PixelRect((int)(panel.X * size.Width),
            (int)(panel.Y * size.Height), (int)(panel.W * size.Width), (int)(panel.H * size.Height)));
    }

    public static Uri Site(string path) => new(new Uri("https://neweffects.vercel.app/"), path);
}

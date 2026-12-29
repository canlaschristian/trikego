namespace TrikeGo.Domain.Tests;

/// <summary>The files of this repository that a test reads as they are.</summary>
internal static class Repository
{
    public static string PathOf(params string[] parts) => Path.Combine([Root(), .. parts]);

    private static string Root()
    {
        var folder = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(folder.FullName, "TrikeGo.slnx")))
        {
            folder = folder.Parent ?? throw new InvalidOperationException("No TrikeGo.slnx above the tests.");
        }

        return folder.FullName;
    }
}

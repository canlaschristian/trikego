namespace TrikeGo.Application.About;

public sealed record AboutResponse(string Name, string Version);

/// <summary>Name and version of the app, for the small print of the start page.</summary>
public sealed class GetAbout
{
    // The number comes from Directory.Build.props.
    private static readonly string Version = typeof(GetAbout).Assembly.GetName().Version!.ToString(3);

    public AboutResponse Handle() => new("TrikeGo", Version);
}

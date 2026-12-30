namespace TrikeGo.Domain;

/// <summary>The stored way from one stop to another, with the line that a trike follows (STOP-2).</summary>
public sealed class Route(string from, string to, int metres, IReadOnlyList<GeoPoint> line)
{
    public string From { get; } = from;

    public string To { get; } = to;

    public int Metres { get; } = metres;

    /// <summary>How long a trike takes at demo speed.</summary>
    public TimeSpan Duration => throw new NotImplementedException();

    /// <summary>Where a trike is that left this long ago (MOVE-2).</summary>
    public GeoPoint PointAfter(TimeSpan time) => throw new NotImplementedException();
}

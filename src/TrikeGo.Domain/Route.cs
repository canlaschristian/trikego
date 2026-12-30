namespace TrikeGo.Domain;

/// <summary>The stored way from one stop to another, with the line that a trike follows (STOP-2).</summary>
public sealed class Route
{
    /// <summary>Eight times 20 km/h, in metres per second (docs/spec.md, section 2).</summary>
    private const double DemoSpeed = 8 * 20 / 3.6;

    private readonly IReadOnlyList<GeoPoint> _line;

    /// <summary>For each point of the line, how long the line is up to there.</summary>
    private readonly double[] _lengths;

    public Route(string from, string to, int metres, IReadOnlyList<GeoPoint> line)
    {
        From = from;
        To = to;
        Metres = metres;
        _line = line;
        _lengths = new double[line.Count];
        for (var index = 1; index < line.Count; index++)
        {
            _lengths[index] = _lengths[index - 1] + Length(line[index - 1], line[index]);
        }
    }

    public string From { get; }

    public string To { get; }

    public int Metres { get; }

    /// <summary>How long a trike takes at demo speed.</summary>
    public TimeSpan Duration => TimeSpan.FromSeconds(Metres / DemoSpeed);

    /// <summary>Where a trike is that left this long ago (MOVE-2).</summary>
    public GeoPoint PointAfter(TimeSpan time)
    {
        if (time <= TimeSpan.Zero)
        {
            return _line[0];
        }

        if (time >= Duration)
        {
            return _line[^1];
        }

        // The first point that still lies ahead. It is never as far as the point before it, although
        // stored lines name some points twice. So nothing is divided by 0 here.
        var driven = time / Duration * _lengths[^1];
        var next = Array.FindIndex(_lengths, length => length > driven);
        var (last, ahead) = (_line[next - 1], _line[next]);
        var part = (driven - _lengths[next - 1]) / (_lengths[next] - _lengths[next - 1]);
        return new GeoPoint(
            last.Latitude + part * (ahead.Latitude - last.Latitude),
            last.Longitude + part * (ahead.Longitude - last.Longitude));
    }

    /// <summary>In degrees of latitude, because only the parts of the line matter. A degree of longitude is shorter.</summary>
    private static double Length(GeoPoint a, GeoPoint b) => double.Hypot(
        a.Latitude - b.Latitude, (a.Longitude - b.Longitude) * Math.Cos(double.DegreesToRadians(a.Latitude)));
}

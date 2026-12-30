namespace TrikeGo.Domain;

/// <summary>One drive from stop to stop. The place of a trike follows from its leg and the time alone (MOVE-2).</summary>
public sealed record Leg(Route Route, DateTimeOffset StartedAt, int Number)
{
    public DateTimeOffset EndsAt => StartedAt + Route.Duration;

    public GeoPoint PointAt(DateTimeOffset now) => Route.PointAfter(now - StartedAt);
}

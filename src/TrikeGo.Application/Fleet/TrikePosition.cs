using NetTopologySuite.Geometries;
using TrikeGo.Domain;

namespace TrikeGo.Application.Fleet;

/// <summary>The leg of a trike and where it is now. Map and search read only the point (MOVE-1).</summary>
public sealed class TrikePosition
{
    public int DriverId { get; init; }

    public Driver Driver { get; init; } = null!;

    /// <summary>The trike's id on the public map: random, so that it does not lead to the driver.</summary>
    public Guid MapId { get; init; } = Guid.NewGuid();

    public required string FromStopId { get; set; }

    /// <summary>The same stop as the one before as long as the trike has not driven.</summary>
    public required string ToStopId { get; set; }

    public required DateTimeOffset LegStartedAt { get; set; }

    /// <summary>How many legs the trike has had. The next stop of a roaming one follows from it (MOVE-3).</summary>
    public required int LegCount { get; set; }

    /// <summary>X is longitude, Y is latitude.</summary>
    public required Point Point { get; set; }

    public static Point ToPoint(GeoPoint place) => new(place.Longitude, place.Latitude) { SRID = 4326 };
}

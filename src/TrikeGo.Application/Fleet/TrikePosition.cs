using NetTopologySuite.Geometries;

namespace TrikeGo.Application.Fleet;

/// <summary>Where a trike is now. Map and search read only this point (MOVE-1).</summary>
public sealed class TrikePosition
{
    public int DriverId { get; init; }

    public Driver Driver { get; init; } = null!;

    /// <summary>The trike's id on the public map: random, so that it does not lead to the driver.</summary>
    public Guid MapId { get; init; } = Guid.NewGuid();

    /// <summary>X is longitude, Y is latitude.</summary>
    public required Point Point { get; set; }
}

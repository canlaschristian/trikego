using Microsoft.EntityFrameworkCore;
using TrikeGo.Domain;

namespace TrikeGo.Application.Map;

public sealed record TrikeResponse(Guid Id, VehicleType Type, GeoPoint Point);

/// <summary>The trikes on the public map: all that are online, in an order that says nothing about the driver.</summary>
public sealed class GetTrikes(IAppDbContext db)
{
    public async Task<IReadOnlyList<TrikeResponse>> HandleAsync(CancellationToken cancel)
    {
        var trikes = await db.TrikePositions
            .Where(position => position.Driver.Online)
            .OrderBy(position => position.MapId)
            .Select(position => new { position.MapId, position.Driver.Vehicle.Type, position.Point })
            .ToListAsync(cancel);

        return [.. trikes.Select(trike => new TrikeResponse(trike.MapId, trike.Type, new GeoPoint(trike.Point.Y, trike.Point.X)))];
    }
}

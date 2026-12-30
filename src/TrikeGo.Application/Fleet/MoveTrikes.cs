using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using TrikeGo.Domain;

namespace TrikeGo.Application.Fleet;

/// <summary>Stores for every trike that is online its leg and the point that follows from it (MOVE-1).</summary>
public sealed class MoveTrikes(IAppDbContext db, City city, ILogger<MoveTrikes> logger)
{
    public async Task HandleAsync(DateTimeOffset now, CancellationToken cancel)
    {
        var trikes = await db.TrikePositions.AsNoTracking()
            .Include(position => position.Driver)
            .Where(position => position.Driver.Online)
            .ToListAsync(cancel);

        foreach (var trike in trikes)
        {
            try
            {
                await MoveAsync(trike, now, cancel);
            }
            catch (Exception fault) when (!cancel.IsCancellationRequested)
            {
                logger.LogError(fault, "Trike {BodyNumber} could not move.", trike.Driver.BodyNumber);
            }
        }
    }

    /// <summary>One statement for each trike, so that a fault concerns only this one.</summary>
    private Task MoveAsync(TrikePosition trike, DateTimeOffset now, CancellationToken cancel)
    {
        var driver = trike.Driver;
        var stored = new Leg(city.RouteBetween(trike.FromStopId, trike.ToStopId), trike.LegStartedAt, trike.LegCount);
        var leg = NextLeg.Of(stored, now, driver.BodyNumber, driver.HomeStopId, driver.WaitSeconds, city) ?? stored;
        var point = TrikePosition.ToPoint(leg.PointAt(now));

        return db.TrikePositions.Where(position => position.DriverId == trike.DriverId).ExecuteUpdateAsync(
            position => position
                .SetProperty(p => p.FromStopId, leg.Route.From)
                .SetProperty(p => p.ToStopId, leg.Route.To)
                .SetProperty(p => p.LegStartedAt, leg.StartedAt)
                .SetProperty(p => p.LegCount, leg.Number)
                .SetProperty(p => p.Point, point),
            cancel);
    }
}

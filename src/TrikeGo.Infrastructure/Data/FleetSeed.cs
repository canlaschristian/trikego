using Microsoft.EntityFrameworkCore;
using TrikeGo.Application.Fleet;
using TrikeGo.Domain;

namespace TrikeGo.Infrastructure.Data;

/// <summary>Creates the trikes of fleet.json. Runs at every start and only adds what is missing.</summary>
public sealed class FleetSeed(AppDbContext db, City city, CityFiles files)
{
    public async Task RunAsync(CancellationToken cancel = default)
    {
        var present = await db.Drivers.Select(driver => driver.BodyNumber).ToListAsync(cancel);
        var places = city.Stops.ToDictionary(stop => stop.Id, stop => stop.Point);

        db.Drivers.AddRange(files.ReadFleet()
            .Where(trike => !present.Contains(trike.BodyNumber))
            .Select(trike => NewDriver(trike, places[trike.Start])));
        await db.SaveChangesAsync(cancel);
    }

    private static Driver NewDriver(TrikeEntry trike, GeoPoint place) => new()
    {
        Name = trike.Driver,
        BodyNumber = trike.BodyNumber,
        Simulated = trike.Simulated,
        HomeStopId = trike.Stationed ? trike.Start : null,
        WaitSeconds = trike.WaitSeconds,
        Online = trike.Simulated,
        Vehicle = new Vehicle
        {
            Type = trike.Type,
            Seats = trike.Seats,
            ChargeMetres = trike.ChargeMetres,
            SeededChargeMetres = trike.ChargeMetres,
        },
        // It has always stood at its first stop.
        Position = new TrikePosition
        {
            FromStopId = trike.Start,
            ToStopId = trike.Start,
            LegStartedAt = DateTimeOffset.UnixEpoch,
            LegCount = 0,
            Point = TrikePosition.ToPoint(place),
        },
    };
}

using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using NetTopologySuite.Geometries;
using TrikeGo.Application.Fleet;
using TrikeGo.Domain;
using TrikeGo.Infrastructure;
using TrikeGo.Infrastructure.Data;
using Xunit;

namespace TrikeGo.Integration.Tests;

/// <summary>The one test class of the server that reads the real folder data.</summary>
public sealed class SeedTests(PostGisServer database) : IAsyncLifetime
{
    private static readonly string DataFolder = Path.Combine(AppContext.BaseDirectory, "data");

    private ServiceProvider _services = null!;

    public async ValueTask InitializeAsync()
    {
        _services = new ServiceCollection()
            .AddInfrastructure(await database.CreateEmptyDatabaseAsync())
            .AddCityData(DataFolder)
            .BuildServiceProvider();
        await InDatabaseAsync(db => db.Database.MigrateAsync(TestContext.Current.CancellationToken));
    }

    public ValueTask DisposeAsync() => _services.DisposeAsync();

    [Fact(DisplayName = "M2a-4 The seed creates twelve trikes, the ten simulated ones online, the two for people offline")]
    public async Task The_seed_creates_twelve_trikes()
    {
        await SeedAsync();

        var trikes = await ReadTrikesAsync();
        Assert.Equal(12, trikes.Count);
        Assert.Equal(10, trikes.Count(trike => trike.Simulated));
        Assert.All(trikes, trike => Assert.Equal(trike.Simulated, trike.Online));
        Assert.Equal(12, trikes.Select(trike => trike.MapId).Distinct().Count());
    }

    [Fact(DisplayName = "M2a-4, MOVE-3 Each trike has the driver, type, seats, charge, task and place that the files name")]
    public async Task The_seed_stores_what_the_files_say()
    {
        var places = ReadFile("stops").ToDictionary(stop => (string)stop["id"]!, stop => ((double)stop["longitude"]!, (double)stop["latitude"]!));

        await SeedAsync();

        Assert.Equal(
            ReadFile("fleet", "trikes").Select(trike => (
                (int)trike["bodyNumber"]!,
                (string)trike["driver"]!,
                (string)trike["type"]! == "e-trike" ? "ETrike" : "Regular",
                (int)trike["seats"]!,
                Charge: (int?)trike["chargeMetres"],
                Seeded: (int?)trike["chargeMetres"],
                Home: (bool)trike["stationed"]! ? (string)trike["start"]! : null,
                Wait: (int?)trike["waitSeconds"],
                Place: places[(string)trike["start"]!])),
            (await ReadTrikesAsync()).Select(trike => (
                trike.BodyNumber, trike.Name, trike.Type, trike.Seats,
                trike.ChargeMetres, trike.SeededChargeMetres, trike.HomeStopId, trike.WaitSeconds,
                (trike.Longitude, trike.Latitude))));
    }

    [Fact(DisplayName = "M2a-4 The seed run again leaves twelve trikes and changes none of them")]
    public async Task The_seed_run_again_changes_nothing()
    {
        var cancel = TestContext.Current.CancellationToken;
        await SeedAsync();
        await InDatabaseAsync(async db =>
        {
            var trike = await db.Set<Driver>()
                .Include(driver => driver.Vehicle)
                .Include(driver => driver.Position)
                .FirstAsync(driver => driver.Online && driver.Vehicle.ChargeMetres != null, cancel);
            trike.Online = false;
            trike.Vehicle.ChargeMetres = 1;
            trike.Position.Point = new Point(120.0, 16.0) { SRID = 4326 };
            await db.SaveChangesAsync(cancel);
        });
        var before = await ReadTrikesAsync();
        Assert.Contains(before, trike => trike is { Online: false, ChargeMetres: 1, Longitude: 120.0, Latitude: 16.0 });

        await SeedAsync();

        Assert.Equal(12, before.Count);
        Assert.Equal(before, await ReadTrikesAsync());
    }

    [Fact(DisplayName = "M2a-4 The seed adds a missing trike and leaves the others as they are")]
    public async Task The_seed_adds_only_what_is_missing()
    {
        await SeedAsync();
        var before = await ReadTrikesAsync();
        await InDatabaseAsync(db => db.Drivers.Where(driver => driver.BodyNumber == 105)
            .ExecuteDeleteAsync(TestContext.Current.CancellationToken));
        Assert.Equal(11, (await ReadTrikesAsync()).Count);

        await SeedAsync();

        var after = await ReadTrikesAsync();
        Assert.Equal(before.Select(trike => trike.BodyNumber), after.Select(trike => trike.BodyNumber));
        Assert.Equal(before.Where(trike => trike.BodyNumber != 105), after.Where(trike => trike.BodyNumber != 105));
    }

    [Fact(DisplayName = "MOVE-1 A new trike has a leg from its first stop to the same stop")]
    public async Task A_new_trike_has_a_leg_from_its_stop_to_the_same_stop()
    {
        await SeedAsync();

        await AssertFirstLegsAsync();
    }

    [Fact(DisplayName = "MOVE-3 After the seed the six roaming trikes set off with the first step of the loop, and only they")]
    public async Task The_roaming_trikes_set_off_with_the_first_step()
    {
        await SeedAsync();

        await InDatabaseAsync(async db =>
        {
            var loop = new MoveTrikes(db, _services.GetRequiredService<City>(), NullLogger<MoveTrikes>.Instance);
            await loop.HandleAsync(new DateTimeOffset(2027, 1, 1, 12, 0, 0, TimeSpan.Zero), TestContext.Current.CancellationToken);

            var underWay = await db.TrikePositions
                .Where(position => position.FromStopId != position.ToStopId)
                .Select(position => position.Driver.BodyNumber)
                .Order()
                .ToListAsync(TestContext.Current.CancellationToken);
            Assert.Equal(
                ReadFile("fleet", "trikes").Where(trike => (bool)trike["simulated"]! && !(bool)trike["stationed"]!).Select(trike => (int)trike["bodyNumber"]!),
                underWay);
        });
    }

    [Fact(DisplayName = "MOVE-1 A database of M2a, whose trikes had no legs, gets twelve trikes with a leg")]
    public async Task A_database_of_the_last_entry_gets_trikes_with_a_leg()
    {
        var cancel = TestContext.Current.CancellationToken;
        await InDatabaseAsync(async db =>
        {
            await db.Database.MigrateAsync("AddFleet", cancel);
            await db.Database.ExecuteSqlRawAsync(
                """
                INSERT INTO drivers (id, name, body_number, simulated, online) VALUES (1, 'From M2a', 105, true, true);
                INSERT INTO vehicles (driver_id, type, seats) VALUES (1, 'Regular', 4);
                INSERT INTO trike_positions (driver_id, map_id, point) VALUES (1, gen_random_uuid(), 'POINT (120.33 16.05)');
                """,
                cancel);
            await db.Database.MigrateAsync(cancel);
        });

        await SeedAsync();

        await AssertFirstLegsAsync();
    }

    private Task AssertFirstLegsAsync() => InDatabaseAsync(async db =>
    {
        var drivers = await db.Drivers.AsNoTracking()
            .Include(driver => driver.Position)
            .OrderBy(driver => driver.BodyNumber)
            .ToListAsync(TestContext.Current.CancellationToken);

        Assert.Equal(
            ReadFile("fleet", "trikes").Select(trike => ((int)trike["bodyNumber"]!, (string)trike["start"]!, (string)trike["start"]!, 0)),
            drivers.Select(driver => (driver.BodyNumber, driver.Position.FromStopId, driver.Position.ToStopId, driver.Position.LegCount)));
    });

    private static IEnumerable<JsonNode> ReadFile(string file, string? list = null) =>
        JsonNode.Parse(File.ReadAllText(Path.Combine(DataFolder, $"{file}.json")))![list ?? file]!.AsArray().Select(entry => entry!);

    private async Task SeedAsync()
    {
        await using var scope = _services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<FleetSeed>().RunAsync(TestContext.Current.CancellationToken);
    }

    private async Task<List<TrikeRow>> ReadTrikesAsync()
    {
        var rows = new List<TrikeRow>();
        await InDatabaseAsync(async db =>
        {
            var drivers = await db.Set<Driver>().AsNoTracking()
                .Include(driver => driver.Vehicle)
                .Include(driver => driver.Position)
                .OrderBy(driver => driver.BodyNumber)
                .ToListAsync(TestContext.Current.CancellationToken);
            rows.AddRange(drivers.Select(driver => new TrikeRow(
                driver.Id, driver.Name, driver.BodyNumber, driver.Simulated, driver.HomeStopId, driver.WaitSeconds, driver.Online,
                driver.Vehicle.Type.ToString(), driver.Vehicle.Seats, driver.Vehicle.ChargeMetres, driver.Vehicle.SeededChargeMetres,
                driver.Position.MapId, driver.Position.Point.X, driver.Position.Point.Y)));
        });
        return rows;
    }

    private async Task InDatabaseAsync(Func<AppDbContext, Task> action)
    {
        await using var scope = _services.CreateAsyncScope();
        await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    private sealed record TrikeRow(
        int Id, string Name, int BodyNumber, bool Simulated, string? HomeStopId, int? WaitSeconds, bool Online,
        string Type, int Seats, int? ChargeMetres, int? SeededChargeMetres, Guid MapId, double Longitude, double Latitude);
}

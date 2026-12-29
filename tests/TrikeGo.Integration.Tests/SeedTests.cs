using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using NetTopologySuite.Geometries;
using TrikeGo.Application.Fleet;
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

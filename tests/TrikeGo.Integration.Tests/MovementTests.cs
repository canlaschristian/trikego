using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using TrikeGo.Application.Fleet;
using TrikeGo.Domain;
using Xunit;

namespace TrikeGo.Integration.Tests;

/// <summary>The steps of the background loop, seen from outside: what the public map shows after them.</summary>
public sealed class MovementTests(PostGisServer database) : IAsyncLifetime
{
    // docs/spec.md, section 2: 8 times 20 km/h, in metres per second
    private const double DemoSpeed = 8 * 20 / 3.6;

    // TestData/stops.json. The routes between them take 27, 36 and 45 seconds.
    private static readonly Dictionary<string, GeoPoint> Stops = new()
    {
        ["north"] = new(16.05, 120.33),
        ["centre"] = new(16.04, 120.33),
        ["east"] = new(16.04, 120.34),
    };

    private readonly FakeClock _clock = new();
    private string _connectionString = "";

    public async ValueTask InitializeAsync() => _connectionString = await database.CreateEmptyDatabaseAsync();

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Fact(DisplayName = "M2b-2, MOVE-2 Through 120 seconds with a restart and changes of leg no trike is faster than demo speed allows")]
    public async Task No_trike_is_faster_than_demo_speed_allows()
    {
        Driver stationed = Stationed(101, "north"), waiting = Roaming(106, "centre", waitSeconds: 20);
        Driver[] restless = [Roaming(105, "north", waitSeconds: 0), Roaming(108, "east", waitSeconds: 0)];
        Dictionary<Guid, GeoPoint> before;
        var driven = new Dictionary<Guid, double>();
        async Task StepAfterAsync(TrikeGoServer server, int seconds)
        {
            await StepsAsync(server, 1, seconds);
            var now = await PlacesAsync(server);
            foreach (var (id, place) in now)
            {
                var metres = Metres(before[id], place);
                // 1% more, because the app measures on a ball and this test on the shape that PostGIS uses.
                Assert.InRange(metres, 0, DemoSpeed * seconds * 1.01);
                driven[id] = driven.GetValueOrDefault(id) + metres;
            }

            before = now;
        }

        await using (var server = NewServer())
        {
            await server.StoreAsync([stationed, waiting, .. restless]);
            before = await PlacesAsync(server);
            for (var second = 0; second < 50; second++)
            {
                await StepAfterAsync(server, seconds: 1);
            }
        }

        await using var restarted = NewServer();
        await StepAfterAsync(restarted, seconds: 10);
        for (var second = 0; second < 60; second++)
        {
            await StepAfterAsync(restarted, seconds: 1);
        }

        // Without this the test would also be green if nothing moved.
        var legs = await LegsAsync(restarted);
        Assert.All(restless, trike =>
        {
            Assert.InRange(legs[trike.Position.MapId].LegCount, 3, 5);
            Assert.InRange(driven[trike.Position.MapId], DemoSpeed * 90, DemoSpeed * 120);
        });
        Assert.InRange(driven[waiting.Position.MapId], DemoSpeed * 30, DemoSpeed * 100);
        Assert.Equal(0, driven[stationed.Position.MapId]);
    }

    [Fact(DisplayName = "M2b-3, MOVE-2 A second server on the same database and at the same time returns the same positions")]
    public async Task A_second_server_returns_the_same_positions()
    {
        await using var first = NewServer();
        await using var second = NewServer();
        await first.StoreAsync(Roaming(105, "north", waitSeconds: 0), Roaming(106, "centre", waitSeconds: 20), Roaming(108, "east", waitSeconds: 0));
        await StepsAsync(first, 1);

        // Long enough for every trike to change its leg.
        for (var step = 0; step < 60; step++)
        {
            var before = await AnswerAsync(first);
            await StepsAsync(second, 1);
            var fromSecond = await AnswerAsync(second);
            await first.StepAsync();
            var fromFirst = await AnswerAsync(first);

            Assert.NotEqual(before, fromSecond);
            Assert.Equal(fromSecond, fromFirst);
        }
    }

    [Theory(DisplayName = "M2b-5, MOVE-1 If one trike cannot move, the log says so, the others move, and the next step runs")]
    [InlineData("unknown stop")]
    [InlineData("refused by the database")]
    public async Task One_trike_that_cannot_move_does_not_stop_the_others(string fault)
    {
        await using var server = NewServer();
        Driver broken = Roaming(106, "centre", waitSeconds: 0);
        Driver[] others = [Roaming(105, "north", waitSeconds: 0), Roaming(108, "east", waitSeconds: 0)];
        if (fault == "unknown stop")
        {
            broken.Position.FromStopId = broken.Position.ToStopId = "nowhere";
        }

        await server.StoreAsync([others[0], broken, others[1]]);
        if (fault == "refused by the database")
        {
            await server.InDatabaseAsync(db => db.Database.ExecuteSqlRawAsync(
                """
                CREATE FUNCTION refuse() RETURNS trigger LANGUAGE plpgsql AS $$
                BEGIN
                    IF (SELECT body_number FROM drivers WHERE id = OLD.driver_id) = 106 THEN
                        RAISE EXCEPTION 'refused by the test';
                    END IF;
                    RETURN NEW;
                END $$;
                CREATE TRIGGER refuse BEFORE UPDATE ON trike_positions FOR EACH ROW EXECUTE FUNCTION refuse();
                """,
                TestContext.Current.CancellationToken));
        }

        // In the first step the legs start, in the two after it the trikes drive.
        await StepsAsync(server, 1);
        var places = new List<Dictionary<Guid, GeoPoint>> { await PlacesAsync(server) };
        for (var step = 0; step < 2; step++)
        {
            await StepsAsync(server, 1);
            places.Add(await PlacesAsync(server));
        }

        Assert.All(others, trike => Assert.Equal(3, places.Select(place => place[trike.Position.MapId]).Distinct().Count()));
        Assert.All(places, place => Assert.Equal(Stops["centre"], place[broken.Position.MapId]));
        Assert.Contains(server.Errors, error => error.Message.Contains("106") && error.Exception is not null);
    }

    [Fact(DisplayName = "M2b-6, MOVE-7 After a stop of two hours the trikes go on from their stored leg without an error")]
    public async Task After_two_hours_the_trikes_go_on_from_their_stored_leg()
    {
        Driver stationed = Stationed(101, "north");
        Driver[] roaming = [Roaming(105, "north", waitSeconds: 0), Roaming(106, "centre", waitSeconds: 20)];
        await using (var server = NewServer())
        {
            await server.StoreAsync([stationed, .. roaming]);
            await StepsAsync(server, 10);
        }

        _clock.Advance(TimeSpan.FromHours(2));
        await using var restarted = NewServer();
        var stored = await LegsAsync(restarted);
        await restarted.StepAsync();
        var (legs, places) = (await LegsAsync(restarted), await PlacesAsync(restarted));
        await StepsAsync(restarted, 5);
        var later = await PlacesAsync(restarted);

        Assert.All(roaming.Select(trike => trike.Position.MapId), id =>
        {
            // The trike was under way. Now it stands at the end of that leg and starts just one new one.
            Assert.NotEqual(stored[id].FromStopId, stored[id].ToStopId);
            Assert.Equal(Stops[stored[id].ToStopId], places[id]);
            Assert.Equal((stored[id].ToStopId, stored[id].LegCount + 1), (legs[id].FromStopId, legs[id].LegCount));
            Assert.InRange(Metres(places[id], later[id]), DemoSpeed, DemoSpeed * 5 * 1.01);
        });
        Assert.Equal(Stops["north"], later[stationed.Position.MapId]);
        Assert.Empty(restarted.Errors);
    }

    [Fact(DisplayName = "MOVE-1 The background loop takes one step a second")]
    public async Task The_loop_takes_one_step_a_second()
    {
        await using var server = NewServer();
        // This starts the app, and the app starts the loop.
        using var http = server.CreateClient();

        var period = await _clock.FirstPeriod.WaitAsync(TimeSpan.FromSeconds(10), TestContext.Current.CancellationToken);

        Assert.Equal(TimeSpan.FromSeconds(1), period);
    }

    [Fact(DisplayName = "MOVE-1 A trike that is offline does not move")]
    public async Task A_trike_that_is_offline_does_not_move()
    {
        await using var server = NewServer();
        Driver online = Roaming(105, "north", waitSeconds: 0), offline = Roaming(106, "north", waitSeconds: 0);
        offline.Online = false;
        await server.StoreAsync(online, offline);

        await StepsAsync(server, 5);

        var legs = await LegsAsync(server);
        Assert.NotEqual(Stops["north"], PlaceOf(legs[online.Position.MapId]));
        Assert.Equal(Stops["north"], PlaceOf(legs[offline.Position.MapId]));
        Assert.Equal(0, legs[offline.Position.MapId].LegCount);
    }

    private TrikeGoServer NewServer() => new(_connectionString, _clock);

    private async Task StepsAsync(TrikeGoServer server, int count, int seconds = 1)
    {
        for (var step = 0; step < count; step++)
        {
            _clock.Advance(TimeSpan.FromSeconds(seconds));
            await server.StepAsync();
        }
    }

    private static async Task<string> AnswerAsync(TrikeGoServer server)
    {
        using var http = server.CreateClient();
        return await http.GetStringAsync("/api/map/trikes", TestContext.Current.CancellationToken);
    }

    private static async Task<Dictionary<Guid, GeoPoint>> PlacesAsync(TrikeGoServer server) =>
        JsonNode.Parse(await AnswerAsync(server))!.AsArray().ToDictionary(
            trike => Guid.Parse((string)trike!["id"]!),
            trike => new GeoPoint((double)trike!["point"]!["latitude"]!, (double)trike["point"]!["longitude"]!));

    private static Task<Dictionary<Guid, TrikePosition>> LegsAsync(TrikeGoServer server) => server.InDatabaseAsync(db =>
        db.TrikePositions.AsNoTracking().ToDictionaryAsync(position => position.MapId, TestContext.Current.CancellationToken));

    private static GeoPoint PlaceOf(TrikePosition position) => new(position.Point.Y, position.Point.X);

    // Metres per degree at 16.05 degrees north, on the ellipsoid that PostGIS uses (WGS 84).
    private static double Metres(GeoPoint a, GeoPoint b) =>
        double.Hypot((a.Longitude - b.Longitude) * 107_008, (a.Latitude - b.Latitude) * 110_659);

    private static Driver Stationed(int bodyNumber, string stop) => Trike(bodyNumber, stop, homeStopId: stop, waitSeconds: null);

    private static Driver Roaming(int bodyNumber, string stop, int waitSeconds) => Trike(bodyNumber, stop, homeStopId: null, waitSeconds);

    private static Driver Trike(int bodyNumber, string stop, string? homeStopId, int? waitSeconds) => new()
    {
        Name = $"Driver {bodyNumber}",
        BodyNumber = bodyNumber,
        Simulated = true,
        HomeStopId = homeStopId,
        WaitSeconds = waitSeconds,
        Online = true,
        Vehicle = new Vehicle { Type = VehicleType.Regular, Seats = 4 },
        Position = new TrikePosition
        {
            FromStopId = stop,
            ToStopId = stop,
            LegStartedAt = DateTimeOffset.UnixEpoch,
            LegCount = 0,
            Point = new Point(Stops[stop].Longitude, Stops[stop].Latitude) { SRID = 4326 },
        },
    };
}

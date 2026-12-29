using System.Net;
using System.Text.Json.Nodes;
using Microsoft.Extensions.DependencyInjection;
using NetTopologySuite.Geometries;
using TrikeGo.Application.Fleet;
using TrikeGo.Domain;
using TrikeGo.Infrastructure.Data;
using Xunit;

namespace TrikeGo.Integration.Tests;

public sealed class MapRouteTests(PostGisServer database) : IAsyncLifetime
{
    private TrikeGoServer _server = null!;

    public async ValueTask InitializeAsync() => _server = new TrikeGoServer(await database.CreateEmptyDatabaseAsync());

    public ValueTask DisposeAsync() => _server.DisposeAsync();

    [Fact(DisplayName = "M2a-3 GET /api/stops answers id, name and point of every stop")]
    public async Task Stops_have_id_name_and_point()
    {
        var stops = await GetAsync("/api/stops");

        AssertJson(
            """
            [
              { "id": "north", "name": "North", "point": { "latitude": 16.05, "longitude": 120.33 } },
              { "id": "centre", "name": "Centre", "point": { "latitude": 16.04, "longitude": 120.33 } },
              { "id": "east", "name": "East", "point": { "latitude": 16.04, "longitude": 120.34 } }
            ]
            """, stops);
    }

    [Fact(DisplayName = "M2a-3 GET /api/map/trikes answers id, type and point of every trike that is online, and nothing else")]
    public async Task Trikes_have_id_type_and_point()
    {
        var regular = Trike(101, VehicleType.Regular, 16.05, 120.33);
        var electric = Trike(102, VehicleType.ETrike, 16.04, 120.34);
        await StoreAsync(regular, electric, Trike(103, VehicleType.Regular, 16.04, 120.33, online: false));

        var trikes = await GetAsync("/api/map/trikes");

        Assert.Equal(2, trikes.Count);
        AssertJson(
            $$"""{ "id": "{{regular.Position.MapId}}", "type": "regular", "point": { "latitude": 16.05, "longitude": 120.33 } }""",
            trikes.Single(trike => IdOf(trike) == regular.Position.MapId.ToString()));
        AssertJson(
            $$"""{ "id": "{{electric.Position.MapId}}", "type": "e-trike", "point": { "latitude": 16.04, "longitude": 120.34 } }""",
            trikes.Single(trike => IdOf(trike) == electric.Position.MapId.ToString()));
    }

    [Fact(DisplayName = "M2a-3 The order of the trikes follows their random ids, not body number or driver")]
    public async Task The_order_of_the_trikes_says_nothing()
    {
        await StoreAsync([.. Enumerable.Range(101, 8).Select(number => Trike(number, VehicleType.Regular, 16.04, 120.33))]);

        var ids = (await GetAsync("/api/map/trikes")).Select(IdOf).ToList();

        Assert.Equal(8, ids.Count);
        Assert.Equal(ids.Order(StringComparer.Ordinal), ids);
    }

    private async Task<JsonArray> GetAsync(string path)
    {
        var cancel = TestContext.Current.CancellationToken;
        using var http = _server.CreateClient();

        using var response = await http.GetAsync(path, cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return JsonNode.Parse(await response.Content.ReadAsStringAsync(cancel))!.AsArray();
    }

    private async Task StoreAsync(params Driver[] drivers)
    {
        await using var scope = _server.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.AddRange(drivers);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    }

    private static Driver Trike(int bodyNumber, VehicleType type, double latitude, double longitude, bool online = true) => new()
    {
        Name = $"Driver {bodyNumber}",
        BodyNumber = bodyNumber,
        Simulated = true,
        Online = online,
        Vehicle = new Vehicle { Type = type, Seats = 4 },
        Position = new TrikePosition { Point = new Point(longitude, latitude) { SRID = 4326 } },
    };

    private static string IdOf(JsonNode? trike) => trike!["id"]!.GetValue<string>();

    private static void AssertJson(string expected, JsonNode? actual) =>
        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(expected), actual), $"Expected {expected}, got {actual?.ToJsonString()}");
}

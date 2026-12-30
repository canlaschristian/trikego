using System.Text.Json.Nodes;
using Xunit;

namespace TrikeGo.Domain.Tests;

/// <summary>A whole day of the ten simulated trikes, second by second, with the real files and without a database.</summary>
public sealed class SimulatedDayTests
{
    // docs/spec.md, section 2
    private const double Radius = 3_000;
    private const double DemoSpeed = 8 * 20 / 3.6;

    private static readonly City City = ReadCity();
    private static readonly Trike[] Fleet =
        [.. Read("fleet", "trikes").Where(trike => (bool)trike["simulated"]!).Select(trike => new Trike(
            (int)trike["bodyNumber"]!, (string)trike["type"]! == "regular", (string)trike["start"]!,
            (bool)trike["stationed"]!, (int?)trike["waitSeconds"]))];

    [Fact(DisplayName = "M2b-4, MOVE-3 At every second of a day at least three trikes are driving")]
    public void At_least_three_trikes_are_always_driving()
    {
        foreach (var (now, before) in EachSecond())
        {
            var driving = now.Zip(before).Count(trike => trike.First.Point != trike.Second.Point);
            Assert.True(driving >= 3, $"Only {driving} trikes are driving.");
        }
    }

    [Fact(DisplayName = "M2b-4 At every second of a day every stop has a regular trike within the radius")]
    public void Every_stop_always_has_a_regular_trike_near()
    {
        foreach (var (now, _) in EachSecond())
        {
            var regular = now.Where((_, index) => Fleet[index].Regular).ToList();
            foreach (var stop in City.Stops)
            {
                Assert.True(regular.Exists(trike => Metres(trike.Point, stop.Point) <= Radius), $"No regular trike near {stop.Name}.");
            }
        }
    }

    [Fact(DisplayName = "MOVE-3 Within a day each of the six roaming trikes comes to every stop")]
    public void Each_roaming_trike_comes_to_every_stop()
    {
        var visited = Fleet.Select(_ => new HashSet<string>()).ToArray();
        foreach (var (now, _) in EachSecond())
        {
            for (var index = 0; index < Fleet.Length; index++)
            {
                visited[index].Add(now[index].Leg.Route.From);
            }
        }

        Assert.Equal(6, Fleet.Count(trike => !trike.Stationed));
        Assert.All(Fleet.Zip(visited), trike => Assert.Equal(trike.First.Stationed ? 1 : 12, trike.Second.Count));
    }

    [Fact(DisplayName = "MOVE-2 On all 132 stored routes a trike starts and ends exactly at the stops and is never faster than demo speed allows")]
    public void No_trike_is_too_fast_on_any_stored_route()
    {
        var pairs = (from a in City.Stops from b in City.Stops where a != b select (From: a, To: b)).ToList();

        Assert.Equal(132, pairs.Count);
        Assert.All(pairs, pair =>
        {
            var route = City.RouteBetween(pair.From.Id, pair.To.Id);
            var points = Enumerable.Range(0, (int)Math.Ceiling(route.Duration.TotalSeconds) + 1)
                .Select(second => route.PointAfter(TimeSpan.FromSeconds(second))).ToList();
            Assert.Equal(pair.From.Point, points[0]);
            Assert.Equal(pair.To.Point, points[^1]);
            // 1% more, because the app measures on a ball and this test on the shape that PostGIS uses.
            Assert.InRange(points.Zip(points.Skip(1), Metres).Max(), 0, DemoSpeed * 1.01);
        });
    }

    /// <summary>The trikes at each second and one second before. The day begins when all of them have had their first step.</summary>
    private static IEnumerable<(Place[] Now, Place[] Before)> EachSecond()
    {
        var start = new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero);
        var before = Step([.. Fleet.Select(trike => new Leg(City.RouteBetween(trike.Start, trike.Start), DateTimeOffset.UnixEpoch, Number: 0))], start);
        for (var second = 1; second <= 24 * 60 * 60; second++)
        {
            var now = Step([.. before.Select(place => place.Leg)], start.AddSeconds(second));
            yield return (now, before);
            before = now;
        }
    }

    private static Place[] Step(Leg[] legs, DateTimeOffset now) => [.. Fleet.Zip(legs, (trike, leg) =>
    {
        var current = NextLeg.Of(leg, now, trike.BodyNumber, trike.Stationed ? trike.Start : null, trike.WaitSeconds, City) ?? leg;
        return new Place(current, current.PointAt(now));
    })];

    private static City ReadCity() => new(
        [.. Read("stops").Select(stop => new Stop(
            (string)stop["id"]!, (string)stop["name"]!, new GeoPoint((double)stop["latitude"]!, (double)stop["longitude"]!)))],
        [.. Read("routes").Select(route => new Route(
            (string)route["from"]!, (string)route["to"]!, (int)route["metres"]!,
            [.. route["line"]!.AsArray().Select(point => new GeoPoint((double)point![1]!, (double)point[0]!))]))]);

    private static IEnumerable<JsonNode> Read(string file, string? list = null) =>
        JsonNode.Parse(File.ReadAllText(Repository.PathOf("data", $"{file}.json")))![list ?? file]!.AsArray().Select(entry => entry!);

    // Metres per degree at 16.05 degrees north, as in CityDataTests.
    private static double Metres(GeoPoint a, GeoPoint b) =>
        double.Hypot((a.Longitude - b.Longitude) * 107_008, (a.Latitude - b.Latitude) * 110_659);

    private sealed record Trike(int BodyNumber, bool Regular, string Start, bool Stationed, int? WaitSeconds);

    private sealed record Place(Leg Leg, GeoPoint Point);
}

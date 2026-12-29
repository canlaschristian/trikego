using System.Text.Json;
using Xunit;

namespace TrikeGo.Domain.Tests;

/// <summary>Checks the files in the folder data directly, without the code with which the app reads them.</summary>
public sealed class CityDataTests
{
    // docs/spec.md, sections 2 and 8
    private const int Radius = 3_000;
    private const int Reserve = 2_000;
    private const int SwapLevel = 10_100;
    private const string NorthEnd = "tondaligan-beach";
    private const string SouthEnd = "csi-city-mall-lucao";
    private const string BatteryStop = NorthEnd;
    private const string CentralStop = "victory-liner-terminal";
    private const string ShortPairFrom = "victory-liner-terminal";
    private const string ShortPairTo = "university-of-luzon";

    private static readonly StopEntry[] Stops = Read<StopEntry>("stops");
    private static readonly RouteEntry[] Routes = Read<RouteEntry>("routes");
    private static readonly TrikeEntry[] Trikes = Read<TrikeEntry>("fleet", "trikes");

    [Fact(DisplayName = "M2a-1, STOP-1 There are twelve stops, at least 450 m apart in a straight line")]
    public void Twelve_stops_at_least_450_metres_apart()
    {
        Assert.Equal(12, Stops.Length);
        Assert.All(
            from a in Stops from b in Stops where a != b select (a, b),
            pair => Assert.True(Metres(pair.a, pair.b) >= 450, $"{pair.a.Name} and {pair.b.Name}: {Metres(pair.a, pair.b):0} m"));
    }

    [Fact(DisplayName = "M2a-1, STOP-2 There is one route for each of the 132 pairs, in whole metres")]
    public void One_route_for_each_pair()
    {
        // A length that is no whole number cannot be read into RouteEntry at all.
        Assert.Equal(132, Routes.Length);
        Assert.Equal(
            (from a in Stops from b in Stops where a != b select (a.Id, b.Id)).Order(),
            Routes.Select(route => (route.From, route.To)).Order());
    }

    [Fact(DisplayName = "M2a-1 Each route starts and ends within 5 m of its stops")]
    public void Each_route_starts_and_ends_at_its_stops()
    {
        Assert.Equal(132, Routes.Length);
        Assert.All(Routes, route =>
        {
            Assert.InRange(Metres(route.Line[0], Stop(route.From).Point), 0, 5);
            Assert.InRange(Metres(route.Line[^1], Stop(route.To).Point), 0, 5);
        });
    }

    [Fact(DisplayName = "M2a-1 The line of each route is within 5% of its stated length")]
    public void Each_line_is_as_long_as_stated()
    {
        Assert.Equal(132, Routes.Length);
        Assert.All(Routes, route =>
        {
            var line = route.Line.Zip(route.Line.Skip(1), Metres).Sum();
            Assert.InRange(line, route.Metres * 0.95, route.Metres * 1.05);
        });
    }

    [Fact(DisplayName = "M2a-2, STOP-1 The long pair lies at opposite ends, the other ten stops between them")]
    public void The_long_pair_lies_at_opposite_ends()
    {
        var others = Stops.Where(stop => stop.Id is not (NorthEnd or SouthEnd)).ToList();

        Assert.Equal(10, others.Count);
        Assert.All(others, stop => Assert.InRange(stop.Latitude, Stop(SouthEnd).Latitude, Stop(NorthEnd).Latitude));
        Assert.True(OtherRoutes.Max(route => route.Metres) < LongRoutes.Min(route => route.Metres));
    }

    [Fact(DisplayName = "M2a-2 Every stop has a stationed regular trike within the radius and at least one trike outside it")]
    public void Every_stop_has_a_stationed_trike_near_and_one_far()
    {
        var stationed = Trikes.Where(trike => trike.Stationed).ToList();

        Assert.Equal(12, Stops.Length);
        Assert.All(Stops, stop =>
        {
            Assert.Contains(stationed, trike => trike.Type == "regular" && Metres(stop, Stop(trike.Start)) <= Radius);
            Assert.Contains(stationed, trike => Metres(stop, Stop(trike.Start)) > Radius);
        });
    }

    [Fact(DisplayName = "M2a-2 The two trips of the long pair need more than any e-trike holds")]
    public void The_long_pair_is_too_far_for_every_e_trike()
    {
        Assert.Equal(2, LongRoutes.Length);
        Assert.All(LongRoutes, route => Assert.True(route.Metres + Reserve > ETrikes.Max(trike => trike.ChargeMetres)));
    }

    [Fact(DisplayName = "M2a-2 All other 130 trips can be done from the swap level")]
    public void All_other_trips_can_be_done_from_the_swap_level()
    {
        Assert.Equal(130, OtherRoutes.Length);
        Assert.All(OtherRoutes, route => Assert.True(
            route.Metres + Reserve <= SwapLevel, $"{route.From} to {route.To}: {route.Metres} m"));
    }

    [Fact(DisplayName = "M2a-2 Every seeded charge lies above the swap level")]
    public void Every_seeded_charge_lies_above_the_swap_level()
    {
        Assert.Equal(5, ETrikes.Length);
        Assert.All(ETrikes, trike => Assert.True(trike.ChargeMetres > SwapLevel, $"{trike.BodyNumber}: {trike.ChargeMetres} m"));
    }

    [Fact(DisplayName = "M2a-2, STOP-1 The short pair has 1 to 2 km and starts outside the radius of the battery stop")]
    public void The_short_pair_is_short_and_far_from_the_battery_stop()
    {
        var route = Assert.Single(Routes, route => route.From == ShortPairFrom && route.To == ShortPairTo);

        Assert.InRange(route.Metres, 1_000, 2_000);
        Assert.True(Metres(Stop(ShortPairFrom), Stop(BatteryStop)) > Radius);
    }

    [Fact(DisplayName = "M2a-2 At the battery stop the regular trike has the lower body number")]
    public void At_the_battery_stop_the_regular_trike_comes_first()
    {
        var there = Trikes.Where(trike => trike.Stationed && trike.Start == BatteryStop).OrderBy(trike => trike.BodyNumber);

        Assert.Equal(["regular", "e-trike"], there.Select(trike => trike.Type));
    }

    [Fact(DisplayName = "M2a-2, MOVE-3 Ten trikes are simulated, four of them stationed, six roaming")]
    public void The_fleet_is_the_one_of_the_spec()
    {
        var simulated = Trikes.Where(trike => trike.Simulated).ToList();
        var roaming = simulated.Where(trike => !trike.Stationed).ToList();

        Assert.Equal(12, Trikes.Select(trike => trike.BodyNumber).Distinct().Count());
        Assert.Equal(10, simulated.Count);
        Assert.Equal(
            [(SouthEnd, "regular"), (NorthEnd, "e-trike"), (NorthEnd, "regular"), (CentralStop, "regular")],
            simulated.Where(trike => trike.Stationed).Select(trike => (trike.Start, trike.Type)).Order());
        Assert.Equal(
            ["e-trike", "e-trike", "e-trike", "regular", "regular", "regular"], roaming.Select(trike => trike.Type).Order());
        Assert.Equal([0, 0, 0, 20, 20, 20], roaming.Select(trike => trike.WaitSeconds!.Value).Order());
        // For people: driver1 has a regular trike, driver2 an e-trike.
        Assert.Equal(["e-trike", "regular"], Trikes.Except(simulated).Select(trike => trike.Type).Order());
        // All trikes have four seats, except one roaming e-trike with three.
        var small = Assert.Single(Trikes, trike => trike.Seats != 4);
        Assert.Equal((3, "e-trike"), (small.Seats, small.Type));
        Assert.Contains(small, roaming);
    }

    [Fact(DisplayName = "M2a-2 The tables in section 8 of the spec show the stops and trikes of the files")]
    public void The_spec_shows_the_same_stops_and_trikes()
    {
        Assert.Equal(12, Stops.Length);
        Assert.Equal(Stops.Select(stop => stop.Name), RowsBelow("| Stop | Role |").Select(row => row.Split('|')[1].Trim()));
        Assert.Equal(12, Trikes.Length);
        Assert.Equal(Trikes.Select(Row), RowsBelow("| Body number | Type | Seats | First stop | Task | Charge |"));
    }

    private static IEnumerable<string> RowsBelow(string header) => File.ReadAllLines(Repository.PathOf("docs", "spec.md"))
        .SkipWhile(line => line != header).Skip(2).TakeWhile(line => line.StartsWith('|'));

    private static string Row(TrikeEntry trike)
    {
        var task = trike switch
        {
            { Simulated: false, Type: "regular" } => "offline, for `driver1`",
            { Simulated: false } => "offline, for `driver2`",
            { Stationed: true } => "stationed",
            { WaitSeconds: 0 } => "roaming, never waits",
            _ => $"roaming, waits {trike.WaitSeconds} s",
        };
        var charge = trike.ChargeMetres is { } metres ? FormattableString.Invariant($" {metres / 1000m:0.0} km") : "";
        return $"| {trike.BodyNumber} | {trike.Type} | {trike.Seats} | {Stop(trike.Start).Name} | {task} |{charge} |";
    }

    private static TrikeEntry[] ETrikes => [.. Trikes.Where(trike => trike.Type == "e-trike")];

    private static RouteEntry[] LongRoutes => [.. Routes.Where(IsLong)];

    private static RouteEntry[] OtherRoutes => [.. Routes.Where(route => !IsLong(route))];

    private static bool IsLong(RouteEntry route) =>
        (route.From, route.To) is (NorthEnd, SouthEnd) or (SouthEnd, NorthEnd);

    private static StopEntry Stop(string id) => Stops.Single(stop => stop.Id == id);

    private static double Metres(StopEntry a, StopEntry b) => Metres(a.Point, b.Point);

    // Points are [longitude, latitude]. The factors are metres per degree at 16.05 degrees north,
    // on the same ellipsoid that PostGIS uses (WGS 84). Across the city they change by 0.03%.
    private static double Metres(double[] a, double[] b) =>
        double.Hypot((a[0] - b[0]) * 107_008, (a[1] - b[1]) * 110_659);

    private static T[] Read<T>(string file, string? list = null)
    {
        using var document = JsonDocument.Parse(File.ReadAllText(Repository.PathOf("data", $"{file}.json")));
        return document.RootElement.GetProperty(list ?? file).Deserialize<T[]>(JsonSerializerOptions.Web)!;
    }

    private sealed record StopEntry(string Id, string Name, double Latitude, double Longitude)
    {
        public double[] Point => [Longitude, Latitude];
    }

    private sealed record RouteEntry(string From, string To, int Metres, double[][] Line);

    private sealed record TrikeEntry(
        int BodyNumber, string Type, int Seats, string Start, bool Stationed, bool Simulated, int? WaitSeconds, int? ChargeMetres);
}

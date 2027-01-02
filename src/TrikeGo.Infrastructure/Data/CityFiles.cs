using System.Text.Json;
using System.Text.Json.Serialization;
using TrikeGo.Domain;

namespace TrikeGo.Infrastructure.Data;

/// <summary>Reads the files of the folder data (docs/spec.md, section 8).</summary>
public sealed class CityFiles(string folder)
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower) },
    };

    public City ReadCity() => new(
        [.. Read<StopsFile>("stops.json").Stops.Select(stop => new Stop(stop.Id, stop.Name, new GeoPoint(stop.Latitude, stop.Longitude)))],
        [.. Read<RoutesFile>("routes.json").Routes.Select(route => new Route(
            route.From, route.To, route.Metres, [.. route.Line.Select(point => new GeoPoint(point[1], point[0]))]))]);

    public IReadOnlyList<TrikeEntry> ReadFleet() => Read<FleetFile>("fleet.json").Trikes;

    public Tariff ReadTariff()
    {
        var file = Read<TariffFile>("tariff.json");
        return new Tariff
        {
            FirstTwoKilometresByPeople = file.FirstTwoKilometresByPeople,
            ExtraKilometre = file.ExtraKilometre,
            NightFrom = file.NightFrom,
            NightTo = file.NightTo,
            NightPercent = file.NightPercent,
            TimeZone = TimeZoneInfo.FindSystemTimeZoneById(file.TimeZone),
        };
    }

    private T Read<T>(string file) =>
        JsonSerializer.Deserialize<T>(File.ReadAllText(Path.Combine(folder, file)), Options)!;

    private sealed record StopsFile(StopEntry[] Stops);

    private sealed record StopEntry(string Id, string Name, double Latitude, double Longitude);

    private sealed record RoutesFile(RouteEntry[] Routes);

    /// <summary>Each point of the line is longitude and latitude, in this order.</summary>
    private sealed record RouteEntry(string From, string To, int Metres, double[][] Line);

    private sealed record FleetFile(TrikeEntry[] Trikes);

    private sealed record TariffFile(
        Dictionary<int, decimal> FirstTwoKilometresByPeople, decimal ExtraKilometre,
        TimeOnly NightFrom, TimeOnly NightTo, int NightPercent, string TimeZone);
}

/// <summary>One trike in fleet.json. Start is the id of a stop.</summary>
public sealed record TrikeEntry(
    int BodyNumber, string Driver, VehicleType Type, int Seats, string Start,
    bool Simulated, bool Stationed, int? WaitSeconds, int? ChargeMetres);

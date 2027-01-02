namespace TrikeGo.Domain;

/// <summary>What the files in the folder data say about the city. Read once, at the start.</summary>
public sealed class City(IReadOnlyList<Stop> stops, IReadOnlyList<Route> routes)
{
    private readonly Dictionary<(string From, string To), Route> _routes = routes
        .Concat(stops.Select(stop => new Route(stop.Id, stop.Id, 0, [stop.Point])))
        .ToDictionary(route => (route.From, route.To));

    public IReadOnlyList<Stop> Stops { get; } = stops;

    public bool HasStop(string id) => Stops.Any(stop => stop.Id == id);

    /// <summary>The stored route between two stops. From a stop to itself the distance is 0 (STOP-2).</summary>
    public Route RouteBetween(string from, string to) => _routes[(from, to)];
}

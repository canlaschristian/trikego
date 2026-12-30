namespace TrikeGo.Domain;

/// <summary>What the files in the folder data say about the city. Read once, at the start.</summary>
public sealed class City(IReadOnlyList<Stop> stops, IReadOnlyList<Route> routes)
{
    public IReadOnlyList<Stop> Stops { get; } = stops;

    /// <summary>The stored route between two stops. From a stop to itself the distance is 0 (STOP-2).</summary>
    public Route RouteBetween(string from, string to) => throw new NotImplementedException();
}

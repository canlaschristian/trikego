namespace TrikeGo.Domain;

/// <summary>One of the twelve places where a ride can start and end (STOP-1).</summary>
public sealed record Stop(string Id, string Name, GeoPoint Point);

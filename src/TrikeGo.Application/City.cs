using TrikeGo.Domain;

namespace TrikeGo.Application;

/// <summary>What the files in the folder data say about the city. Read once, at the start.</summary>
public sealed record City(IReadOnlyList<Stop> Stops);

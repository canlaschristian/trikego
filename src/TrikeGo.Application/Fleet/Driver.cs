namespace TrikeGo.Application.Fleet;

/// <summary>An invented driver with the one trike they drive.</summary>
public sealed class Driver
{
    public int Id { get; init; }

    public required string Name { get; init; }

    public required int BodyNumber { get; init; }

    /// <summary>False for the two trikes that wait for a person to sign in.</summary>
    public required bool Simulated { get; init; }

    /// <summary>Where a stationed trike waits and returns to (MOVE-3). Empty for all others.</summary>
    public string? HomeStopId { get; init; }

    /// <summary>How long a roaming trike waits between two legs (MOVE-3). Empty for all others.</summary>
    public int? WaitSeconds { get; init; }

    public required bool Online { get; set; }

    public required Vehicle Vehicle { get; init; }

    public required TrikePosition Position { get; init; }
}

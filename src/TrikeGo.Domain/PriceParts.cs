namespace TrikeGo.Domain;

/// <summary>What a ride costs, in pesos, and what the amounts rest on (FARE-5).</summary>
public sealed class PriceParts
{
    /// <summary>For the first 2 km.</summary>
    public required decimal First { get; init; }

    /// <summary>How many completed kilometres after the first 2 are charged.</summary>
    public required int ExtraKilometres { get; init; }

    public required decimal Extra { get; init; }

    /// <summary>0 by day.</summary>
    public required int NightPercent { get; init; }

    public required decimal Night { get; init; }

    public decimal Total => throw new NotImplementedException();
}

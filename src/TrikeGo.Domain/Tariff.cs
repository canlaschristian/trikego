namespace TrikeGo.Domain;

/// <summary>What a ride costs by the ordinance of the city. The amounts stand in data/tariff.json.</summary>
public sealed class Tariff
{
    /// <summary>The price of the first 2 km for the whole ride, by the number of people.</summary>
    public required IReadOnlyDictionary<int, decimal> FirstTwoKilometresByPeople { get; init; }

    /// <summary>The price of each completed kilometre after that, for the whole ride.</summary>
    public required decimal ExtraKilometre { get; init; }

    /// <summary>The night begins at this time of the city and ends before the next one.</summary>
    public required TimeOnly NightFrom { get; init; }

    public required TimeOnly NightTo { get; init; }

    public required int NightPercent { get; init; }

    public required TimeZoneInfo TimeZone { get; init; }

    public TimeOnly CityTimeAt(DateTimeOffset moment) =>
        TimeOnly.FromDateTime(TimeZoneInfo.ConvertTime(moment, TimeZone).DateTime);

    /// <summary>The price of a ride that is booked at this moment (FARE-1, FARE-2).</summary>
    public PriceParts PriceOf(int metres, int people, DateTimeOffset bookedAt)
    {
        var first = FirstTwoKilometresByPeople[people];
        var extraKilometres = Math.Max(0, (metres - 2_000) / 1_000);
        var extra = extraKilometres * ExtraKilometre;
        var nightPercent = CityTimeAt(bookedAt).IsBetween(NightFrom, NightTo) ? NightPercent : 0;

        return new PriceParts
        {
            First = first,
            ExtraKilometres = extraKilometres,
            Extra = extra,
            NightPercent = nightPercent,
            Night = (first + extra) * nightPercent / 100,
        };
    }
}

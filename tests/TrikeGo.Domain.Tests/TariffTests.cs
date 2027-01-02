using System.Globalization;
using System.Text.Json;
using Xunit;

namespace TrikeGo.Domain.Tests;

/// <summary>Calculates with the amounts in data/tariff.json, read without the code with which the app reads them.</summary>
public sealed class TariffTests
{
    private static readonly Tariff Tariff = ReadTariff();

    [Theory(DisplayName = "M3b-1, FARE-1, FARE-2 Every worked example of the spec has its price")]
    [MemberData(nameof(WorkedExamples))]
    public void Every_worked_example_has_its_price(
        int metres, int people, string cityTime, decimal first, decimal extra, decimal night, decimal total)
    {
        var price = Tariff.PriceOf(metres, people, At(cityTime));

        Assert.Equal((first, extra, night, total), (price.First, price.Extra, price.Night, price.Total));
    }

    // None of the worked examples is that short, but eight of the stored routes are.
    [Theory(DisplayName = "FARE-1 A trip of less than 1 km costs as much as the first 2 km")]
    [InlineData(677, "14:00", 0, 50)]
    [InlineData(677, "23:30", 5, 55)]
    public void A_short_trip_costs_the_first_two_kilometres(int metres, string cityTime, decimal night, decimal total)
    {
        var price = Tariff.PriceOf(metres, people: 2, At(cityTime));

        Assert.Equal((50, 0, 0, night, total), (price.First, price.ExtraKilometres, price.Extra, price.Night, price.Total));
    }

    [Theory(DisplayName = "FARE-5 The price names the kilometres and the percentage that it charges")]
    [InlineData(5_000, "14:00", 3, 0)]
    [InlineData(3_900, "23:30", 1, 10)]
    public void The_price_names_what_it_rests_on(int metres, string cityTime, int extraKilometres, int nightPercent)
    {
        var price = Tariff.PriceOf(metres, people: 2, At(cityTime));

        Assert.Equal((extraKilometres, nightPercent), (price.ExtraKilometres, price.NightPercent));
    }

    /// <summary>The fares in section 7 of the spec, row by row.</summary>
    public static TheoryData<int, int, string, decimal, decimal, decimal, decimal> WorkedExamples()
    {
        var examples = new TheoryData<int, int, string, decimal, decimal, decimal, decimal>();
        var rows = File.ReadAllLines(Repository.PathOf("docs", "spec.md"))
            .SkipWhile(line => !line.StartsWith("| Distance | People | Booked at", StringComparison.Ordinal))
            .Skip(2)
            .TakeWhile(line => line.StartsWith('|'));
        foreach (var row in rows)
        {
            var cells = row.Trim('|').Split('|', StringSplitOptions.TrimEntries);
            examples.Add(
                (int)Number(cells[0].Replace(" m", "")), (int)Number(cells[1]), cells[2],
                Number(cells[3]), Number(cells[4]), Number(cells[5]), Number(cells[6].Trim('*')));
        }

        // Otherwise a table that cannot be read would leave nothing to check.
        Assert.Equal(14, examples.Count);
        return examples;
    }

    private static decimal Number(string text) => decimal.Parse(text, NumberStyles.AllowThousands, CultureInfo.InvariantCulture);

    /// <summary>A moment as the app gets it, in UTC. The clocks of the city are always eight hours ahead.</summary>
    private static DateTimeOffset At(string cityTime) => new DateTimeOffset(
        new DateOnly(2027, 1, 15), TimeOnly.ParseExact(cityTime, "HH:mm", CultureInfo.InvariantCulture), TimeSpan.FromHours(8)).ToUniversalTime();

    private static Tariff ReadTariff()
    {
        using var file = JsonDocument.Parse(File.ReadAllText(Repository.PathOf("data", "tariff.json")));
        var tariff = file.RootElement;
        return new Tariff
        {
            FirstTwoKilometresByPeople = tariff.GetProperty("firstTwoKilometresByPeople").Deserialize<Dictionary<int, decimal>>()!,
            ExtraKilometre = tariff.GetProperty("extraKilometre").GetDecimal(),
            NightFrom = tariff.GetProperty("nightFrom").Deserialize<TimeOnly>(),
            NightTo = tariff.GetProperty("nightTo").Deserialize<TimeOnly>(),
            NightPercent = tariff.GetProperty("nightPercent").GetInt32(),
            TimeZone = TimeZoneInfo.FindSystemTimeZoneById(tariff.GetProperty("timeZone").GetString()!),
        };
    }
}

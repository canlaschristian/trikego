using System.Diagnostics.CodeAnalysis;
using System.Globalization;
using TrikeGo.Domain;

namespace TrikeGo.Application.Fares;

/// <summary>A trip with its price. The city time has decided about the night rate, for example "22:40".</summary>
public sealed record EstimateResponse(int Metres, IReadOnlyList<GeoPoint> Line, PriceParts Price, string CityTime);

/// <summary>What a trip would cost if somebody booked it now (FARE-2).</summary>
public sealed class GetEstimate(City city, Tariff tariff, TimeProvider clock)
{
    /// <summary>Gives the estimate, or the code that says why this trip has no price (docs/spec.md, section 5).</summary>
    public bool TryHandle(
        string pickup, string dropOff, int people,
        [NotNullWhen(true)] out EstimateResponse? estimate, [NotNullWhen(false)] out string? refusal)
    {
        estimate = null;
        refusal = !city.HasStop(pickup) || !city.HasStop(dropOff) ? "unknown-stop"
            : pickup == dropOff ? "same-stop"
            : !tariff.FirstTwoKilometresByPeople.ContainsKey(people) ? "people-out-of-range"
            : null;
        if (refusal is not null)
        {
            return false;
        }

        var now = clock.GetUtcNow();
        var route = city.RouteBetween(pickup, dropOff);
        estimate = new EstimateResponse(
            route.Metres, route.Line, tariff.PriceOf(route.Metres, people, now),
            tariff.CityTimeAt(now).ToString("HH:mm", CultureInfo.InvariantCulture));
        return true;
    }
}

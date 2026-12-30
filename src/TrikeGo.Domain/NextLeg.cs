namespace TrikeGo.Domain;

/// <summary>When and where a trike without a ride drives on (MOVE-3, MOVE-4).</summary>
public static class NextLeg
{
    /// <summary>The leg that starts now, or null while the trike is still driving, waits or stays where it is.</summary>
    public static Leg? Of(Leg leg, DateTimeOffset now, int bodyNumber, string? homeStopId, int? waitSeconds, City city)
    {
        if (now < leg.EndsAt.AddSeconds(waitSeconds ?? 0))
        {
            return null;
        }

        // A stationed trike has a home stop, a roaming one a waiting time, and that of a person has neither.
        var here = leg.Route.To;
        var next = homeStopId ?? (waitSeconds is null ? here : AnotherStop(here, bodyNumber, leg.Number, city.Stops));
        return next == here ? null : new Leg(city.RouteBetween(here, next), now, leg.Number + 1);
    }

    /// <summary>Looks like chance, but is the same in every run.</summary>
    private static string AnotherStop(string here, int bodyNumber, int legs, IReadOnlyList<Stop> stops)
    {
        // Simple sums lead some trikes round the same few stops all day. Multiplied by this number (2^32
        // divided by the golden ratio), trikes and legs that follow each other lie far apart.
        var scattered = unchecked((uint)(bodyNumber * 1000 + legs) * 2_654_435_761) >> 16;
        var places = 1 + (int)(scattered % (stops.Count - 1));
        var current = stops.Index().Single(stop => stop.Item.Id == here).Index;
        return stops[(current + places) % stops.Count].Id;
    }
}

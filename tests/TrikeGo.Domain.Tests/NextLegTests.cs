using Xunit;

namespace TrikeGo.Domain.Tests;

public sealed class NextLegTests
{
    private static readonly DateTimeOffset Start = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);

    // Five stops in a row. Every route is 1,200 m long, so every leg takes 27 s.
    private static readonly Stop[] Stops =
        [.. "abcde".Select((id, index) => new Stop(id.ToString(), $"Stop {id}", new GeoPoint(16.04, 120.32 + 0.01 * index)))];
    private static readonly City City = new(
        Stops, [.. from a in Stops from b in Stops where a != b select new Route(a.Id, b.Id, 1_200, [a.Point, b.Point])]);

    [Theory(DisplayName = "MOVE-3 A roaming trike sets off again when its leg and its waiting time are over")]
    [InlineData(0, 26.999, false)]
    [InlineData(0, 27, true)]
    [InlineData(20, 46.999, false)]
    [InlineData(20, 47, true)]
    public void A_roaming_trike_sets_off_again(int waitSeconds, double seconds, bool expected)
    {
        var leg = LegBetween("a", "b", number: 3);

        var next = NextLeg.Of(leg, Start.AddSeconds(seconds), bodyNumber: 105, homeStopId: null, waitSeconds, City);

        Assert.Equal(expected, next is not null);
    }

    [Fact(DisplayName = "MOVE-3 The next leg leads away from the stop where the last one ended, starts now and counts one up")]
    public void The_next_leg_starts_where_the_last_one_ended()
    {
        var now = Start.AddSeconds(100);

        var next = NextLeg.Of(LegBetween("a", "b", number: 3), now, bodyNumber: 105, homeStopId: null, waitSeconds: 0, City);

        Assert.NotNull(next);
        Assert.Equal(("b", now, 4), (next.Route.From, next.StartedAt, next.Number));
        Assert.NotEqual("b", next.Route.To);
    }

    [Fact(DisplayName = "MOVE-3 The next stop follows from body number and count of legs alone, so every run is the same")]
    public void Every_run_is_the_same()
    {
        var run = StopsOfARun(bodyNumber: 105, Start);

        Assert.Equal(run, StopsOfARun(bodyNumber: 105, Start.AddDays(40).AddSeconds(0.5)));
        Assert.NotEqual(run, StopsOfARun(bodyNumber: 106, Start));
        Assert.All(run.Zip(run.Skip(1)), pair => Assert.NotEqual(pair.First, pair.Second));
    }

    [Fact(DisplayName = "MOVE-3 A stationed trike waits at its stop and drives back there from every other stop")]
    public void A_stationed_trike_drives_back_to_its_stop()
    {
        Leg? Next(Leg leg, DateTimeOffset now) => NextLeg.Of(leg, now, bodyNumber: 101, homeStopId: "a", waitSeconds: null, City);
        var away = LegBetween("a", "c", number: 1);

        Assert.Null(Next(LegBetween("a", "a", number: 0), Start.AddDays(1)));
        Assert.Null(Next(away, Start.AddSeconds(26.999)));
        var back = Next(away, Start.AddSeconds(27));

        Assert.NotNull(back);
        Assert.Equal(("c", "a", 2), (back.Route.From, back.Route.To, back.Number));
        Assert.Null(Next(back, Start.AddDays(1)));
    }

    [Fact(DisplayName = "MOVE-4 The trike of a person stays where its last leg has ended")]
    public void The_trike_of_a_person_stays()
    {
        var leg = LegBetween("a", "b", number: 1);

        Assert.Null(NextLeg.Of(leg, Start.AddDays(1), bodyNumber: 111, homeStopId: null, waitSeconds: null, City));
    }

    private static Leg LegBetween(string from, string to, int number) => new(City.RouteBetween(from, to), Start, number);

    private static List<string> StopsOfARun(int bodyNumber, DateTimeOffset start)
    {
        var leg = new Leg(City.RouteBetween("a", "a"), start, Number: 0);
        var stops = new List<string> { "a" };
        for (var count = 0; count < 50; count++)
        {
            leg = NextLeg.Of(leg, leg.EndsAt, bodyNumber, homeStopId: null, waitSeconds: 0, City)!;
            stops.Add(leg.Route.To);
        }

        return stops;
    }
}

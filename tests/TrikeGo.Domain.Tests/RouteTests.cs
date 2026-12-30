using Xunit;

namespace TrikeGo.Domain.Tests;

public sealed class RouteTests
{
    private static readonly DateTimeOffset Start = new(2027, 1, 1, 12, 0, 0, TimeSpan.Zero);
    private static readonly GeoPoint North = new(16.05, 120.33);
    private static readonly GeoPoint South = new(16.04, 120.33);

    // A straight line of 1,107 m. What counts is the stated length: 1,200 m take 27 s at 44.4 m/s.
    private static readonly Route Straight = new("north", "south", 1_200, [North, South]);

    [Theory(DisplayName = "MOVE-2 On a route of 1,200 m the trike has done a third of the line after 9 s")]
    [InlineData(0, 16.05)]
    [InlineData(9, 16.046_667)]
    [InlineData(18, 16.043_333)]
    [InlineData(26.999, 16.04)]
    public void The_point_follows_from_the_time(double seconds, double latitude)
    {
        var leg = new Leg(Straight, Start, Number: 1);

        var point = leg.PointAt(Start.AddSeconds(seconds));

        Assert.Equal(latitude, point.Latitude, 0.000_001);
        Assert.Equal(120.33, point.Longitude);
    }

    [Theory(DisplayName = "MOVE-2 At the end of the leg, and ever after, the trike stands exactly at the stop")]
    [InlineData(27)]
    [InlineData(28)]
    [InlineData(7_200)]
    public void At_the_end_the_trike_stands_at_the_stop(double seconds)
    {
        var leg = new Leg(Straight, Start, Number: 1);

        Assert.Equal(Start.AddSeconds(27), leg.EndsAt);
        Assert.Equal(South, leg.PointAt(Start.AddSeconds(seconds)));
    }

    [Fact(DisplayName = "MOVE-2 A trike whose leg starts only later, because the clock was set back, stands at the first stop")]
    public void Before_the_start_the_trike_stands_at_the_first_stop()
    {
        Assert.Equal(North, new Leg(Straight, Start, Number: 1).PointAt(Start.AddSeconds(-5)));
    }

    [Fact(DisplayName = "MOVE-2 Points that stand close together or twice in the line do not change the speed")]
    public void The_points_of_the_line_do_not_change_the_speed()
    {
        GeoPoint near = new(16.0499, 120.33), middle = new(16.045, 120.33);
        var uneven = new Route("north", "south", 1_200, [North, North, near, middle, middle, South, South]);

        Assert.All(Enumerable.Range(0, 28).Select(second => TimeSpan.FromSeconds(second)), time =>
        {
            Assert.Equal(Straight.PointAfter(time).Latitude, uneven.PointAfter(time).Latitude, 0.000_000_1);
            Assert.Equal(120.33, uneven.PointAfter(time).Longitude);
        });
    }

    [Fact(DisplayName = "MOVE-2 Metres count and not degrees: to the east a degree is shorter than to the south")]
    public void Metres_count_and_not_degrees()
    {
        // 0.01 degrees south are 1,106.6 m, then 0.01 degrees east 1,070.1 m. The middle of the line lies 18.3 m before the corner.
        var corner = new Route("north", "east", 2_000, [North, South, new GeoPoint(16.04, 120.34)]);

        var middle = corner.PointAfter(TimeSpan.FromSeconds(22.5));

        Assert.Equal(120.33, middle.Longitude);
        Assert.InRange((middle.Latitude - South.Latitude) * 110_659, 13, 23);
    }

    [Fact(DisplayName = "STOP-2 The city knows the stored route between two stops, in both directions")]
    public void The_city_knows_the_route_between_two_stops()
    {
        var back = new Route("south", "north", 1_300, [South, North]);
        var city = CityWith(Straight, back);

        Assert.Same(Straight, city.RouteBetween("north", "south"));
        Assert.Same(back, city.RouteBetween("south", "north"));
    }

    [Theory(DisplayName = "STOP-2, MOVE-1 From a stop to itself the distance is 0, and a trike on this leg stands there at any time")]
    [InlineData(0)]
    [InlineData(1)]
    [InlineData(7_200)]
    public void From_a_stop_to_itself_the_distance_is_zero(double seconds)
    {
        var route = CityWith(Straight).RouteBetween("north", "north");

        Assert.Equal(0, route.Metres);
        Assert.Equal(North, new Leg(route, Start, Number: 0).PointAt(Start.AddSeconds(seconds)));
    }

    private static City CityWith(params Route[] routes) =>
        new([new Stop("north", "North", North), new Stop("south", "South", South)], routes);
}

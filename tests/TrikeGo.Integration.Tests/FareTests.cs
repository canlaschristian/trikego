using System.Net;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using TrikeGo.Domain;
using Xunit;

namespace TrikeGo.Integration.Tests;

/// <summary>The price of a trip over HTTP, in a city whose two routes are as long as two worked examples of the spec.</summary>
public sealed class FareTests(PostGisServer database) : IAsyncLifetime
{
    private static readonly City TwoStops = new(
        [new Stop("west", "West", new GeoPoint(16.04, 120.33)), new Stop("east", "East", new GeoPoint(16.04, 120.36))],
        [
            new Route("west", "east", 5_000, [new GeoPoint(16.04, 120.33), new GeoPoint(16.05, 120.35), new GeoPoint(16.04, 120.36)]),
            new Route("east", "west", 3_900, [new GeoPoint(16.04, 120.36), new GeoPoint(16.04, 120.33)]),
        ]);

    /// <summary>It starts at 20:00 in the city.</summary>
    private readonly FakeClock _clock = new();
    private TrikeGoServer _server = null!;
    private WebApplicationFactory<Program> _city = null!;

    public async ValueTask InitializeAsync()
    {
        _server = new TrikeGoServer(await database.CreateEmptyDatabaseAsync(), _clock, seedAccounts: true);
        _city = _server.WithWebHostBuilder(host => host.ConfigureTestServices(services => services.AddSingleton(TwoStops)));
    }

    public ValueTask DisposeAsync() => _server.DisposeAsync();

    [Fact(DisplayName = "M3b-1, FARE-1 By day the estimate answers length, line and price parts of the trip, and nothing else")]
    public async Task A_price_by_day()
    {
        _clock.Advance(TimeSpan.FromHours(18));
        using var browser = await SignInAsync("passenger1");

        using var response = await AskAsync(browser, "pickup=west&dropOff=east&people=2");

        await AssertAnswerAsync(
            """
            {
              "metres": 5000,
              "line": [
                { "latitude": 16.04, "longitude": 120.33 },
                { "latitude": 16.05, "longitude": 120.35 },
                { "latitude": 16.04, "longitude": 120.36 }
              ],
              "price": { "first": 50, "extraKilometres": 3, "extra": 30, "nightPercent": 0, "night": 0, "total": 80 },
              "cityTime": "14:00"
            }
            """, response);
    }

    [Fact(DisplayName = "M3b-1, FARE-2 At night the price is higher by the night rate of the moment in which it is asked for")]
    public async Task A_price_at_night()
    {
        using var browser = await SignInAsync("passenger1");
        _clock.Advance(TimeSpan.FromHours(3.5));

        using var response = await AskAsync(browser, "pickup=east&dropOff=west&people=2");

        await AssertAnswerAsync(
            """
            {
              "metres": 3900,
              "line": [{ "latitude": 16.04, "longitude": 120.36 }, { "latitude": 16.04, "longitude": 120.33 }],
              "price": { "first": 50, "extraKilometres": 1, "extra": 10, "nightPercent": 10, "night": 6, "total": 66 },
              "cityTime": "23:30"
            }
            """, response);
    }

    [Fact(DisplayName = "M3b-2, ACCESS-2 A trip that has no price is refused with 400 and the code of the spec")]
    public async Task A_trip_without_a_price_is_refused()
    {
        (string Question, string Code)[] refusals =
        [
            ("pickup=west&dropOff=west&people=1", "same-stop"),
            ("pickup=nowhere&dropOff=east&people=1", "unknown-stop"),
            ("pickup=west&dropOff=nowhere&people=1", "unknown-stop"),
            ("pickup=west&dropOff=east&people=0", "people-out-of-range"),
            ("pickup=west&dropOff=east&people=5", "people-out-of-range"),
            ("pickup=west&dropOff=east&people=-1", "people-out-of-range"),
            // With more than one fault the first one in the order of the spec counts.
            ("pickup=nowhere&dropOff=nowhere&people=0", "unknown-stop"),
            ("pickup=west&dropOff=west&people=0", "same-stop"),
            // What cannot be read at all has no code of its own.
            ("pickup=west&dropOff=east&people=two", "bad-request"),
            ("dropOff=east&people=1", "bad-request"),
        ];
        using var browser = await SignInAsync("passenger1");

        var answers = new List<(string Question, string Answer)>();
        foreach (var (question, _) in refusals)
        {
            using var response = await AskAsync(browser, question);
            answers.Add((question, await ReadRefusalAsync(response)));
        }

        Assert.Equal(refusals.Select(refusal => (refusal.Question, $"400 {refusal.Code}")), answers);
    }

    [Fact(DisplayName = "M3b-2, ACCESS-1 Only a passenger gets a price: a driver gets 403, and nobody gets 401")]
    public async Task Only_a_passenger_gets_a_price()
    {
        const string question = "pickup=west&dropOff=east&people=1";
        using var nobody = _city.CreateClient();
        using var driver = await SignInAsync("driver1");

        using var toNobody = await AskAsync(nobody, question);
        using var toDriver = await AskAsync(driver, question);

        Assert.Equal("401 not-signed-in", await ReadRefusalAsync(toNobody));
        Assert.Equal("403 wrong-role", await ReadRefusalAsync(toDriver));
    }

    private async Task<HttpClient> SignInAsync(string userName)
    {
        var browser = _city.CreateClient();
        using var signedIn = await browser.SignInAsync(userName);
        Assert.Equal(HttpStatusCode.OK, signedIn.StatusCode);
        return browser;
    }

    private static Task<HttpResponseMessage> AskAsync(HttpClient browser, string question) =>
        browser.GetAsync($"/api/fares/estimate?{question}", TestContext.Current.CancellationToken);

    private static async Task AssertAnswerAsync(string expected, HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var actual = await ReadJsonAsync(response);
        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(expected), actual), $"Expected {expected}, got {actual.ToJsonString()}");
    }

    /// <summary>The status and the code. Every refusal is a ProblemDetails.</summary>
    private static async Task<string> ReadRefusalAsync(HttpResponseMessage response)
    {
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        return $"{(int)response.StatusCode} {(await ReadJsonAsync(response))["code"]}";
    }

    private static async Task<JsonNode> ReadJsonAsync(HttpResponseMessage response) =>
        JsonNode.Parse(await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken))!;
}

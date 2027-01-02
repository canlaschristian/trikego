using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using TrikeGo.Domain.Tests;
using Xunit;

namespace TrikeGo.Integration.Tests;

/// <summary>Holds the table of routes in docs/spec.md, section 5, against the app: which routes exist, and whom each lets in.</summary>
public sealed partial class AccessTests(PostGisServer database) : IAsyncLifetime
{
    /// <summary>The last finished entry of docs/milestones.md. The rows of later ones need no route yet.</summary>
    private const string LastFinishedEntry = "M3b";

    /// <summary>The routes that answer what no other route answers. The rows below stand for them.</summary>
    private static readonly string[] Fallbacks = ["/api/{**path}", "/hubs/{**path}", "/{**path:file}", "/{*path:nonfile}"];

    /// <summary>The rows that name no single route, each with addresses that stand for it.</summary>
    private static readonly Dictionary<string, (string[] Paths, string Answer)> WithoutRoute = new()
    {
        ["any page address, page files"] = (["/", "/ride/1", "/index.html", "/main.js"], "200"),
        ["unknown path under `/api` or `/hubs`, missing file"] = (["/api/unknown", "/hubs/unknown", "/missing.js"], "404 not-found"),
    };

    private static readonly (string? UserName, string? Role)[] People = [(null, null), ("passenger1", "passenger"), ("driver1", "driver")];

    private TrikeGoServer _server = null!;

    public async ValueTask InitializeAsync() =>
        _server = new TrikeGoServer(await database.CreateEmptyDatabaseAsync(), seedAccounts: true);

    public ValueTask DisposeAsync() => _server.DisposeAsync();

    [Fact(DisplayName = "M3a-1, ACCESS-1 Every route of the app has a row in the spec, and every row of a finished entry has its route")]
    public void Routes_and_rows_are_the_same()
    {
        var rows = FinishedRows().SelectMany(row => row.Routes).ToList();
        var routes = RoutesOfTheApp().ToList();

        var withoutRow = string.Join(", ", routes.Except(rows));
        var withoutRoute = string.Join(", ", rows.Except(routes));

        Assert.NotEmpty(rows);
        Assert.True(withoutRow == "" && withoutRoute == "", $"Routes without a row: [{withoutRow}]. Rows without a route: [{withoutRoute}].");
    }

    [Fact(DisplayName = "M3a-1, ACCESS-1 Every route lets nobody, a passenger and a driver in, or refuses them, as its row says")]
    public async Task Every_route_lets_in_whom_its_row_names()
    {
        var faults = new List<string>();
        foreach (var row in FinishedRows())
        {
            foreach (var route in row.Routes)
            {
                foreach (var (userName, role) in People)
                {
                    var expected = ExpectedFor(row.Who, role);
                    var actual = await CallAsync(route, userName);
                    if (actual is not ("401 not-signed-in" or "403 wrong-role" or "500 server-error"))
                    {
                        actual = "let in";
                    }

                    if (actual != expected)
                    {
                        faults.Add($"{route} as {userName ?? "nobody"}: expected {expected}, got {actual}");
                    }
                }
            }
        }

        // Assert.Empty would cut the text off.
        Assert.True(faults.Count == 0, string.Join(Environment.NewLine, faults));
    }

    [Fact(DisplayName = "M3a-1, ACCESS-1 The rows that name no single route hold for nobody, a passenger and a driver")]
    public async Task Rows_without_a_single_route_hold_for_everybody()
    {
        var rows = FinishedRows().Where(row => row.Routes.Count == 0).ToList();
        Assert.Equal(WithoutRoute.Keys.Order(), rows.Select(row => row.Text).Order());
        Assert.All(rows, row => Assert.Equal("public", row.Who));

        var faults = new List<string>();
        foreach (var (paths, expected) in rows.Select(row => WithoutRoute[row.Text]))
        {
            foreach (var path in paths)
            {
                foreach (var (userName, _) in People)
                {
                    var actual = await CallAsync($"GET {path}", userName);
                    if (actual != expected)
                    {
                        faults.Add($"{path} as {userName ?? "nobody"}: expected {expected}, got {actual}");
                    }
                }
            }
        }

        Assert.True(faults.Count == 0, string.Join(Environment.NewLine, faults));
    }

    // The spec names this route below the table, because it exists only in Development mode.
    [Theory(DisplayName = "ACCESS-1 The description of the routes is open in Development mode and does not exist in Production mode")]
    [InlineData("Development", "200")]
    [InlineData("Production", "404 not-found")]
    public async Task The_description_of_the_routes_exists_only_in_development(string environment, string expected)
    {
        await using var server = _server.WithWebHostBuilder(host => host.UseEnvironment(environment));
        using var browser = server.CreateClient();

        Assert.Equal(expected, await CallAsync(browser, "GET /openapi/v1.json"));
    }

    private static string ExpectedFor(string who, string? role) =>
        who == "public" || (role is not null && (who == "signed in" || who.Contains(role))) ? "let in"
        : role is null ? "401 not-signed-in" : "403 wrong-role";

    /// <summary>Calls a route in a browser of its own, because signing out is one of the routes.</summary>
    private async Task<string> CallAsync(string route, string? userName)
    {
        using var browser = _server.CreateClient();
        if (userName is not null)
        {
            using var signedIn = await browser.SignInAsync(userName);
            Assert.Equal(HttpStatusCode.OK, signedIn.StatusCode);
        }

        return await CallAsync(browser, route);
    }

    /// <summary>Returns the status and, of an error, the code.</summary>
    private static async Task<string> CallAsync(HttpClient browser, string route)
    {
        var cancel = TestContext.Current.CancellationToken;
        var (method, path) = (route.Split(' ')[0], route.Split(' ')[1]);
        using var request = new HttpRequestMessage(new HttpMethod(method), path);
        request.Content = method == "GET" ? null : JsonContent.Create(new { });
        using var response = await browser.SendAsync(request, cancel);

        var status = $"{(int)response.StatusCode}";
        return response.Content.Headers.ContentType?.MediaType == "application/problem+json"
            ? $"{status} {JsonNode.Parse(await response.Content.ReadAsStringAsync(cancel))!["code"]}"
            : status;
    }

    private IEnumerable<string> RoutesOfTheApp() =>
        from endpoint in _server.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>()
        let path = $"/{endpoint.RoutePattern.RawText!.TrimStart('/')}"
        where !Fallbacks.Contains(path)
        // A route without a method answers every one. So far that is only /health, which the spec names with GET.
        from method in endpoint.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? ["GET"]
        select $"{method} {path}";

    private static List<Row> FinishedRows() =>
        [.. ReadTable().Where(row => OrderOf(row.Entry).CompareTo(OrderOf(LastFinishedEntry)) <= 0)];

    private static IEnumerable<Row> ReadTable()
    {
        var lines = File.ReadAllLines(Repository.PathOf("docs", "spec.md"));
        return lines
            .SkipWhile(line => !line.StartsWith("| Route | Who |", StringComparison.Ordinal))
            .Skip(2)
            .TakeWhile(line => line.StartsWith('|'))
            .Select(line => line.Trim('|').Split('|', StringSplitOptions.TrimEntries))
            .Select(cells => new Row(cells[0], [.. Route().Matches(cells[0]).Select(route => route.Groups[1].Value)], cells[1], cells[3]));
    }

    /// <summary>M2a comes before M10a. As texts they would stand the other way round.</summary>
    private static (int Number, string Letter) OrderOf(string entry)
    {
        var name = Entry().Match(entry);
        return (int.Parse(name.Groups[1].Value), name.Groups[2].Value);
    }

    [GeneratedRegex("`([A-Z]+ /[^`]*)`")]
    private static partial Regex Route();

    [GeneratedRegex("^M([0-9]+)([a-z]?)")]
    private static partial Regex Entry();

    private sealed record Row(string Text, IReadOnlyList<string> Routes, string Who, string Entry);
}

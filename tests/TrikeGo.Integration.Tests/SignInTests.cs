using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Net.Http.Headers;
using TrikeGo.Infrastructure.Accounts;
using Xunit;

namespace TrikeGo.Integration.Tests;

public sealed class SignInTests(PostGisServer database) : IAsyncLifetime
{
    private readonly FakeClock _clock = new();
    private string _connectionString = null!;
    private TrikeGoServer _server = null!;

    public async ValueTask InitializeAsync()
    {
        _connectionString = await database.CreateEmptyDatabaseAsync();
        // It starts with the first question of a test.
        _server = new TrikeGoServer(_connectionString, _clock, seedAccounts: true);
    }

    public ValueTask DisposeAsync() => _server.DisposeAsync();

    [Fact(DisplayName = "M3a-3 Signing in and GET /api/auth/me answer id, name and role of the person, and nothing else")]
    public async Task The_answer_says_who_is_signed_in()
    {
        // docs/spec.md, section 8
        (string UserName, string Name, string Role)[] people =
        [
            ("passenger1", "Ana S.", "passenger"), ("passenger2", "Ben T.", "passenger"), ("passenger3", "Lea V.", "passenger"),
            ("driver1", "Edgar P.", "driver"), ("driver2", "Tess R.", "driver"),
        ];
        var ids = new HashSet<Guid>();
        foreach (var (userName, name, role) in people)
        {
            using var browser = _server.CreateClient();

            using var signedIn = await browser.SignInAsync(userName);
            var person = await ReadJsonAsync(signedIn);
            var me = await ReadJsonAsync(await GetAsync(browser, "/api/auth/me"));

            Assert.True(ids.Add(person["id"]!.GetValue<Guid>()));
            AssertJson($$"""{ "id": "{{person["id"]}}", "name": "{{name}}", "role": "{{role}}" }""", person);
            AssertJson(person.ToJsonString(), me);
        }
    }

    [Theory(DisplayName = "M3a-3 A wrong password and an unknown name get the same refusal and no cookie")]
    [InlineData("passenger1", "Trike-demo-2")]
    [InlineData("passenger9", "Trike-demo-1")]
    public async Task A_wrong_password_and_an_unknown_name_are_refused(string userName, string password)
    {
        using var browser = _server.CreateClient();

        using var response = await browser.SignInAsync(userName, password);

        await AssertRefusalAsync(response, HttpStatusCode.Unauthorized, "wrong-name-or-password");
        Assert.False(response.Headers.Contains(HeaderNames.SetCookie));
        using var me = await GetAsync(browser, "/api/auth/me");
        Assert.Equal(HttpStatusCode.NoContent, me.StatusCode);
    }

    [Fact(DisplayName = "M3a-3 The sign-in is a cookie that scripts cannot read and other websites cannot use")]
    public async Task The_cookie_is_protected()
    {
        using var browser = _server.CreateClient();

        using var response = await browser.SignInAsync("passenger1");

        var cookie = SetCookieHeaderValue.Parse(Assert.Single(response.Headers.GetValues(HeaderNames.SetCookie)));
        Assert.Equal("trikego", cookie.Name.Value);
        Assert.True(cookie.HttpOnly);
        Assert.Equal(SameSiteMode.Strict, cookie.SameSite);
        Assert.Equal("/", cookie.Path.Value);
        // Without an end the browser forgets it when it closes.
        Assert.Null(cookie.Expires);
        Assert.Null(cookie.MaxAge);
    }

    [Theory(DisplayName = "M3a-3 The cookie is Secure over HTTPS, and only there")]
    [InlineData("https://localhost", true)]
    [InlineData("http://localhost", false)]
    public async Task The_cookie_is_secure_over_https(string address, bool secure)
    {
        using var browser = _server.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri(address) });

        using var response = await browser.SignInAsync("passenger1");

        Assert.Equal(secure, SetCookieHeaderValue.Parse(Assert.Single(response.Headers.GetValues(HeaderNames.SetCookie))).Secure);
    }

    [Fact(DisplayName = "M3a-3 After signing out, POST /api/auth/logout gives 401 and GET /api/auth/me 204")]
    public async Task Nobody_is_signed_in_after_signing_out()
    {
        using var browser = _server.CreateClient();
        using var signedIn = await browser.SignInAsync("passenger1");

        using var signedOut = await SignOutAsync(browser);
        using var again = await SignOutAsync(browser);
        using var me = await GetAsync(browser, "/api/auth/me");

        Assert.Equal(HttpStatusCode.NoContent, signedOut.StatusCode);
        await AssertRefusalAsync(again, HttpStatusCode.Unauthorized, "not-signed-in");
        Assert.Equal(HttpStatusCode.NoContent, me.StatusCode);
    }

    [Fact(DisplayName = "ACCESS-4 Signing in as somebody else replaces the first person")]
    public async Task Signing_in_as_somebody_else_replaces_the_first_person()
    {
        using var browser = _server.CreateClient();
        using var first = await browser.SignInAsync("passenger1");

        using var second = await browser.SignInAsync("driver1");

        Assert.Equal("Edgar P.", (string?)(await ReadJsonAsync(await GetAsync(browser, "/api/auth/me")))["name"]);
    }

    [Fact(DisplayName = "ACCESS-6 One day after signing in the sign-in no longer counts, however much it was used")]
    public async Task A_sign_in_ends_after_one_day()
    {
        using var browser = _server.CreateClient();
        using var signedIn = await browser.SignInAsync("passenger1");
        for (var hour = 1; hour <= 24; hour++)
        {
            _clock.Advance(TimeSpan.FromHours(1));
            using var used = await GetAsync(browser, "/api/auth/me");
            Assert.Equal(HttpStatusCode.OK, used.StatusCode);
        }

        _clock.Advance(TimeSpan.FromSeconds(1));

        using var me = await GetAsync(browser, "/api/auth/me");
        using var signedOut = await SignOutAsync(browser);
        Assert.Equal(HttpStatusCode.NoContent, me.StatusCode);
        await AssertRefusalAsync(signedOut, HttpStatusCode.Unauthorized, "not-signed-in");
    }

    [Fact(DisplayName = "ACCESS-6 A cookie that cannot be read any more counts as nobody")]
    public async Task A_cookie_that_cannot_be_read_counts_as_nobody()
    {
        // Like after "docker compose down", which deletes the keys.
        using var browser = _server.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
        browser.DefaultRequestHeaders.Add(HeaderNames.Cookie, "trikego=unreadable");

        using var me = await GetAsync(browser, "/api/auth/me");
        using var signedOut = await SignOutAsync(browser);

        Assert.Equal(HttpStatusCode.NoContent, me.StatusCode);
        await AssertRefusalAsync(signedOut, HttpStatusCode.Unauthorized, "not-signed-in");
    }

    [Fact(DisplayName = "M3a-3 GET /api/auth/me names nobody when the account is gone")]
    public async Task Nobody_is_signed_in_when_the_account_is_gone()
    {
        using var browser = _server.CreateClient();
        using var signedIn = await browser.SignInAsync("passenger1");
        await _server.InDatabaseAsync(db => db.Users.Where(account => account.UserName == "passenger1")
            .ExecuteDeleteAsync(TestContext.Current.CancellationToken));

        using var me = await GetAsync(browser, "/api/auth/me");

        Assert.Equal(HttpStatusCode.NoContent, me.StatusCode);
    }

    // A form on another website can send its text only as text/plain or like a form, never as JSON.
    [Theory(DisplayName = "ACCESS-2 A sign-in that cannot be read is refused with a code")]
    [InlineData("{}", "application/json", HttpStatusCode.BadRequest)]
    [InlineData("""{ "userName": "passenger1" }""", "application/json", HttpStatusCode.BadRequest)]
    [InlineData("no JSON", "application/json", HttpStatusCode.BadRequest)]
    [InlineData("""{ "userName": "passenger1", "password": "Trike-demo-1" }""", "text/plain", HttpStatusCode.UnsupportedMediaType)]
    public async Task A_sign_in_that_cannot_be_read_is_refused(string body, string type, HttpStatusCode status)
    {
        using var browser = _server.CreateClient();
        using var content = new StringContent(body, Encoding.UTF8, type);

        using var response = await browser.PostAsync("/api/auth/login", content, TestContext.Current.CancellationToken);

        await AssertRefusalAsync(response, status, "bad-request");
    }

    [Fact(DisplayName = "ACCESS-1 A route for drivers refuses nobody with 401 and a passenger with 403, and lets a driver in")]
    public async Task The_wrong_role_is_refused()
    {
        // The app has no route for one role yet, so this test brings its own.
        await using var server = _server.WithWebHostBuilder(host => host.ConfigureTestServices(services =>
            services.AddControllers().AddApplicationPart(typeof(DriversOnlyController).Assembly)));
        using var browser = server.CreateClient();

        using var nobody = await GetAsync(browser, "/api/drivers-only");
        using var passenger = await browser.SignInAsync("passenger1");
        using var wrongRole = await GetAsync(browser, "/api/drivers-only");
        using var driver = await browser.SignInAsync("driver1");
        using var rightRole = await GetAsync(browser, "/api/drivers-only");

        await AssertRefusalAsync(nobody, HttpStatusCode.Unauthorized, "not-signed-in");
        await AssertRefusalAsync(wrongRole, HttpStatusCode.Forbidden, "wrong-role");
        Assert.Equal(HttpStatusCode.OK, rightRole.StatusCode);
    }

    [Fact(DisplayName = "ACCESS-1 Where no route answers, nobody gets 401 and is not sent to a sign-in page")]
    public async Task A_request_without_a_route_is_refused()
    {
        using var browser = _server.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        // Pages can only be read.
        using var response = await browser.PostAsync("/", null, TestContext.Current.CancellationToken);

        await AssertRefusalAsync(response, HttpStatusCode.Unauthorized, "not-signed-in");
    }

    [Fact(DisplayName = "M3a-5 With Demo__SeedAccounts off and an empty database, every account that the README publishes gets 401")]
    public async Task Without_the_setting_no_published_account_exists()
    {
        await using var server = new TrikeGoServer(_connectionString);
        using var browser = server.CreateClient();
        Assert.Equal(["driver1", "driver2", "passenger1", "passenger2", "passenger3"], PublishedAccounts.Passwords.Keys.Order());

        foreach (var userName in PublishedAccounts.Passwords.Keys)
        {
            using var response = await browser.SignInAsync(userName);

            await AssertRefusalAsync(response, HttpStatusCode.Unauthorized, "wrong-name-or-password");
        }
    }

    [Fact(DisplayName = "M3a-5 A second start with the same database changes no account")]
    public async Task A_second_start_changes_no_account()
    {
        var before = await ReadAccountsAsync(_server);
        await using var second = new TrikeGoServer(_connectionString, seedAccounts: true);

        var after = await ReadAccountsAsync(second);

        Assert.Equal(5, before.Count);
        Assert.Equal(before, after);
    }

    [Fact(DisplayName = "M3a-5 An account has the same id in every database")]
    public async Task An_account_has_the_same_id_in_every_database()
    {
        await using var other = new TrikeGoServer(await database.CreateEmptyDatabaseAsync(), seedAccounts: true);
        using var here = _server.CreateClient();
        using var there = other.CreateClient();

        using var signedInHere = await here.SignInAsync("driver2");
        using var signedInThere = await there.SignInAsync("driver2");

        Assert.Equal((string?)(await ReadJsonAsync(signedInHere))["id"], (string?)(await ReadJsonAsync(signedInThere))["id"]);
    }

    /// <summary>Each account with all its columns as one text.</summary>
    private static Task<List<string>> ReadAccountsAsync(TrikeGoServer server) => server.InDatabaseAsync(db => db.Database
        .SqlQuery<string>($"""SELECT accounts::text AS "Value" FROM accounts ORDER BY id""")
        .ToListAsync(TestContext.Current.CancellationToken));

    private static Task<HttpResponseMessage> GetAsync(HttpClient browser, string path) =>
        browser.GetAsync(path, TestContext.Current.CancellationToken);

    private static Task<HttpResponseMessage> SignOutAsync(HttpClient browser) =>
        browser.PostAsync("/api/auth/logout", null, TestContext.Current.CancellationToken);

    private static async Task<JsonNode> ReadJsonAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return JsonNode.Parse(await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken))!;
    }

    private static async Task AssertRefusalAsync(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        Assert.Equal(status, response.StatusCode);
        // The usual way to a sign-in page. This app has none.
        Assert.Null(response.Headers.Location);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var body = JsonNode.Parse(await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken))!;
        Assert.Equal(code, (string?)body["code"]);
    }

    private static void AssertJson(string expected, JsonNode actual) =>
        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(expected), actual), $"Expected {expected}, got {actual.ToJsonString()}");
}

[ApiController]
[Route("api/drivers-only")]
public sealed class DriversOnlyController : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = nameof(Role.Driver))]
    public string Get() => "a driver";
}

using System.Net;
using Xunit;

namespace TrikeGo.Integration.Tests;

/// <summary>Every route is closed unless it says otherwise. The page must stay open, or nobody could reach the button to sign in.</summary>
public sealed class PageFileTests(PostGisServer database) : IAsyncLifetime
{
    private TrikeGoServer _server = null!;

    public async ValueTask InitializeAsync() => _server = new TrikeGoServer(await database.CreateEmptyDatabaseAsync());

    public ValueTask DisposeAsync() => _server.DisposeAsync();

    [Theory(DisplayName = "M3a-2 Without a cookie the start page, its script and a deep link open")]
    [InlineData("/", "text/html", "The page of the tests")]
    [InlineData("/main.js", "text/javascript", "The script of the page of the tests")]
    [InlineData("/ride/1", "text/html", "The page of the tests")]
    public async Task The_page_opens_without_a_cookie(string path, string type, string text)
    {
        var cancel = TestContext.Current.CancellationToken;
        using var browser = _server.CreateClient();

        using var response = await browser.GetAsync(path, cancel);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(type, response.Content.Headers.ContentType?.MediaType);
        Assert.Contains(text, await response.Content.ReadAsStringAsync(cancel));
    }
}

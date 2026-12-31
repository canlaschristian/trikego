using System.Net.Http.Json;
using System.Text.RegularExpressions;
using TrikeGo.Domain.Tests;
using Xunit;

namespace TrikeGo.Integration.Tests;

/// <summary>The accounts for people, with their passwords as the README publishes them.</summary>
public static partial class PublishedAccounts
{
    public static IReadOnlyDictionary<string, string> Passwords { get; } =
        Row().Matches(File.ReadAllText(Repository.PathOf("README.md")))
            .ToDictionary(row => row.Groups["userName"].Value, row => row.Groups["password"].Value);

    /// <summary>Signs in through the login route, by default with the published password. The client keeps the cookie, as a browser does.</summary>
    public static Task<HttpResponseMessage> SignInAsync(this HttpClient browser, string userName, string? password = null) =>
        browser.PostAsJsonAsync(
            "/api/auth/login", new { userName, password = password ?? Passwords[userName] }, TestContext.Current.CancellationToken);

    [GeneratedRegex(@"^\| `(?<userName>(passenger|driver)\d)` \| `(?<password>[^`]+)` \|", RegexOptions.Multiline)]
    private static partial Regex Row();
}

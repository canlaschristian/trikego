using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Logging;
using TrikeGo.Api;
using Xunit;

namespace TrikeGo.Integration.Tests;

/// <summary>A small server of its own with the error handling of the app and one route that fails.</summary>
public sealed class ErrorAnswerTests : IAsyncLifetime
{
    private WebApplication? _app;
    private readonly HttpClient _http = new();

    public async ValueTask InitializeAsync()
    {
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        builder.Logging.ClearProviders();
        builder.Services.AddErrorAnswers();
        _app = builder.Build();
        _app.UseErrorAnswers();
        _app.MapGet("/fault", string () => throw new InvalidOperationException("a detail for the log only"));
        await _app.StartAsync();
        _http.BaseAddress = new Uri(_app.Urls.Single());
    }

    public async ValueTask DisposeAsync()
    {
        _http.Dispose();
        if (_app is not null)
        {
            await _app.DisposeAsync();
        }
    }

    [Theory(DisplayName = "ACCESS-2 Errors are ProblemDetails with a short code")]
    [InlineData("/fault", HttpStatusCode.InternalServerError, "server-error")]
    [InlineData("/nowhere", HttpStatusCode.NotFound, "not-found")]
    public async Task Errors_are_problem_details_with_a_code(string path, HttpStatusCode status, string code)
    {
        var cancel = TestContext.Current.CancellationToken;

        using var response = await _http.GetAsync(path, cancel);

        Assert.Equal(status, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancel));
        Assert.Equal(code, body.RootElement.GetProperty("code").GetString());
    }

    [Fact(DisplayName = "ACCESS-2 An unexpected fault is answered without details")]
    public async Task An_unexpected_fault_is_answered_without_details()
    {
        var cancel = TestContext.Current.CancellationToken;

        using var response = await _http.GetAsync("/fault", cancel);

        var body = await response.Content.ReadAsStringAsync(cancel);
        Assert.DoesNotContain("a detail for the log only", body);
        Assert.DoesNotContain(nameof(InvalidOperationException), body);
    }
}

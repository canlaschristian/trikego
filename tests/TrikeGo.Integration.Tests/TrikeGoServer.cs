using System.Collections.Concurrent;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using TrikeGo.Api;
using TrikeGo.Application.Fleet;
using TrikeGo.Infrastructure.Data;
using Xunit;

namespace TrikeGo.Integration.Tests;

/// <summary>
/// The whole app, answering over HTTP, on a database of its own and on the small city in TestData,
/// which has no trikes. A test creates the trikes it needs. The clock stands still, and the background
/// loop does a step only when a test says so. The accounts for people exist only if a test asks for them.
/// </summary>
public sealed class TrikeGoServer(string connectionString, FakeClock? clock = null, bool seedAccounts = false)
    : WebApplicationFactory<Program>
{
    private readonly FakeClock _clock = clock ?? new FakeClock();
    private readonly ErrorLog _log = new();

    /// <summary>What the app has written into its log as an error.</summary>
    public IReadOnlyCollection<(string Message, Exception? Exception)> Errors => _log.Errors;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder
            .UseEnvironment("Production")
            .UseSetting("ConnectionStrings:Database", connectionString)
            .UseSetting("DataFolder", Path.Combine(AppContext.BaseDirectory, "TestData"))
            .UseWebRoot(Path.Combine(AppContext.BaseDirectory, "TestData", "wwwroot"))
            .ConfigureTestServices(services => services
                .AddSingleton<TimeProvider>(_clock)
                .AddSingleton<ILoggerFactory>(new LoggerFactory([_log])));
        if (seedAccounts)
        {
            builder.UseSetting("Demo:SeedAccounts", "true");
        }
    }

    /// <summary>One step of the background loop at the time of the clock.</summary>
    public Task StepAsync() =>
        Services.GetRequiredService<BackgroundLoop>().StepAsync(_clock.GetUtcNow(), TestContext.Current.CancellationToken);

    public Task StoreAsync(params Driver[] drivers) => InDatabaseAsync(db =>
    {
        db.AddRange(drivers);
        return db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });

    public async Task<T> InDatabaseAsync<T>(Func<AppDbContext, Task<T>> action)
    {
        await using var scope = Services.CreateAsyncScope();
        return await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    private sealed class ErrorLog : ILoggerProvider, ILogger
    {
        public ConcurrentQueue<(string Message, Exception? Exception)> Errors { get; } = [];

        public ILogger CreateLogger(string categoryName) => this;

        public bool IsEnabled(LogLevel level) => level >= LogLevel.Error;

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public void Log<TState>(LogLevel level, EventId id, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            if (IsEnabled(level))
            {
                Errors.Enqueue((formatter(state, exception), exception));
            }
        }

        public void Dispose()
        {
        }
    }
}

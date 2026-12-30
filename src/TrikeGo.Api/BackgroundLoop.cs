using TrikeGo.Application.Fleet;

namespace TrikeGo.Api;

/// <summary>What happens without a request: one step a second (docs/implementation-plan.md, section 6).</summary>
public sealed class BackgroundLoop(IServiceScopeFactory scopes, TimeProvider clock, ILogger<BackgroundLoop> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stopping)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1), clock);
        while (await timer.WaitForNextTickAsync(stopping))
        {
            try
            {
                await StepAsync(clock.GetUtcNow(), stopping);
            }
            catch (Exception fault) when (!stopping.IsCancellationRequested)
            {
                // For example while the database is away. Uncaught, it would stop the whole app.
                logger.LogError(fault, "This step of the background loop failed. The next one follows in a second.");
            }
        }
    }

    /// <summary>One step. The timer calls it in the app, and tests call it with a time of their own.</summary>
    public async Task StepAsync(DateTimeOffset now, CancellationToken cancel)
    {
        await using var scope = scopes.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<MoveTrikes>().HandleAsync(now, cancel);
    }
}

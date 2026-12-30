namespace TrikeGo.Api;

/// <summary>What happens without a request, once a second (docs/implementation-plan.md, section 6).</summary>
public sealed class BackgroundLoop
{
    /// <summary>One step. The timer calls it in the app, and tests call it with a time of their own.</summary>
    public Task StepAsync(DateTimeOffset now, CancellationToken cancel) => throw new NotImplementedException();
}

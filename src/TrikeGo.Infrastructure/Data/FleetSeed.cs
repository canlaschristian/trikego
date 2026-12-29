namespace TrikeGo.Infrastructure.Data;

/// <summary>Creates the trikes of data/fleet.json. Runs at every start and only adds what is missing.</summary>
public sealed class FleetSeed
{
    public Task RunAsync(CancellationToken cancel = default) => throw new NotImplementedException();
}

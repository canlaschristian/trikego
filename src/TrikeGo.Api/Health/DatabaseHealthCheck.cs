using Microsoft.Extensions.Diagnostics.HealthChecks;
using TrikeGo.Infrastructure.Data;

namespace TrikeGo.Api.Health;

/// <summary>Healthy as long as the database accepts a new connection.</summary>
public sealed class DatabaseHealthCheck(AppDbContext db) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context, CancellationToken cancellationToken = default) =>
        await db.Database.CanConnectAsync(cancellationToken)
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Unhealthy();
}

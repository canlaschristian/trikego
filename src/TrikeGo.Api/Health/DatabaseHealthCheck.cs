using Microsoft.Extensions.Diagnostics.HealthChecks;
using Npgsql;

namespace TrikeGo.Api.Health;

/// <summary>Healthy as long as the database accepts a new connection.</summary>
/// <remarks>
/// Not through AppDbContext: that sends a query on an open connection. When the database hangs,
/// cancelling this query opens a second connection, which hangs as well, for close to a minute.
/// </remarks>
public sealed class DatabaseHealthCheck(string connectionString) : IHealthCheck
{
    private readonly string _connectionString =
        new NpgsqlConnectionStringBuilder(connectionString) { Pooling = false }.ConnectionString;

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        // Does not wait for the driver, because it does not obey the token at every step.
        // An attempt that is left alone here ends by the driver's own time limit.
        await ConnectAsync(cancellationToken).WaitAsync(cancellationToken);
        return HealthCheckResult.Healthy();
    }

    private async Task ConnectAsync(CancellationToken cancellationToken)
    {
        await using var connection = new NpgsqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
    }
}

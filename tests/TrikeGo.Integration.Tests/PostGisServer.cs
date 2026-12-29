using Npgsql;
using Testcontainers.PostgreSql;
using TrikeGo.Integration.Tests;
using Xunit;

[assembly: AssemblyFixture(typeof(PostGisServer))]

namespace TrikeGo.Integration.Tests;

/// <summary>A real PostgreSQL with PostGIS in a container. All test classes use this one, each with databases of its own.</summary>
public sealed class PostGisServer : IAsyncLifetime
{
    // The same image as in compose.yaml.
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgis/postgis:17-3.7").Build();

    public async ValueTask InitializeAsync() => await _container.StartAsync();

    public ValueTask DisposeAsync() => _container.DisposeAsync();

    /// <summary>
    /// Creates a database without PostGIS and returns its connection string. The image installs PostGIS
    /// in the databases it brings, so a test on those would not notice that our migration is missing.
    /// </summary>
    public async Task<string> CreateEmptyDatabaseAsync()
    {
        var name = $"test_{Guid.NewGuid():N}";
        var result = await _container.ExecScriptAsync($"CREATE DATABASE {name} TEMPLATE template0;");
        Assert.True(result.ExitCode == 0, result.Stderr);

        return new NpgsqlConnectionStringBuilder(_container.GetConnectionString()) { Database = name }.ConnectionString;
    }
}

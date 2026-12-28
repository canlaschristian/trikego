using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using NetTopologySuite.Geometries;
using TrikeGo.Infrastructure;
using TrikeGo.Infrastructure.Data;
using Xunit;

namespace TrikeGo.Integration.Tests;

public sealed class MigrationTests(PostGisServer server) : IClassFixture<PostGisServer>
{
    [Fact(DisplayName = "M1-5 All migrations run on an empty database")]
    public async Task All_migrations_run_on_an_empty_database()
    {
        var cancel = TestContext.Current.CancellationToken;
        await using var services = await ServicesWithEmptyDatabaseAsync();
        var database = services.GetRequiredService<AppDbContext>().Database;

        await database.MigrateAsync(cancel);

        Assert.NotEmpty(await database.GetAppliedMigrationsAsync(cancel));
        Assert.Empty(await database.GetPendingMigrationsAsync(cancel));
    }

    [Theory(DisplayName = "M1-5 Two points about 3 km apart are within 3,100 m and not within 2,900 m")]
    [InlineData(3_100, true)]
    [InlineData(2_900, false)]
    public async Task Distances_on_geography_are_metres(double metres, bool expected)
    {
        var cancel = TestContext.Current.CancellationToken;
        await using var services = await ServicesWithEmptyDatabaseAsync();
        var database = services.GetRequiredService<AppDbContext>().Database;
        await database.MigrateAsync(cancel);
        // X is longitude, Y is latitude. At 16 degrees north, 0.028 degrees to the east are about 2,996 m.
        var here = new Point(120.330, 16.040) { SRID = 4326 };
        var there = new Point(120.358, 16.040) { SRID = 4326 };

        var within = await database
            .SqlQuery<bool>($"SELECT ST_DWithin({here}::geography, {there}::geography, {metres}) AS \"Value\"")
            .SingleAsync(cancel);

        Assert.Equal(expected, within);
    }

    private async Task<ServiceProvider> ServicesWithEmptyDatabaseAsync() =>
        new ServiceCollection()
            .AddInfrastructure(await server.CreateEmptyDatabaseAsync())
            .BuildServiceProvider();
}

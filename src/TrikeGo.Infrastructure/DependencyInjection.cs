using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TrikeGo.Application;
using TrikeGo.Infrastructure.Data;

namespace TrikeGo.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, string connectionString) => services
        .AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite()))
        .AddScoped<IAppDbContext>(provider => provider.GetRequiredService<AppDbContext>());

    /// <summary>The stops and the fleet, read from the files in this folder.</summary>
    public static IServiceCollection AddCityData(this IServiceCollection services, string dataFolder) => services
        .AddSingleton(new CityFiles(dataFolder))
        .AddSingleton(provider => provider.GetRequiredService<CityFiles>().ReadCity())
        .AddScoped<FleetSeed>();
}

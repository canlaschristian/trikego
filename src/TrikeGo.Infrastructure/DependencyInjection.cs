using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TrikeGo.Infrastructure.Data;

namespace TrikeGo.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, string connectionString) =>
        services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite()));
}

using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TrikeGo.Application;
using TrikeGo.Application.Fleet;

namespace TrikeGo.Infrastructure.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IAppDbContext
{
    public DbSet<Driver> Drivers => Set<Driver>();

    public DbSet<TrikePosition> TrikePositions => Set<TrikePosition>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasPostgresExtension("postgis");

        modelBuilder.Entity<Driver>(driver =>
        {
            driver.ToTable("drivers");
            driver.HasIndex(d => d.BodyNumber).IsUnique();
            driver.HasOne(d => d.Vehicle).WithOne().HasForeignKey<Vehicle>(v => v.DriverId);
            driver.HasOne(d => d.Position).WithOne(p => p.Driver).HasForeignKey<TrikePosition>(p => p.DriverId);
        });
        modelBuilder.Entity<Vehicle>(vehicle =>
        {
            vehicle.ToTable("vehicles");
            vehicle.HasKey(v => v.DriverId);
            vehicle.Property(v => v.Type).HasConversion<string>();
        });
        modelBuilder.Entity<TrikePosition>(position =>
        {
            position.ToTable("trike_positions");
            position.HasKey(p => p.DriverId);
            // On geography PostGIS measures in metres; on geometry it would be degrees.
            position.Property(p => p.Point).HasColumnType("geography (point, 4326)");
            // Not stored yet.
            position.Ignore(p => p.FromStopId).Ignore(p => p.ToStopId).Ignore(p => p.LegStartedAt).Ignore(p => p.LegCount);
        });

        UseSnakeCase(modelBuilder);
    }

    /// <summary>PostgreSQL wants names with capitals in quotes, so the columns are body_number and not BodyNumber.</summary>
    private static void UseSnakeCase(ModelBuilder modelBuilder)
    {
        foreach (var property in modelBuilder.Model.GetEntityTypes().SelectMany(entity => entity.GetProperties()))
        {
            property.SetColumnName(JsonNamingPolicy.SnakeCaseLower.ConvertName(property.Name));
        }
    }
}

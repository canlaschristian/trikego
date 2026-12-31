using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using TrikeGo.Application;
using TrikeGo.Application.Fleet;
using TrikeGo.Infrastructure.Accounts;

namespace TrikeGo.Infrastructure.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityUserContext<Account, Guid>(options), IAppDbContext
{
    public DbSet<Driver> Drivers => Set<Driver>();

    public DbSet<TrikePosition> TrikePositions => Set<TrikePosition>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.HasPostgresExtension("postgis");

        modelBuilder.Entity<Account>(account =>
        {
            account.ToTable("accounts");
            account.Property(a => a.Role).HasConversion<string>();
        });
        // Identity expects these three. Nothing in the app writes into them.
        modelBuilder.Entity<IdentityUserClaim<Guid>>().ToTable("account_claims");
        modelBuilder.Entity<IdentityUserLogin<Guid>>().ToTable("account_logins");
        modelBuilder.Entity<IdentityUserToken<Guid>>().ToTable("account_tokens");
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

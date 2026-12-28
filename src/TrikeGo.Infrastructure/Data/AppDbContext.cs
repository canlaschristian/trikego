using Microsoft.EntityFrameworkCore;

namespace TrikeGo.Infrastructure.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options);

using Microsoft.EntityFrameworkCore;
using TrikeGo.Application.Fleet;

namespace TrikeGo.Application;

/// <summary>The tables, without a word about the database behind them.</summary>
public interface IAppDbContext
{
    DbSet<TrikePosition> TrikePositions { get; }
}

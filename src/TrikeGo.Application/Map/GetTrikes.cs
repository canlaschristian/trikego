using TrikeGo.Domain;

namespace TrikeGo.Application.Map;

public sealed record TrikeResponse(Guid Id, VehicleType Type, GeoPoint Point);

/// <summary>The trikes on the public map: all that are online.</summary>
public sealed class GetTrikes(IAppDbContext db)
{
    public Task<IReadOnlyList<TrikeResponse>> HandleAsync(CancellationToken cancel) =>
        throw new NotImplementedException();
}

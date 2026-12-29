using TrikeGo.Domain;

namespace TrikeGo.Application.Stops;

public sealed class GetStops(City city)
{
    public IReadOnlyList<Stop> Handle() => throw new NotImplementedException();
}

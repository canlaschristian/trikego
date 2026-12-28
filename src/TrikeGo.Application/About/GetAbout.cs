namespace TrikeGo.Application.About;

public sealed record AboutResponse(string Name, string Version);

public sealed class GetAbout
{
    public AboutResponse Handle() => throw new NotImplementedException();
}

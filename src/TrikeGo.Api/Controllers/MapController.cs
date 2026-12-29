using Microsoft.AspNetCore.Mvc;
using TrikeGo.Application.Map;

namespace TrikeGo.Api.Controllers;

[ApiController]
[Route("api/map")]
public sealed class MapController(GetTrikes getTrikes) : ControllerBase
{
    [HttpGet("trikes")]
    public Task<IReadOnlyList<TrikeResponse>> GetTrikes(CancellationToken cancel) => getTrikes.HandleAsync(cancel);
}

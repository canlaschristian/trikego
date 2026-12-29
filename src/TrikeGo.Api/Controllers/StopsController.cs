using Microsoft.AspNetCore.Mvc;
using TrikeGo.Application.Stops;
using TrikeGo.Domain;

namespace TrikeGo.Api.Controllers;

[ApiController]
[Route("api/stops")]
public sealed class StopsController(GetStops getStops) : ControllerBase
{
    [HttpGet]
    public IReadOnlyList<Stop> Get() => getStops.Handle();
}

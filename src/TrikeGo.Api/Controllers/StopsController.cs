using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrikeGo.Application.Stops;
using TrikeGo.Domain;

namespace TrikeGo.Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/stops")]
public sealed class StopsController(GetStops getStops) : ControllerBase
{
    [HttpGet]
    public IReadOnlyList<Stop> Get() => getStops.Handle();
}

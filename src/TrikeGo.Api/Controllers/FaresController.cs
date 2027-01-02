using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrikeGo.Application.Fares;
using TrikeGo.Infrastructure.Accounts;

namespace TrikeGo.Api.Controllers;

[ApiController]
[Authorize(Roles = nameof(Role.Passenger))]
[Route("api/fares")]
public sealed class FaresController(GetEstimate getEstimate) : ControllerBase
{
    [HttpGet("estimate")]
    public ActionResult<EstimateResponse> GetEstimate(string pickup, string dropOff, int people) =>
        getEstimate.TryHandle(pickup, dropOff, people, out var estimate, out var refusal)
            ? estimate
            : this.Refusal(StatusCodes.Status400BadRequest, refusal);
}

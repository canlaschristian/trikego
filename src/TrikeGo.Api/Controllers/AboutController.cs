using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrikeGo.Application.About;

namespace TrikeGo.Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/about")]
public sealed class AboutController(GetAbout getAbout) : ControllerBase
{
    [HttpGet]
    public AboutResponse Get() => getAbout.Handle();
}

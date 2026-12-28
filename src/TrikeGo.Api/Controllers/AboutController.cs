using Microsoft.AspNetCore.Mvc;
using TrikeGo.Application.About;

namespace TrikeGo.Api.Controllers;

[ApiController]
[Route("api/about")]
public sealed class AboutController(GetAbout getAbout) : ControllerBase
{
    [HttpGet]
    public AboutResponse Get() => getAbout.Handle();
}

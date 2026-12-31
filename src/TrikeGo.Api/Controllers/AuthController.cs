using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using TrikeGo.Infrastructure.Accounts;

namespace TrikeGo.Api.Controllers;

public sealed record LoginRequest(string UserName, string Password);

/// <summary>Who is signed in, as pages show them.</summary>
public sealed record PersonResponse(Guid Id, string Name, Role Role);

[ApiController]
[Route("api/auth")]
public sealed class AuthController(SignInManager<Account> signIn) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<PersonResponse>> Login(LoginRequest request)
    {
        var account = await signIn.UserManager.FindByNameAsync(request.UserName);
        // Without a lock-out: the passwords are public, so anybody could lock out everybody else.
        if (account is null
            || !(await signIn.PasswordSignInAsync(account, request.Password, isPersistent: false, lockoutOnFailure: false)).Succeeded)
        {
            return this.Refusal(StatusCodes.Status401Unauthorized, "wrong-name-or-password");
        }

        return AsPerson(account);
    }

    /// <summary>204 when nobody is signed in.</summary>
    [HttpGet("me")]
    [AllowAnonymous]
    public async Task<ActionResult<PersonResponse>> GetMe() =>
        await signIn.UserManager.GetUserAsync(User) is { } account ? AsPerson(account) : NoContent();

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }

    private static PersonResponse AsPerson(Account account) => new(account.Id, account.DisplayName, account.Role);
}

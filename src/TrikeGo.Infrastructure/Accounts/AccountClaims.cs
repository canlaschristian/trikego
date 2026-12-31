using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace TrikeGo.Infrastructure.Accounts;

/// <summary>Writes the role of an account into its cookie, so that a route can ask for it.</summary>
public sealed class AccountClaims(UserManager<Account> accounts, IOptions<IdentityOptions> options)
    : UserClaimsPrincipalFactory<Account>(accounts, options)
{
    protected override async Task<ClaimsIdentity> GenerateClaimsAsync(Account account)
    {
        var claims = await base.GenerateClaimsAsync(account);
        claims.AddClaim(new Claim(claims.RoleClaimType, account.Role.ToString()));
        return claims;
    }
}

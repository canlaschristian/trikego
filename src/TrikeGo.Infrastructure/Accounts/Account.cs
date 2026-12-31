using Microsoft.AspNetCore.Identity;

namespace TrikeGo.Infrastructure.Accounts;

/// <summary>Somebody who can sign in. Simulated drivers have no account.</summary>
public sealed class Account : IdentityUser<Guid>
{
    /// <summary>The name that pages show. The one to sign in with is UserName.</summary>
    public required string DisplayName { get; init; }

    public required Role Role { get; init; }
}

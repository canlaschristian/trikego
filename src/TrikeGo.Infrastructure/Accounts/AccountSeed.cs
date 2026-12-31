using Microsoft.AspNetCore.Identity;

namespace TrikeGo.Infrastructure.Accounts;

/// <summary>Creates the accounts for people (docs/spec.md, section 8). Runs at every start and only adds what is missing.</summary>
public sealed class AccountSeed(UserManager<Account> accounts)
{
    // The README publishes it. It protects nothing but invented data.
    private const string Password = "Trike-demo-1";

    private static readonly (string Id, string UserName, string DisplayName, Role Role)[] People =
    [
        ("00000000-0000-0000-0000-000000000001", "passenger1", "Ana S.", Role.Passenger),
        ("00000000-0000-0000-0000-000000000002", "passenger2", "Ben T.", Role.Passenger),
        ("00000000-0000-0000-0000-000000000003", "passenger3", "Lea V.", Role.Passenger),
        ("00000000-0000-0000-0000-000000000004", "driver1", "Edgar P.", Role.Driver),
        ("00000000-0000-0000-0000-000000000005", "driver2", "Tess R.", Role.Driver),
    ];

    public async Task RunAsync()
    {
        foreach (var (id, userName, displayName, role) in People)
        {
            if (await accounts.FindByNameAsync(userName) is not null)
            {
                continue;
            }

            var account = new Account { Id = Guid.Parse(id), UserName = userName, DisplayName = displayName, Role = role };
            var result = await accounts.CreateAsync(account, Password);
            if (!result.Succeeded)
            {
                throw new InvalidOperationException($"The account {userName} was not created. {result}");
            }
        }
    }
}

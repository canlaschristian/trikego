using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace TrikeGo.Integration.Tests;

/// <summary>
/// The whole app, answering over HTTP, on a database of its own and on the small city in TestData,
/// which has no trikes. A test creates the trikes it needs.
/// </summary>
public sealed class TrikeGoServer(string connectionString) : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder) => builder
        .UseEnvironment("Production")
        .UseSetting("ConnectionStrings:Database", connectionString)
        .UseSetting("DataFolder", Path.Combine(AppContext.BaseDirectory, "TestData"));
}

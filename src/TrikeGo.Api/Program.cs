using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Serilog;
using TrikeGo.Api;
using TrikeGo.Api.Health;
using TrikeGo.Application.About;
using TrikeGo.Application.Fares;
using TrikeGo.Application.Fleet;
using TrikeGo.Application.Map;
using TrikeGo.Application.Stops;
using TrikeGo.Domain;
using TrikeGo.Infrastructure;
using TrikeGo.Infrastructure.Accounts;
using TrikeGo.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("Database")
    ?? throw new InvalidOperationException("The setting ConnectionStrings:Database is missing.");
var dataFolder = builder.Configuration["DataFolder"] ?? Path.Combine(AppContext.BaseDirectory, "data");

builder.Services.AddSerilog(logger => logger.ReadFrom.Configuration(builder.Configuration));
// Fixed words travel as in the spec, for example "e-trike".
builder.Services.AddControllers().AddJsonOptions(options =>
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower)));
builder.Services.AddOpenApi();
builder.Services.AddErrorAnswers();
builder.Services.AddInfrastructure(connectionString);
builder.Services.AddCityData(dataFolder);
builder.Services.AddSignIn();
builder.Services.AddScoped<GetAbout>();
builder.Services.AddScoped<GetEstimate>();
builder.Services.AddScoped<GetStops>();
builder.Services.AddScoped<GetTrikes>();
builder.Services.AddScoped<MoveTrikes>();
builder.Services.AddSingleton(TimeProvider.System);
// Registered twice, so that a test can ask for the loop and call its step.
builder.Services.AddSingleton<BackgroundLoop>();
builder.Services.AddHostedService(provider => provider.GetRequiredService<BackgroundLoop>());
// The answer must be there after 5 seconds; one of them is for everything around the check.
builder.Services.AddHealthChecks()
    .AddCheck("database", new DatabaseHealthCheck(connectionString), timeout: TimeSpan.FromSeconds(4));

var app = builder.Build();

// Read now, so that a fault in the tariff or missing time zone data shows at the start and not with the first price.
app.Services.GetRequiredService<Tariff>();

// The database is brought up to date and has its trikes before the loop starts and the first request is answered.
await using (var scope = app.Services.CreateAsyncScope())
{
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<FleetSeed>().RunAsync();
    if (app.Configuration.GetValue<bool>("Demo:SeedAccounts"))
    {
        await scope.ServiceProvider.GetRequiredService<AccountSeed>().RunAsync();
    }
}

// The order matters: page files come before the routes (docs/implementation-plan.md, section 7).
app.UseErrorAnswers();
app.UseStaticFiles();
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

app.MapHealthChecks("/health").AllowAnonymous();
app.MapControllers();

// What no route above has answered: 404 for data and files, the page for every other address.
app.MapFallback("/api/{**path}", () => Results.NotFound()).AllowAnonymous();
app.MapFallback("/hubs/{**path}", () => Results.NotFound()).AllowAnonymous();
app.MapFallback("{**path:file}", () => Results.NotFound()).AllowAnonymous();
app.MapFallbackToFile("index.html").AllowAnonymous();

app.Run();

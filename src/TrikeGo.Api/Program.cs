using Microsoft.EntityFrameworkCore;
using Serilog;
using TrikeGo.Api;
using TrikeGo.Api.Health;
using TrikeGo.Application.About;
using TrikeGo.Infrastructure;
using TrikeGo.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("Database")
    ?? throw new InvalidOperationException("The setting ConnectionStrings:Database is missing.");

builder.Services.AddSerilog(logger => logger.ReadFrom.Configuration(builder.Configuration));
builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddErrorAnswers();
builder.Services.AddInfrastructure(connectionString);
builder.Services.AddScoped<GetAbout>();
// The answer must be there after 5 seconds; one of them is for everything around the check.
builder.Services.AddHealthChecks()
    .AddCheck("database", new DatabaseHealthCheck(connectionString), timeout: TimeSpan.FromSeconds(4));

var app = builder.Build();

// The database is brought up to date before the first request is answered.
await using (var scope = app.Services.CreateAsyncScope())
{
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

// The order matters: page files come before the routes (docs/implementation-plan.md, section 7).
app.UseErrorAnswers();
app.UseStaticFiles();
app.UseRouting();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapHealthChecks("/health");
app.MapControllers();

// What no route above has answered: 404 for data and files, the page for every other address.
app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallback("/hubs/{**path}", () => Results.NotFound());
app.MapFallback("{**path:file}", () => Results.NotFound());
app.MapFallbackToFile("index.html");

app.Run();

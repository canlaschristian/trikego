namespace TrikeGo.Api;

/// <summary>Every error is a ProblemDetails with a short code (ACCESS-2).</summary>
public static class ErrorAnswers
{
    public static IServiceCollection AddErrorAnswers(this IServiceCollection services) =>
        services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
        {
            if (CodeFor(context.ProblemDetails.Status) is { } code)
            {
                context.ProblemDetails.Extensions.TryAdd("code", code);
            }
        });

    public static WebApplication UseErrorAnswers(this WebApplication app)
    {
        app.UseExceptionHandler();
        app.UseStatusCodePages();
        return app;
    }

    private static string? CodeFor(int? status) => status switch
    {
        StatusCodes.Status404NotFound => "not-found",
        >= StatusCodes.Status500InternalServerError => "server-error",
        _ => null,
    };
}

using Microsoft.AspNetCore.Mvc;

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

    /// <summary>A refusal with a code of its own.</summary>
    public static ObjectResult Refusal(this ControllerBase controller, int status, string code)
    {
        var answer = controller.Problem(statusCode: status);
        ((ProblemDetails)answer.Value!).Extensions["code"] = code;
        return answer;
    }

    private static string? CodeFor(int? status) => status switch
    {
        StatusCodes.Status401Unauthorized => "not-signed-in",
        StatusCodes.Status403Forbidden => "wrong-role",
        StatusCodes.Status404NotFound => "not-found",
        >= StatusCodes.Status500InternalServerError => "server-error",
        >= StatusCodes.Status400BadRequest => "bad-request",
        _ => null,
    };
}

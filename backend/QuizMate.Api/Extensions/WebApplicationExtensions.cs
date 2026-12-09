using Hangfire;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using QuizMate.Api.Hubs;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Api.Extensions;

internal static class WebApplicationExtensions
{
    private const string RevisionConfigurationKey = "QUIZMATE_REVISION";
    internal const string QuizSessionHubPath = "/hubs/quiz-session";

    public static void UseQuizMateApi(this WebApplication app)
    {
        app.UseExceptionHandler();
        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }
        else
        {
            app.UseHsts(); // Enable HTTP Strict Transport Security
        }

        app.Use(async (context, next) =>
        {
            context.Response.Headers.Append("X-Content-Type-Options", "nosniff");
            context.Response.Headers.Append("X-Frame-Options", "DENY");
            context.Response.Headers.Append("X-XSS-Protection", "1; mode=block");
            await next();
        });

        app.UseHttpsRedirection();

        app.UseCors(DependencyInjection.FrontendCorsPolicy);

        app.UseRouting();

        app.MapHub<QuizSessionHub>(QuizSessionHubPath);

        app.UseAuthentication();
        app.UseAuthorization();

        var backgroundJobs = app.Services.GetRequiredService<IOptions<BackgroundJobSettings>>().Value;
        if (app.Environment.IsDevelopment() && backgroundJobs.Enabled && backgroundJobs.DashboardEnabled)
        {
            app.MapHangfireDashboard();
        }

        app.MapReadiness();
        app.MapControllers();
    }

    private static void MapReadiness(this WebApplication app)
    {
        var revision = app.Configuration[RevisionConfigurationKey] ?? "local";
        app.MapGet("/health/ready", async Task<IResult> (HttpContext context, ApplicationDbContext dbContext, CancellationToken cancellationToken) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!await dbContext.Database.CanConnectAsync(cancellationToken))
            {
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            }

            return Results.Ok(new { revision });
        }).AllowAnonymous();
    }
}

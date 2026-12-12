using System.Data.Common;
using System.Net.Sockets;
using Hangfire;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using QuizMate.Api.Hubs;
using QuizMate.Infrastructure.Data;
using QuizMate.Infrastructure.Settings;
using StackExchange.Redis;

namespace QuizMate.Api.Extensions;

internal static class WebApplicationExtensions
{
    private const string RevisionConfigurationKey = "QUIZMATE_REVISION";
    internal const string WebSocketHubPath = "/hubs/websocket";

    public static void UseQuizMateApi(this WebApplication app)
    {
        // Apply the forwarded address and scheme before middleware reads them.
        app.UseForwardedHeaders();
        app.UseExceptionHandler();
        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }
        else
        {
            app.UseHsts();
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

        app.MapHub<WebSocketHub>(WebSocketHubPath);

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
        app.MapGet("/health/ready", async Task<IResult> (HttpContext context, ApplicationDbContext dbContext, IConnectionMultiplexer redis, CancellationToken cancellationToken) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!redis.IsConnected)
            {
                app.Logger.LogWarning("Readiness failed: Redis is disconnected");
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            }

            // CanConnectAsync hides the cause. Probe once within Render's five-second deadline.
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(TimeSpan.FromSeconds(4));
            try
            {
                var connection = dbContext.Database.GetDbConnection();
                await connection.OpenAsync(timeout.Token);
                await connection.CloseAsync();
            }
            catch (Exception error) when (!cancellationToken.IsCancellationRequested)
            {
                // Exception messages may contain connection details.
                var cause = error.GetBaseException();
                app.Logger.LogWarning(
                    "Readiness failed: PostgreSQL {Cause}, SQLSTATE {SqlState}, socket {SocketError}, timeout {TimedOut}"
                    , cause.GetType().Name
                    , (error as DbException)?.SqlState
                    , (cause as SocketException)?.SocketErrorCode
                    , timeout.IsCancellationRequested);
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            }

            return Results.Ok(new { revision });
        }).AllowAnonymous();
    }
}

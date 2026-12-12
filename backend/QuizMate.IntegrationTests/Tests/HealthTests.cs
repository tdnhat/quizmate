using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using QuizMate.Infrastructure.Settings;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

[Collection(ApiCollection.Name)]
public sealed class HealthTests(QuizMateApiFactory api)
{
    [Fact]
    public async Task Startup_Production_SkipsMigrationsEvenWhenEnabled()
    {
        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment(Environments.Production);
            builder.UseSetting("Database:MigrateOnStartup", "true");
            builder.UseSetting("ConnectionStrings:DefaultConnection", "Host=127.0.0.1;Port=1;Database=quizmate;Username=postgres;Timeout=1");
            builder.UseSetting("BackgroundJobs:Enabled", "false");
        });

        Assert.True(host.Services.GetRequiredService<IHostEnvironment>().IsProduction());
        Assert.True(host.Services.GetRequiredService<IOptions<DatabaseSettings>>().Value.MigrateOnStartup);
    }

    [Fact]
    public async Task Readiness_UnreachablePostgres_ReturnsEmptyServiceUnavailable()
    {
        await using var host = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Database:MigrateOnStartup", "false");
            builder.UseSetting("BackgroundJobs:Enabled", "false");
            builder.UseSetting("ConnectionStrings:DefaultConnection", "Host=127.0.0.1;Port=1;Database=quizmate;Username=postgres;Timeout=1");
        });
        using var client = host.CreateClient();
        using var response = await client.GetAsync("/health/ready");

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore == true);
        Assert.Empty(await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Readiness_Anonymous_ReturnsConfiguredRevisionWithoutCaching()
    {
        var response = await api.Client().GetAsync("/health/ready");
        var body = await response.ShouldHaveStatus(HttpStatusCode.OK);

        Assert.Equal("integration-test", body.Str("revision"));
        Assert.True(response.Headers.CacheControl?.NoStore == true);
    }
}

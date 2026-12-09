using Hangfire;
using Hangfire.PostgreSql;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.BackgroundJobs;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.BackgroundJobs;

internal static class BackgroundJobServiceCollectionExtensions
{
    public static void AddBackgroundJobs(this IServiceCollection services, IConfiguration configuration)
    {
        var settings = configuration.GetSection(BackgroundJobSettings.SectionName).Get<BackgroundJobSettings>()
            ?? new BackgroundJobSettings();
        services.AddSingleton(Options.Create(settings));

        if (!settings.Enabled)
        {
            return;
        }

        var connectionString = configuration.GetConnectionString(BackgroundJobSettings.SectionName);
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            connectionString = configuration.GetConnectionString("DefaultConnection");
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException("Background jobs require a PostgreSQL connection string.");
        }

        services.AddHangfire(config => config
            .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
            .UseSimpleAssemblyNameTypeSerializer()
            .UseRecommendedSerializerSettings()
            .UsePostgreSqlStorage(
                options => options.UseNpgsqlConnection(connectionString),
                new PostgreSqlStorageOptions
                {
                    PrepareSchemaIfNecessary = settings.PrepareSchema,
                    AllowDegradedModeWithoutStorage = false,
                    UseSlidingInvisibilityTimeout = true
                }));
        services.AddScoped<IBackgroundJobScheduler, HangfireBackgroundJobScheduler>();

        if (settings.WorkerEnabled)
        {
            ArgumentOutOfRangeException.ThrowIfNegativeOrZero(settings.WorkerCount, "BackgroundJobs:WorkerCount");
            services.AddHangfireServer(options => options.WorkerCount = settings.WorkerCount);
        }
    }
}

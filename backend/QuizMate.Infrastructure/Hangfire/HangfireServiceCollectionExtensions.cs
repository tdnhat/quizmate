using Hangfire;
using QuizMate.Application.Account.Jobs;
using Hangfire.PostgreSql;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Hangfire;

internal static class HangfireServiceCollectionExtensions
{
    public static IServiceCollection AddBackgroundJobs(this IServiceCollection services, IConfiguration configuration)
    {
        var settings = configuration.GetSection(BackgroundJobSettings.SectionName).Get<BackgroundJobSettings>()
            ?? new BackgroundJobSettings();
        services.AddSingleton(Options.Create(settings));

        if (!settings.Enabled)
        {
            services.AddSingleton<LocalAvatarCleanupQueue>();
            services.AddSingleton<IAvatarCleanupQueue>(provider => provider.GetRequiredService<LocalAvatarCleanupQueue>());
            services.AddHostedService(provider => provider.GetRequiredService<LocalAvatarCleanupQueue>());
            return services;
        }

        services.AddScoped<IAvatarCleanupQueue, AvatarCleanupQueue>();
        services.AddHangfireClient(configuration, settings)
            .AddBackgroundJobManager()
            .AddHostedService<Bootstrapper>();

        if (settings.WorkerEnabled)
        {
            services.AddHangfireServer(settings);
        }

        return services;
    }

    public static IServiceCollection AddHangfireClient(this IServiceCollection services
        , IConfiguration configuration
        , BackgroundJobSettings settings)
    {
        var connectionString = configuration.GetConnectionString(BackgroundJobSettings.SectionName);
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            connectionString = configuration.GetConnectionString("DefaultConnection");
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException("Background jobs require a PostgreSQL connection string.");
        }

        return services.AddHangfire(config => config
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
    }

    public static IServiceCollection AddHangfireServer(this IServiceCollection services, BackgroundJobSettings settings)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(settings.WorkerCount, "BackgroundJobs:WorkerCount");
        return services.AddHangfireServer(options =>
        {
            options.WorkerCount = settings.WorkerCount;
            // Release delayed jobs every second so jobs scheduled a second apart (weekly digests) stay spaced out.
            options.SchedulePollingInterval = TimeSpan.FromSeconds(1);
        });
    }

    public static IServiceCollection AddBackgroundJobManager(this IServiceCollection services)
    {
        services.AddScoped<BackgroundJobManager>();
        services.AddScoped<IBackgroundJobManager>(sp => sp.GetRequiredService<BackgroundJobManager>());
        services.AddScoped<TransactionalJobFlushInterceptor>();

        return services;
    }
}

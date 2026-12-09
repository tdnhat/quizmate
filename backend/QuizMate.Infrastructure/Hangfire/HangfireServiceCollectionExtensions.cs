using Hangfire;
using Hangfire.PostgreSql;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Hangfire;

internal static class HangfireServiceCollectionExtensions
{
    /// <summary>
    /// Registers Hangfire when <c>BackgroundJobs:Enabled</c> is set: the client and its PostgreSQL storage,
    /// the <see cref="IBackgroundJobManager"/>, the recurring jobs in <see cref="Bootstrapper"/>, and the worker server
    /// unless <c>BackgroundJobs:WorkerEnabled</c> is false.
    /// </summary>
    public static IServiceCollection AddBackgroundJobs(this IServiceCollection services, IConfiguration configuration)
    {
        var settings = configuration.GetSection(BackgroundJobSettings.SectionName).Get<BackgroundJobSettings>()
            ?? new BackgroundJobSettings();
        services.AddSingleton(Options.Create(settings));

        if (!settings.Enabled)
        {
            return services;
        }

        services.AddHangfireClient(configuration, settings)
            .AddBackgroundJobManager()
            .AddHostedService<Bootstrapper>();

        if (settings.WorkerEnabled)
        {
            services.AddHangfireServer(settings);
        }

        return services;
    }

    /// <summary>Adds the Hangfire client with PostgreSQL job storage.</summary>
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

    /// <summary>Adds the Hangfire worker server that executes jobs inside this host.</summary>
    public static IServiceCollection AddHangfireServer(this IServiceCollection services, BackgroundJobSettings settings)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(settings.WorkerCount, "BackgroundJobs:WorkerCount");
        return services.AddHangfireServer(options => options.WorkerCount = settings.WorkerCount);
    }

    /// <summary>
    /// Adds the scoped <see cref="IBackgroundJobManager"/> and the interceptor that flushes it when
    /// a transaction of <see cref="Data.ApplicationDbContext"/> commits.
    /// </summary>
    public static IServiceCollection AddBackgroundJobManager(this IServiceCollection services)
    {
        services.AddScoped<BackgroundJobManager>();
        services.AddScoped<IBackgroundJobManager>(sp => sp.GetRequiredService<BackgroundJobManager>());
        services.AddScoped<TransactionalJobFlushInterceptor>();

        return services;
    }
}

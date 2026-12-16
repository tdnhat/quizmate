using Microsoft.AspNetCore.SignalR;
using QuizMate.Application.Abstractions.Caching;
using StackExchange.Redis;

namespace QuizMate.Infrastructure.Caching;

public static class DistributedCacheServiceCollectionExtensions
{
    public static IServiceCollection AddDistributedCache(this IServiceCollection services, IConfiguration config)
    {
        config.GetSection(RedisSettings.SectionName).Get<RedisSettings>(options => options.BindNonPublicProperties = true);

        services.AddSingleton<IConnectionMultiplexer>(_ => ConnectionMultiplexer.Connect(GetConfigurationOptions()));

        // The cache and SignalR each dispose their multiplexer. Neither can borrow the application singleton.
        services.AddStackExchangeRedisCache(options =>
        {
            options.InstanceName = RedisSettings.InstanceName;
            options.ConfigurationOptions = GetConfigurationOptions();
        });

        services.AddScoped<IDistributedCacheRepository, DistributedCacheRepository>();

        return services;
    }

    public static ISignalRServerBuilder AddRedisBackplane(this ISignalRServerBuilder builder)
    {
        builder.AddStackExchangeRedis(options =>
        {
            options.Configuration = GetConfigurationOptions();
            options.Configuration.ChannelPrefix = RedisChannel.Literal($"{RedisSettings.InstanceName}signalr");
        });

        return builder;
    }

    private static ConfigurationOptions GetConfigurationOptions()
    {
        if (string.IsNullOrWhiteSpace(RedisSettings.ConnectionString))
        {
            throw new InvalidOperationException($"Missing required configuration: {RedisSettings.SectionName}:{nameof(RedisSettings.ConnectionString)}.");
        }

        var options = ConfigurationOptions.Parse(RedisSettings.ConnectionString);
        // Allow each connection to recover if Redis is unavailable on first use.
        options.AbortOnConnectFail = false;
        options.ConnectTimeout = 15000;
        options.SyncTimeout = 10000;
        options.AsyncTimeout = 10000;
        options.ConnectRetry = 3;
        options.ReconnectRetryPolicy = new ExponentialRetry(1000);
        return options;
    }
}

using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.SignalR.StackExchangeRedis;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using QuizMate.Application.Abstractions.Caching;
using StackExchange.Redis;

namespace QuizMate.Infrastructure.Caching;

public static class DistributedCacheServiceCollectionExtensions
{
    /// <summary>Creates the shared Redis connection on first use.</summary>
    public static IServiceCollection AddDistributedCache(this IServiceCollection services, IConfiguration config)
    {
        config.GetSection(RedisSettings.SectionName).Get<RedisSettings>(options => options.BindNonPublicProperties = true);

        services.AddSingleton<IConnectionMultiplexer>(_ => ConnectionMultiplexer.Connect(GetConfigurationOptions()));

        services.AddStackExchangeRedisCache(_ => { });
        services.AddOptions<RedisCacheOptions>()
            .Configure<IConnectionMultiplexer>((options, connection) =>
            {
                options.InstanceName = RedisSettings.InstanceName;
                options.ConnectionMultiplexerFactory = () => Task.FromResult(connection);
            });

        services.AddScoped<IDistributedCacheRepository, DistributedCacheRepository>();

        return services;
    }

    /// <summary>Reuses the cache multiplexer to deliver SignalR events across API instances.</summary>
    public static ISignalRServerBuilder AddRedisBackplane(this ISignalRServerBuilder builder)
    {
        builder.AddStackExchangeRedis();
        builder.Services.AddOptions<RedisOptions>()
            .Configure<IConnectionMultiplexer>((options, connection) =>
            {
                options.Configuration.ChannelPrefix = RedisChannel.Literal($"{RedisSettings.InstanceName}signalr");
                options.ConnectionFactory = _ => Task.FromResult(connection);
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
        // Allow the shared connection to recover if Redis is unavailable on first use.
        options.AbortOnConnectFail = false;
        options.ConnectTimeout = 15000;
        options.SyncTimeout = 10000;
        options.AsyncTimeout = 10000;
        options.ConnectRetry = 3;
        options.ReconnectRetryPolicy = new ExponentialRetry(1000);
        return options;
    }
}

using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.SignalR.StackExchangeRedis;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using QuizMate.Application.Abstractions.Caching;
using StackExchange.Redis;

namespace QuizMate.Infrastructure.Caching;

public static class DistributedCacheServiceCollectionExtensions
{
    /// <summary>
    /// Binds <see cref="RedisSettings"/> and registers one shared <see cref="IConnectionMultiplexer"/>, the Redis
    /// <c>IDistributedCache</c> on top of it and <see cref="IDistributedCacheRepository"/>. The multiplexer connects
    /// on first use and reconnects by itself, so Redis being down at startup does not stop the API.
    /// </summary>
    public static IServiceCollection AddDistributedCache(this IServiceCollection services, IConfiguration config)
    {
        config.GetSection(RedisSettings.SectionName).Get<RedisSettings>(options => options.BindNonPublicProperties = true);

        // Add Multiplexer
        services.AddSingleton<IConnectionMultiplexer>(_ => ConnectionMultiplexer.Connect(GetConfigurationOptions()));

        // Add redis caching settings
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

    /// <summary>
    /// Sends SignalR messages through Redis pub/sub on the shared <see cref="IConnectionMultiplexer"/>, so a
    /// message for a connection reaches the API instance that holds it.
    /// </summary>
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
        options.AbortOnConnectFail = false; // This option support to reconnect automatically if app can't connect to redis server. In particular case, it's network error.
        options.ConnectTimeout = 15000; // 15s for initial connection
        options.SyncTimeout = 10000; // 10s for sync operations
        options.AsyncTimeout = 10000; // 10s for async operations
        options.ConnectRetry = 3;
        options.ReconnectRetryPolicy = new ExponentialRetry(1000); // 1s, 2s, 4s, 8s...
        return options;
    }
}

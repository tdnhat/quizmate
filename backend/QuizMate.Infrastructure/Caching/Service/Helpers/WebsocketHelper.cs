using QuizMate.Domain.Realtime.WebSockets;
using StackExchange.Redis;

namespace QuizMate.Infrastructure.Caching.Service.Helpers;

public static class WebsocketHelper
{
    /// <summary>The key of a hub subscription, for example QuizSession-42.</summary>
    public static string GetHubKey(WebSocketEnum.ActionType hubType, string? subscriptionData)
    {
        return $"{hubType}-{subscriptionData ?? "null"}";
    }

    public static RedisValue[] ToRedisValues(this IEnumerable<string> values)
    {
        return values.Select(_ => new RedisValue(_)).ToArray();
    }
}

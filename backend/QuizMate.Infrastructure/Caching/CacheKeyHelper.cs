namespace QuizMate.Infrastructure.Caching
{
    public static class CacheKeyHelper
    {
        #region Websocket Client Store

        public static string GetUser(string connectionId)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_CONNECTION_USER, RedisSettings.InstanceName,
                connectionId);
        }

        public static string GetHubs(string connectionId)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_CONNECTION_HUBS, RedisSettings.InstanceName,
                connectionId);
        }

        public static string GetConnections(int userId)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_USER_CONNECTION_IDS, RedisSettings.InstanceName, userId);
        }

        public static string GetConnections(int userId, string hubKey)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_USER_HUB_CONNECTION_IDS, RedisSettings.InstanceName,
                userId, hubKey);
        }

        #endregion

        #region Rate limit

        public static string RateLimitKey(string policy, string partition)
        {
            return string.Format(CacheConst.RedisCacheKeys.RATE_LIMIT_KEY, RedisSettings.InstanceName, policy, partition);
        }

        #endregion
    }
}

namespace QuizMate.Infrastructure.Caching
{
    public static class CacheKeyHelper
    {
        #region Websocket Client Store

        /// <summary>
        /// Store user of connection
        /// </summary>
        public static string GetUser(string connectionId)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_CONNECTION_USER, RedisSettings.InstanceName,
                connectionId);
        }

        /// <summary>
        /// Store hubs that connection is subscribing
        /// </summary>
        public static string GetHubs(string connectionId)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_CONNECTION_HUBS, RedisSettings.InstanceName,
                connectionId);
        }

        /// <summary>
        /// Store subscribing connections by user
        /// </summary>
        public static string GetConnections(int userId)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_USER_CONNECTION_IDS, RedisSettings.InstanceName, userId);
        }

        /// <summary>
        /// Store subscribing connections by user-hubKey (hub-key = hubType + hubSubscriptionData)
        /// </summary>
        public static string GetConnections(int userId, string hubKey)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_USER_HUB_CONNECTION_IDS, RedisSettings.InstanceName,
                userId, hubKey);
        }

        #endregion

        #region Rate limit

        /// <summary>
        /// Store hits of a rate limit partition in the current window (policy = kebab-case policy name)
        /// </summary>
        public static string RateLimitKey(string policy, string partition)
        {
            return string.Format(CacheConst.RedisCacheKeys.RATE_LIMIT_KEY, RedisSettings.InstanceName, policy, partition);
        }

        #endregion
    }
}

namespace QuizMate.Infrastructure.Caching;

public static class CacheConst
{
    /// <summary>
    /// Key templates. Build keys with <see cref="CacheKeyHelper"/>, never with these directly. A template starting
    /// with <c>{0}</c> takes <see cref="RedisSettings.InstanceName"/> and is used with <c>IDatabase</c>; keys for
    /// <c>IDistributedCacheRepository</c> leave it out, because the distributed cache adds the instance name itself.
    /// </summary>
    public static class RedisCacheKeys
    {
        #region Websocket Client Store

        public const string WS_CONNECTION_USER = "{0}ws:connection:{1}:user";
        public const string WS_CONNECTION_HUBS = "{0}ws:connection:{1}:hubs";
        public const string WS_USER_CONNECTION_IDS = "{0}ws:user:{1}:connections";
        public const string WS_USER_HUB_CONNECTION_IDS = "{0}ws:user:{1}:hub-key:{2}:connections";

        #endregion

        #region Rate limit

        public const string RATE_LIMIT_KEY = "{0}rate-limit:{1}:{2}";

        #endregion
    }

    public static class WSCachingSettings
    {
        public const int ABSOLUTE_EXPIRATION_HOURS = 8;
        public const int SLIDING_EXPIRATION_HOURS = 4;
    }
}

namespace QuizMate.Infrastructure.Caching;

public static class CacheConst
{
    /// <summary>Build direct Redis keys through <see cref="CacheKeyHelper"/>. The distributed cache adds its own prefix.</summary>
    public static class RedisCacheKeys
    {
        #region Websocket Client Store

        public const string WS_CONNECTION_USER = "{0}ws:connection:{1}:user";
        public const string WS_CONNECTION_HUBS = "{0}ws:connection:{1}:hubs";
        public const string WS_USER_CONNECTION_IDS = "{0}ws:user:{1}:connections";
        public const string WS_USER_HUB_CONNECTION_IDS = "{0}ws:user:{1}:hub-key:{2}:connections";
        public const string WS_HUB_CONNECTION_IDS = "{0}ws:hub-key:{1}:connections";

        #endregion

        #region Leaderboard

        public const string QUIZ_LEADERBOARD = "{0}leaderboard:{1}";
        public const string QUIZ_LEADERBOARD_TEMP = "{0}leaderboard:{1}:tmp:{2}";
        public const string QUIZ_LEADERBOARD_REBUILD_LOCK = "{0}leaderboard:{1}:rebuild-lock";

        #endregion

        #region Rate limit

        public const string RATE_LIMIT_KEY = "{0}rate-limit:{1}:{2}";
        public const string USER_SECURITY_STAMP = "{0}auth:security-stamp:{1}";

        #endregion
    }

    public static class WSCachingSettings
    {
        public const int ABSOLUTE_EXPIRATION_HOURS = 8;
        public const int SLIDING_EXPIRATION_HOURS = 4;
    }
}

using System.Globalization;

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
            return GetConnections(userId.ToString(CultureInfo.InvariantCulture));
        }

        public static string GetConnections(string ownerKey)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_USER_CONNECTION_IDS, RedisSettings.InstanceName, ownerKey);
        }

        public static string GetConnections(int userId, string hubKey)
        {
            return GetConnections(userId.ToString(CultureInfo.InvariantCulture), hubKey);
        }

        public static string GetConnections(string ownerKey, string hubKey)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_USER_HUB_CONNECTION_IDS, RedisSettings.InstanceName,
                ownerKey, hubKey);
        }

        public static string GetHubConnections(string hubKey)
        {
            return string.Format(CacheConst.RedisCacheKeys.WS_HUB_CONNECTION_IDS, RedisSettings.InstanceName,
                hubKey);
        }

        #endregion

        #region Leaderboard

        public static string QuizLeaderboard(int quizId)
        {
            return string.Format(CacheConst.RedisCacheKeys.QUIZ_LEADERBOARD, RedisSettings.InstanceName, quizId);
        }

        public static string QuizLeaderboardTemp(int quizId, string token)
        {
            return string.Format(CacheConst.RedisCacheKeys.QUIZ_LEADERBOARD_TEMP, RedisSettings.InstanceName,
                quizId, token);
        }

        public static string QuizLeaderboardRebuildLock(int quizId)
        {
            return string.Format(CacheConst.RedisCacheKeys.QUIZ_LEADERBOARD_REBUILD_LOCK, RedisSettings.InstanceName,
                quizId);
        }

        #endregion

        #region Rate limit

        public static string RateLimitKey(string policy, string partition)
        {
            return string.Format(CacheConst.RedisCacheKeys.RATE_LIMIT_KEY, RedisSettings.InstanceName, policy, partition);
        }

        #endregion

        #region Auth

        public static string UserSecurityStamp(int userId)
        {
            return string.Format(CacheConst.RedisCacheKeys.USER_SECURITY_STAMP, RedisSettings.InstanceName, userId);
        }

        #endregion
    }
}

namespace QuizMate.Infrastructure.Caching
{
    /// <summary>Bound once to share the Redis prefix with key builders.</summary>
    public class RedisSettings
    {
        public const string SectionName = "RedisSettings";

        /// <summary>Prefix of every key and channel of this application, for example <c>quizmate:</c>.</summary>
        public static string InstanceName { get; private set; } = string.Empty;

        /// <summary>A StackExchange.Redis configuration string, for example <c>localhost:6379</c>.</summary>
        public static string? ConnectionString { get; private set; }
    }
}

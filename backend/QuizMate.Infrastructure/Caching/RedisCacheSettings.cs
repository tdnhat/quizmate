namespace QuizMate.Infrastructure.Caching
{
    public class RedisSettings
    {
        public const string SectionName = "RedisSettings";

        public static string InstanceName { get; private set; } = string.Empty;

        public static string? ConnectionString { get; private set; }
    }
}

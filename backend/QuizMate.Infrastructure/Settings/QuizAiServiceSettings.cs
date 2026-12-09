namespace QuizMate.Infrastructure.Settings
{
    public class QuizAiServiceSettings
    {
        public const string SectionName = "QuizAiService";

        public string BaseUrl { get; set; } = "http://localhost:8000";
        public int TimeoutSeconds { get; set; } = 30;

        /// <summary>Sent as X-Api-Key; with <see cref="SecretKey"/> it turns on request signing.</summary>
        public string? ApiKey { get; set; }

        /// <summary>The shared HMAC secret. Never sent; set it as a secret environment variable.</summary>
        public string? SecretKey { get; set; }
    }
}

namespace QuizMate.Infrastructure.Settings
{
    public class QuizAiServiceSettings
    {
        public const string SectionName = "QuizAiService";

        public string BaseUrl { get; set; } = "http://localhost:8000";
        public int TimeoutSeconds { get; set; } = 30;

        /// <summary>AI calls one API instance may have in flight; later callers wait up to <see cref="TimeoutSeconds"/>.</summary>
        public int MaxConcurrentRequests { get; set; } = 4;

        public string? ApiKey { get; set; }

        public string? SecretKey { get; set; }
    }
}

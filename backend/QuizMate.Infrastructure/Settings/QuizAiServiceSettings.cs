namespace QuizMate.Infrastructure.Settings
{
    public class QuizAiServiceSettings
    {
        public const string SectionName = "QuizAiService";

        public string BaseUrl { get; set; } = "http://localhost:8000";
        public int TimeoutSeconds { get; set; } = 30;

        public string? ApiKey { get; set; }

        public string? SecretKey { get; set; }
    }
}

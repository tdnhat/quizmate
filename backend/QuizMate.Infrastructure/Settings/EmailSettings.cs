namespace QuizMate.Infrastructure.Settings
{
    public sealed class EmailSettings
    {
        public const string SectionName = "Email";

        public string Provider { get; set; } = "Console";
        public string FromAddress { get; set; } = "noreply@quizmate.app";
        public string FromName { get; set; } = "QuizMate";
        public string FrontendBaseUrl { get; set; } = "http://localhost:5173";
        public string? ResendApiKey { get; set; }
        public string ResendBaseUrl { get; set; } = "https://api.resend.com";
    }
}

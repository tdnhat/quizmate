namespace QuizMate.Infrastructure.Settings;

public sealed class TracingSettings
{
    public const string SectionName = "Tracing";

    public string? Url { get; set; }

    public string Protocol { get; set; } = "Grpc";

    public string ServiceName { get; set; } = "quizmate-api";
}

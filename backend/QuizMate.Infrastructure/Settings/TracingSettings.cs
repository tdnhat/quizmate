namespace QuizMate.Infrastructure.Settings;

/// <summary>The <c>Tracing</c> section. Tracing is off until <see cref="Url"/> is set.</summary>
public sealed class TracingSettings
{
    public const string SectionName = "Tracing";

    /// <summary>The OTLP collector endpoint, for example <c>http://otel-collector:4317</c>.</summary>
    public string? Url { get; set; }

    /// <summary><c>Grpc</c> (port 4317) or <c>HttpProtobuf</c> (port 4318).</summary>
    public string Protocol { get; set; } = "Grpc";

    public string ServiceName { get; set; } = "quizmate-api";
}

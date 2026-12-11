namespace QuizMate.Api.Settings;

internal sealed class CorsSettings
{
    public const string SectionName = "Cors";

    public CorsSettings() { }

    public string[] AllowedOrigins { get; set; } = [];
}

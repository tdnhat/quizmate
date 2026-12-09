namespace QuizMate.Infrastructure.Settings;

public sealed class JwtSettings
{
    public const string SectionName = "JWT";

    public string? Issuer { get; set; }
    public string? Audience { get; set; }
    public string? SigningKey { get; set; }
}

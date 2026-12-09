using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Settings;

public sealed class RateLimitSettings
{
    public const string SectionName = "RateLimits";

    /// <summary>Partitioned by email.</summary>
    public RateLimitRule LoginFailure { get; set; } = new() { PermitLimit = 5, WindowSeconds = 15 * 60 };

    /// <summary>Partitioned by user.</summary>
    public RateLimitRule QuizGeneration { get; set; } = new() { PermitLimit = 20, WindowSeconds = 60 * 60 };
}

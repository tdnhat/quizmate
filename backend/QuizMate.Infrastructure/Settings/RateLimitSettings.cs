using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Settings;

public sealed class RateLimitSettings
{
    public const string SectionName = "RateLimits";

    public RateLimitRule LoginFailure { get; set; } = new() { PermitLimit = 5, WindowSeconds = 15 * 60 };

    public RateLimitRule QuizGeneration { get; set; } = new() { PermitLimit = 20, WindowSeconds = 60 * 60 };

    public RateLimitRule ImageUpload { get; set; } = new() { PermitLimit = 120, WindowSeconds = 60 * 60 };

    /// <summary>Family invite and classroom join codes a user may try; codes are short, so guessing must be slow.</summary>
    public RateLimitRule CodeRedemption { get; set; } = new() { PermitLimit = 20, WindowSeconds = 15 * 60 };

    /// <summary>Upgrade emails a parent may send for managed children.</summary>
    public RateLimitRule ChildUpgradeEmail { get; set; } = new() { PermitLimit = 5, WindowSeconds = 60 * 60 };
}

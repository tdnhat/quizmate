namespace QuizMate.Infrastructure.Settings;

/// <summary>The <c>RateLimits</c> section: one rule per <c>RateLimitPolicy</c>.</summary>
public sealed class RateLimitSettings
{
    public const string SectionName = "RateLimits";

    /// <summary>Failed sign-ins per email before sign-in is refused.</summary>
    public RateLimitRule LoginFailure { get; set; } = new() { PermitLimit = 5, WindowSeconds = 15 * 60 };

    /// <summary>AI quiz drafts per user.</summary>
    public RateLimitRule QuizGeneration { get; set; } = new() { PermitLimit = 20, WindowSeconds = 60 * 60 };
}

public sealed class RateLimitRule
{
    public int PermitLimit { get; set; }
    public int WindowSeconds { get; set; }
}

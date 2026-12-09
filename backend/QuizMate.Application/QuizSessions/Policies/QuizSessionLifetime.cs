namespace QuizMate.Application.QuizSessions.Policies;

/// <summary>Time limits for live sessions and the cadence at which abandoned sessions are completed.</summary>
public static class QuizSessionLifetime
{
    public static readonly TimeSpan WaitingTimeout = TimeSpan.FromHours(2);
    public static readonly TimeSpan ActiveTimeout = TimeSpan.FromHours(6);
    public const int CleanupIntervalMinutes = 15;
}

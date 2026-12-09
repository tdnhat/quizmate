namespace QuizMate.Domain.Enums
{
    /// <summary>A rate limit, configured under <c>RateLimits</c> with a permit limit and a window.</summary>
    public enum RateLimitPolicy
    {
        /// <summary>Failed sign-ins per email.</summary>
        LoginFailure,

        /// <summary>AI quiz drafts per user.</summary>
        QuizGeneration,
    }
}

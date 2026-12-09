namespace QuizMate.Application.Abstractions.Caching
{
    /// <summary>A rate limit, configured under <c>RateLimits</c> with a permit limit and a window.</summary>
    public enum RateLimitPolicy
    {
        /// <summary>Failed sign-ins per email.</summary>
        LoginFailure,

        /// <summary>AI quiz drafts per user.</summary>
        QuizGeneration,
    }

    /// <summary>
    /// Fixed-window rate limits kept in Redis, so every API instance counts the same hits. A window starts with the
    /// first hit of a partition and lasts the policy's window; the count resets when it ends.
    /// </summary>
    public interface IRateLimitService
    {
        /// <summary>
        /// Throws <see cref="QuizMate.Domain.Exceptions.TooManyRequestsException"/> when <paramref name="partition"/>
        /// already used every permit of the current window. Counts nothing.
        /// </summary>
        Task EnsureNotLimitedAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);

        /// <summary>
        /// Counts one hit, then throws <see cref="QuizMate.Domain.Exceptions.TooManyRequestsException"/> when the hit
        /// went over the permit limit.
        /// </summary>
        Task HitAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);

        /// <summary>Forgets the hits of <paramref name="partition"/>.</summary>
        Task ResetAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);
    }
}

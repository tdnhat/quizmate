using QuizMate.Domain.Enums;

namespace QuizMate.Application.Abstractions.Caching
{
    /// <summary>Fixed windows start on the partition’s first hit and reset on expiry.</summary>
    public interface IRateLimitService
    {
        /// <summary>Checks the current limit without consuming a permit.</summary>
        Task EnsureNotLimitedAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);

        /// <summary>Records a hit and throws if it exceeds the permit limit.</summary>
        Task HitAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);

        Task ResetAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);
    }
}

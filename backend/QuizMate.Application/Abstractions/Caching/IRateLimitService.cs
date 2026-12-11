using QuizMate.Domain.Enums;

namespace QuizMate.Application.Abstractions.Caching
{
    public interface IRateLimitService
    {
        Task EnsureNotLimitedAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);

        Task HitAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);

        Task ResetAsync(RateLimitPolicy policy, string partition, CancellationToken cancellationToken);
    }
}

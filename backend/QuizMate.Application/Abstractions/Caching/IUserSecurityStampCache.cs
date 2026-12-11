namespace QuizMate.Application.Abstractions.Caching
{
    public interface IUserSecurityStampCache
    {
        Task<bool> IsCurrentAsync(int userId, string? tokenStamp, CancellationToken cancellationToken);

        Task InvalidateAsync(int userId, CancellationToken cancellationToken);
    }
}

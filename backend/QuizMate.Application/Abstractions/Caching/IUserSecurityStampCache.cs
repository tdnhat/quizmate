namespace QuizMate.Application.Abstractions.Caching
{
    /// <summary>
    /// Caches each user's Identity security stamp so every authenticated request can reject tokens
    /// issued before a password change without querying PostgreSQL.
    /// </summary>
    public interface IUserSecurityStampCache
    {
        /// <summary>
        /// True when <paramref name="tokenStamp"/> matches the user's current stamp. A mismatch re-reads
        /// the database once, so a token issued after an uncached stamp change is still accepted.
        /// </summary>
        Task<bool> IsCurrentAsync(int userId, string? tokenStamp, CancellationToken cancellationToken);

        /// <summary>Drops the cached stamp. Call after any change that rotates the security stamp.</summary>
        Task InvalidateAsync(int userId, CancellationToken cancellationToken);
    }
}

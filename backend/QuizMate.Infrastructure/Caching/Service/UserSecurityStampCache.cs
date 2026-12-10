using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Infrastructure.Data;
using StackExchange.Redis;

namespace QuizMate.Infrastructure.Caching.Service;

[ScopedService(typeof(IUserSecurityStampCache))]
internal sealed class UserSecurityStampCache : IUserSecurityStampCache
{
    private static readonly TimeSpan CacheLifetime = TimeSpan.FromMinutes(10);

    private readonly IDatabase _redis;
    private readonly IDbFactory<ApplicationDbContext> _dbFactory;

    public UserSecurityStampCache(IConnectionMultiplexer connection, IDbFactory<ApplicationDbContext> dbFactory)
    {
        _redis = connection.GetDatabase();
        _dbFactory = dbFactory;
    }

    public async Task<bool> IsCurrentAsync(int userId, string? tokenStamp, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(tokenStamp))
        {
            return false;
        }

        var key = CacheKeyHelper.UserSecurityStamp(userId);
        var cached = await _redis.StringGetAsync(key);
        if (cached.HasValue && string.Equals((string?)cached, tokenStamp, StringComparison.Ordinal))
        {
            return true;
        }

        var current = await _dbFactory.DbContext.Users
            .AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(user => user.SecurityStamp)
            .SingleOrDefaultAsync(cancellationToken);
        if (string.IsNullOrEmpty(current))
        {
            await _redis.KeyDeleteAsync(key);
            return false;
        }

        await _redis.StringSetAsync(key, current, CacheLifetime);
        return string.Equals(current, tokenStamp, StringComparison.Ordinal);
    }

    public async Task InvalidateAsync(int userId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        await _redis.KeyDeleteAsync(CacheKeyHelper.UserSecurityStamp(userId));
    }
}

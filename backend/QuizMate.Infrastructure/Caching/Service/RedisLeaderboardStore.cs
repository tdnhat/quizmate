using System.Globalization;
using QuizMate.Application.Leaderboards;
using StackExchange.Redis;

namespace QuizMate.Infrastructure.Caching.Service;

[ScopedService(typeof(ILeaderboardStore))]
internal sealed class RedisLeaderboardStore : ILeaderboardStore
{
    private static readonly TimeSpan KeyLifetime = TimeSpan.FromDays(7);

    private readonly IDatabase _database;

    public RedisLeaderboardStore(IConnectionMultiplexer connection)
    {
        _database = connection.GetDatabase();
    }

    public async Task<bool> AddIfBetterAsync(int quizId, int userId, double score, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var key = CacheKeyHelper.QuizLeaderboard(quizId);
        // CH returns 1 when the element is added or its score improves, rather than only on inserts.
        var changed = (long)await _database.ExecuteAsync("ZADD", key, "GT", "CH", (RedisValue)score, FormatMember(userId));
        await _database.KeyExpireAsync(key, KeyLifetime);
        return changed > 0;
    }

    public async Task<IReadOnlyList<LeaderboardScoreEntry>> GetTopAsync(int quizId, int count, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (count <= 0)
        {
            return Array.Empty<LeaderboardScoreEntry>();
        }

        var key = CacheKeyHelper.QuizLeaderboard(quizId);
        var entries = await _database.SortedSetRangeByRankWithScoresAsync(key, 0, count - 1, Order.Descending);
        if (entries.Length > 0)
        {
            await _database.KeyExpireAsync(key, KeyLifetime);
        }

        var result = new List<LeaderboardScoreEntry>(entries.Length);
        foreach (var entry in entries)
        {
            if (int.TryParse(entry.Element.ToString(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var userId))
            {
                result.Add(new LeaderboardScoreEntry(userId, entry.Score));
            }
        }
        return result;
    }

    public async Task<int?> GetRankAsync(int quizId, int userId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var key = CacheKeyHelper.QuizLeaderboard(quizId);
        var rank = await _database.SortedSetRankAsync(key, FormatMember(userId), Order.Descending);
        if (!rank.HasValue)
        {
            return null;
        }

        await _database.KeyExpireAsync(key, KeyLifetime);
        return (int)(rank.Value + 1);
    }

    public async Task<int> GetTotalCountAsync(int quizId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var key = CacheKeyHelper.QuizLeaderboard(quizId);
        return (int)await _database.SortedSetLengthAsync(key);
    }

    public async Task<bool> ExistsAsync(int quizId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return await _database.KeyExistsAsync(CacheKeyHelper.QuizLeaderboard(quizId));
    }

    public async Task ReplaceAsync(int quizId, IReadOnlyCollection<LeaderboardScoreEntry> entries, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var key = CacheKeyHelper.QuizLeaderboard(quizId);
        if (entries.Count == 0)
        {
            await _database.KeyDeleteAsync(key);
            return;
        }

        var tempKey = CacheKeyHelper.QuizLeaderboardTemp(quizId, Guid.NewGuid().ToString("N"));
        try
        {
            var sortedSetEntries = entries
                .Select(entry => new SortedSetEntry(FormatMember(entry.UserId), entry.Score))
                .ToArray();
            await _database.SortedSetAddAsync(tempKey, sortedSetEntries);
            await _database.KeyExpireAsync(tempKey, KeyLifetime);
            await _database.KeyRenameAsync(tempKey, key);
        }
        catch
        {
            await _database.KeyDeleteAsync(tempKey);
            throw;
        }
    }

    public async Task<IAsyncDisposable?> TryAcquireRebuildLockAsync(int quizId, TimeSpan ttl, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var lockKey = CacheKeyHelper.QuizLeaderboardRebuildLock(quizId);
        var token = Guid.NewGuid().ToString("N");
        var acquired = await _database.StringSetAsync(lockKey, token, ttl, When.NotExists);
        return acquired ? new RedisRebuildLock(_database, lockKey, token) : null;
    }

    private static RedisValue FormatMember(int userId) => userId.ToString(CultureInfo.InvariantCulture);

    private sealed class RedisRebuildLock : IAsyncDisposable
    {
        private const string ReleaseScript =
            "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";

        private readonly IDatabase _database;
        private readonly string _lockKey;
        private readonly string _token;

        public RedisRebuildLock(IDatabase database, string lockKey, string token)
        {
            _database = database;
            _lockKey = lockKey;
            _token = token;
        }

        public async ValueTask DisposeAsync()
        {
            try
            {
                await _database.ScriptEvaluateAsync(
                    ReleaseScript,
                    new RedisKey[] { _lockKey },
                    new RedisValue[] { _token });
            }
            catch
            {
                // The lock key expires automatically via TTL if Redis is temporarily unavailable.
            }
        }
    }
}

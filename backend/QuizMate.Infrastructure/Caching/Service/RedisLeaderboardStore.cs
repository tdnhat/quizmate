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
        var key = CacheKeys.QuizLeaderboard(quizId);
        // CH returns 1 when the element is added or its score improves, rather than only on inserts.
        var batch = _database.CreateBatch();
        var add = batch.ExecuteAsync("ZADD", key, "GT", "CH", (RedisValue)score, FormatMember(userId));
        var expire = batch.KeyExpireAsync(key, KeyLifetime);
        batch.Execute();
        await Task.WhenAll(add, expire);
        return (long)add.Result > 0;
    }

    public async Task<IReadOnlyList<LeaderboardScoreEntry>> GetTopAsync(int quizId, int count, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (count <= 0)
        {
            return Array.Empty<LeaderboardScoreEntry>();
        }

        var key = CacheKeys.QuizLeaderboard(quizId);
        var entries = await _database.SortedSetRangeByRankWithScoresAsync(key, 0, count - 1, Order.Descending);
        if (entries.Length > 0)
        {
            // Keeping a read leaderboard alive needs no reply, so it costs no round trip.
            _database.KeyExpire(key, KeyLifetime, CommandFlags.FireAndForget);
        }
        return ToEntries(entries);
    }

    public async Task<LeaderboardSnapshot?> GetSnapshotAsync(int quizId, int top, int userId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var key = CacheKeys.QuizLeaderboard(quizId);

        // EXPIRE both keeps the leaderboard alive and reports whether it exists.
        var batch = _database.CreateBatch();
        var exists = batch.KeyExpireAsync(key, KeyLifetime);
        var entries = batch.SortedSetRangeByRankWithScoresAsync(key, 0, Math.Max(top, 1) - 1, Order.Descending);
        var rank = batch.SortedSetRankAsync(key, FormatMember(userId), Order.Descending);
        var total = batch.SortedSetLengthAsync(key);
        batch.Execute();
        await Task.WhenAll(exists, entries, rank, total);

        if (!exists.Result)
        {
            return null;
        }

        var topEntries = top > 0 ? ToEntries(entries.Result) : [];
        return new LeaderboardSnapshot(topEntries, rank.Result.HasValue ? (int)(rank.Result.Value + 1) : null, (int)total.Result);
    }

    public async Task<int> GetTotalCountAsync(int quizId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var key = CacheKeys.QuizLeaderboard(quizId);
        return (int)await _database.SortedSetLengthAsync(key);
    }

    public async Task<bool> ExistsAsync(int quizId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return await _database.KeyExistsAsync(CacheKeys.QuizLeaderboard(quizId));
    }

    public async Task ReplaceAsync(int quizId, IReadOnlyCollection<LeaderboardScoreEntry> entries, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var key = CacheKeys.QuizLeaderboard(quizId);
        if (entries.Count == 0)
        {
            await _database.KeyDeleteAsync(key);
            return;
        }

        var tempKey = CacheKeys.QuizLeaderboardTemp(quizId, Guid.NewGuid().ToString("N"));
        try
        {
            var sortedSetEntries = entries
                .Select(entry => new SortedSetEntry(FormatMember(entry.UserId), entry.Score))
                .ToArray();
            // One round trip; readers see the old set or the new one, never a half-written key.
            var transaction = _database.CreateTransaction();
            var add = transaction.SortedSetAddAsync(tempKey, sortedSetEntries);
            var expire = transaction.KeyExpireAsync(tempKey, KeyLifetime);
            var rename = transaction.KeyRenameAsync(tempKey, key);
            if (!await transaction.ExecuteAsync())
            {
                throw new InvalidOperationException($"The leaderboard for quiz {quizId} was not replaced.");
            }
            await Task.WhenAll(add, expire, rename);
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
        var lockKey = CacheKeys.QuizLeaderboardRebuildLock(quizId);
        var token = Guid.NewGuid().ToString("N");
        var acquired = await _database.StringSetAsync(lockKey, token, ttl, When.NotExists);
        return acquired ? new RedisRebuildLock(_database, lockKey, token) : null;
    }

    private static RedisValue FormatMember(int userId) => userId.ToString(CultureInfo.InvariantCulture);

    private static List<LeaderboardScoreEntry> ToEntries(SortedSetEntry[] entries)
    {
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

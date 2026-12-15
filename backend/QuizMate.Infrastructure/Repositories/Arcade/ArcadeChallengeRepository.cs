using System.Text.Json;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Arcade.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Arcade
{
    public sealed class ArcadeChallengeRepository : Repository<ArcadeChallenge>, IArcadeChallengeRepository
    {
        private const string CatalogueKey = "arcade:playable-counts:v1";
        private readonly IDistributedCache _distributedCache;
        private readonly ILogger<ArcadeChallengeRepository> _logger;

        public ArcadeChallengeRepository(IDbFactory dbFactory
            , IDistributedCache distributedCache
            , ILogger<ArcadeChallengeRepository> logger)
            : base(dbFactory)
        {
            _distributedCache = distributedCache;
            _logger = logger;
        }

        public IQueryable<ArcadeChallenge> GetLatestApprovedQuery() =>
            DbSet.Where(challenge => challenge.IsApproved && !DbSet.Any(newer =>
                newer.IsApproved && newer.TopicId == challenge.TopicId && newer.Code == challenge.Code
                && newer.Revision > challenge.Revision));

        // Only shared content counts are cached. Topic visibility and student state stay live.
        public async Task<Dictionary<int, int>> GetPlayableTopicCountsAsync(CancellationToken cancellationToken)
        {
            try
            {
                var data = await _distributedCache.GetAsync(CatalogueKey, cancellationToken);
                if (data != null && JsonSerializer.Deserialize<Dictionary<int, int>>(data) is { } cached)
                {
                    return cached;
                }
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
            {
                _logger.LogWarning(exception, "Could not read Arcade catalogue cache");
                return await LoadCountsAsync(cancellationToken);
            }

            var counts = await LoadCountsAsync(cancellationToken);
            try
            {
                await _distributedCache.SetAsync(CatalogueKey, JsonSerializer.SerializeToUtf8Bytes(counts),
                    new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(1) },
                    cancellationToken);
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
            {
                _logger.LogWarning(exception, "Could not cache Arcade catalogue");
            }
            return counts;
        }

        private Task<Dictionary<int, int>> LoadCountsAsync(CancellationToken cancellationToken) =>
            GetLatestApprovedQuery()
                .GroupBy(challenge => challenge.TopicId)
                .Where(group => group.Count() >= ArcadeSession.RoundSize
                    && group.Select(challenge => challenge.Game).Distinct().Count() >= 2)
                .Select(group => new { TopicId = group.Key, Count = group.Count() })
                .ToDictionaryAsync(row => row.TopicId, row => row.Count, cancellationToken);

        public async Task InvalidateCatalogueAsync(CancellationToken cancellationToken)
        {
            try
            {
                await _distributedCache.RemoveAsync(CatalogueKey, cancellationToken);
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
            {
                _logger.LogWarning(exception, "Could not invalidate Arcade catalogue after import");
            }
        }
    }
}

using System.Text.Json;
using Microsoft.Extensions.Caching.Distributed;
using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Curriculum
{
    internal interface ICurriculumCache : IFeatureService
    {
        Task<T> GetAsync<T>(string key, Func<Task<T>> load, CancellationToken cancellationToken) where T : class;

        Task InvalidateAsync();
    }

    internal sealed class CurriculumCache : ICurriculumCache
    {
        private const string VersionKey = "curriculum:v1:version";
        private readonly IDistributedCache _distributedCache;
        private readonly ILogger<CurriculumCache> _logger;

        public CurriculumCache(IDistributedCache distributedCache, ILogger<CurriculumCache> logger)
        {
            _distributedCache = distributedCache;
            _logger = logger;
        }

        public async Task<T> GetAsync<T>(string key, Func<Task<T>> load, CancellationToken cancellationToken) where T : class
        {
            string cacheKey;
            try
            {
                var version = await _distributedCache.GetStringAsync(VersionKey, cancellationToken) ?? "initial";
                cacheKey = $"curriculum:v1:{version}:{key}";
                var bytes = await _distributedCache.GetAsync(cacheKey, cancellationToken);
                if (bytes != null && JsonSerializer.Deserialize<T>(bytes) is { } cached)
                {
                    return cached;
                }
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
            {
                _logger.LogWarning(exception, "Could not read curriculum cache");
                return await load();
            }

            var result = await load();
            try
            {
                await _distributedCache.SetAsync(cacheKey, JsonSerializer.SerializeToUtf8Bytes(result),
                    new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(2) },
                    cancellationToken);
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
            {
                _logger.LogWarning(exception, "Could not populate curriculum cache");
            }
            return result;
        }

        // In-flight reads can only populate their previous version. Old entries expire on their own.
        public async Task InvalidateAsync()
        {
            try
            {
                await _distributedCache.SetStringAsync(VersionKey, Guid.NewGuid().ToString("N"));
            }
            catch (Exception exception)
            {
                _logger.LogWarning(exception, "Could not invalidate curriculum cache after save");
            }
        }
    }
}

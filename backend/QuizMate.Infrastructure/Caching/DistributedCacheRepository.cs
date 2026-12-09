using System.Text.Json;
using Microsoft.Extensions.Caching.Distributed;
using QuizMate.Application.Abstractions.Caching;

namespace QuizMate.Infrastructure.Caching
{
    internal sealed class DistributedCacheRepository : IDistributedCacheRepository
    {
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly IDistributedCache _distributedCache;

        private static DistributedCacheEntryOptions DefaultOptions =>
            new()
            {
                AbsoluteExpirationRelativeToNow =
                    TimeSpan.FromHours(CacheConst.WSCachingSettings.ABSOLUTE_EXPIRATION_HOURS),
                SlidingExpiration = TimeSpan.FromHours(CacheConst.WSCachingSettings.SLIDING_EXPIRATION_HOURS)
            };

        public DistributedCacheRepository(IDistributedCache distributedCache)
        {
            _distributedCache = distributedCache;
        }

        public T? Get<T>(string key) where T : class
        {
            return Deserialize<T>(_distributedCache.GetString(key));
        }

        public string? Get(string key)
        {
            return _distributedCache.GetString(key);
        }

        public async Task<T?> GetAsync<T>(string key, CancellationToken token = default) where T : class
        {
            return Deserialize<T>(await _distributedCache.GetStringAsync(key, token));
        }

        public async Task<string?> GetAsync(string key, CancellationToken token = default)
        {
            return await _distributedCache.GetStringAsync(key, token);
        }

        public IEnumerable<T> GetList<T>(IEnumerable<string> keys) where T : class
        {
            var result = new List<T>();

            foreach (var key in keys)
            {
                var value = Get<T>(key);
                if (value == null)
                    continue;
                result.Add(value);
            }

            return result;
        }

        public IEnumerable<string> GetList(IEnumerable<string> keys)
        {
            var result = new List<string>();

            foreach (var key in keys)
            {
                var value = Get(key);
                if (value == null)
                    continue;
                result.Add(value);
            }

            return result;
        }

        public async Task<IEnumerable<T>> GetListAsync<T>(IEnumerable<string> keys, CancellationToken token = default)
            where T : class
        {
            var result = new List<T>();

            foreach (var key in keys)
            {
                var value = await GetAsync<T>(key, token);
                if (value == null)
                    continue;
                result.Add(value);
            }

            return result;
        }

        public async Task<IEnumerable<string>> GetListAsync(IEnumerable<string> keys, CancellationToken token = default)
        {
            var result = new List<string>();

            foreach (var key in keys)
            {
                var value = await GetAsync(key, token);
                if (value == null)
                    continue;
                result.Add(value);
            }

            return result;
        }

        public void Refresh(string key)
        {
            _distributedCache.Refresh(key);
        }

        public async Task RefreshAsync(string key, CancellationToken token = default)
        {
            await _distributedCache.RefreshAsync(key, token);
        }

        public void Remove(string key)
        {
            _distributedCache.Remove(key);
        }

        public async Task RemoveAsync(string key, CancellationToken token = default)
        {
            await _distributedCache.RemoveAsync(key, token);
        }

        public void RemoveRange(IEnumerable<string> keys)
        {
            foreach (var key in keys)
            {
                Remove(key);
            }
        }

        public async Task RemoveRangeAsync(IEnumerable<string> keys, CancellationToken token = default)
        {
            foreach (var key in keys)
            {
                await RemoveAsync(key, token);
            }
        }

        public void Set<T>(string key
            , T value
            , DateTime? expiration = default
        ) where T : class
        {
            Set(key, JsonSerializer.Serialize(value, JsonOptions), expiration);
        }

        public void Set(string key
            , string value
            , DateTime? expiration = default
        )
        {
            _distributedCache.SetString(key, value, GetEntryOptions(expiration));
        }

        public async Task SetAsync<T>(string key
            , T value
            , DateTime? expiration = default
            , DateTime? slidingExpiration = default
            , CancellationToken token = default
        ) where T : class
        {
            await SetAsync(key, JsonSerializer.Serialize(value, JsonOptions), expiration, slidingExpiration, token);
        }

        public async Task SetAsync(string key
            , string value
            , DateTime? expiration = default
            , DateTime? slidingExpiration = default
            , CancellationToken token = default
        )
        {
            await _distributedCache.SetStringAsync(key, value, GetEntryOptions(expiration, slidingExpiration), token);
        }

        public void Update<T>(string key
            , T value
            , DateTime? expiration = default
        ) where T : class
        {
            Set(key, value, expiration);
        }

        public void Update(string key
            , string value
            , DateTime? expiration = default
        )
        {
            Set(key, value, expiration);
        }

        public async Task UpdateAsync<T>(string key
            , T value
            , DateTime? expiration = default
            , DateTime? slidingExpiration = default
            , CancellationToken token = default
        ) where T : class
        {
            await SetAsync(key, value, expiration, slidingExpiration, token);
        }

        public async Task UpdateAsync(string key
            , string value
            , DateTime? expiration = default
            , DateTime? slidingExpiration = default
            , CancellationToken token = default
        )
        {
            await SetAsync(key, value, expiration, slidingExpiration, token);
        }

        private static T? Deserialize<T>(string? jsonString) where T : class
        {
            return string.IsNullOrEmpty(jsonString) ? null : JsonSerializer.Deserialize<T>(jsonString, JsonOptions);
        }

        private static DistributedCacheEntryOptions GetEntryOptions(DateTime? expiration
            , DateTime? slidingExpiration = null)
        {
            var options = DefaultOptions;
            if (expiration.HasValue)
            {
                options.SetAbsoluteExpiration(expiration.Value - DateTime.UtcNow);
            }

            if (slidingExpiration.HasValue)
            {
                options.SetSlidingExpiration(slidingExpiration.Value - DateTime.UtcNow);
            }

            return options;
        }
    }
}

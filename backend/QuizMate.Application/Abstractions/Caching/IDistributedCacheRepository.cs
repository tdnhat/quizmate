namespace QuizMate.Application.Abstractions.Caching
{
    /// <summary>
    /// Reads and writes JSON values in the distributed cache (Redis). Values expire after 8 hours, or 4 hours
    /// without access, unless <c>expiration</c> or <c>slidingExpiration</c> is given (as UTC times).
    /// </summary>
    public interface IDistributedCacheRepository
    {
        string? Get(string key);

        T? Get<T>(string key) where T : class;

        IEnumerable<T> GetList<T>(IEnumerable<string> keys) where T : class;

        IEnumerable<string> GetList(IEnumerable<string> keys);

        void Set(string key
            , string value
            , DateTime? expiration = default);

        void Set<T>(string key
            , T value
            , DateTime? expiration = default) where T : class;

        void Remove(string key);

        void RemoveRange(IEnumerable<string> keys);

        void Update(string key
            , string value
            , DateTime? expiration = default);

        void Update<T>(string key
            , T value
            , DateTime? expiration = default) where T : class;

        void Refresh(string key);

        Task<string?> GetAsync(string key, CancellationToken token = default);

        Task<T?> GetAsync<T>(string key, CancellationToken token = default) where T : class;

        Task<IEnumerable<string>> GetListAsync(IEnumerable<string> keys, CancellationToken token = default);

        Task<IEnumerable<T>> GetListAsync<T>(IEnumerable<string> keys, CancellationToken token = default) where T : class;

        Task SetAsync(string key
            , string value
            , DateTime? expiration = default
            , DateTime? slidingExpiration = default
            , CancellationToken token = default);

        Task SetAsync<T>(string key
            , T value
            , DateTime? expiration = default
            , DateTime? slidingExpiration = default
            , CancellationToken token = default) where T : class;

        Task RemoveAsync(string key, CancellationToken token = default);

        Task RemoveRangeAsync(IEnumerable<string> keys, CancellationToken token = default);

        Task UpdateAsync(string key
            , string value
            , DateTime? expiration = default
            , DateTime? slidingExpiration = default
            , CancellationToken token = default);

        Task UpdateAsync<T>(string key
            , T value
            , DateTime? expiration = default
            , DateTime? slidingExpiration = default
            , CancellationToken token = default) where T : class;

        Task RefreshAsync(string key, CancellationToken token = default);
    }
}

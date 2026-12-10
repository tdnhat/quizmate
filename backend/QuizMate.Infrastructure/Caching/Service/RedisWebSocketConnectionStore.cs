using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.QuizSessions.Policies;
using StackExchange.Redis;
using QuizMate.Domain.Enums;

namespace QuizMate.Infrastructure.Caching.Service;

[ScopedService(typeof(IWebSocketConnectionStore))]
internal sealed class RedisWebSocketConnectionStore : IWebSocketConnectionStore
{
    private static readonly TimeSpan OwnerLifetime = TimeSpan.FromDays(7);
    private static readonly TimeSpan SubscriptionLifetime =
        QuizSessionLifetime.WaitingTimeout + QuizSessionLifetime.ActiveTimeout
        + TimeSpan.FromMinutes(QuizSessionLifetime.CleanupIntervalMinutes);

    private readonly IDatabase _database;

    public RedisWebSocketConnectionStore(IConnectionMultiplexer connection)
    {
        _database = connection.GetDatabase();
    }

    public async Task StoreConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var userConnectionsKey = CacheKeyHelper.GetConnections(userId);
        var transaction = _database.CreateTransaction();
        var addConnection = transaction.SetAddAsync(userConnectionsKey, connectionId);
        var expireConnections = transaction.KeyExpireAsync(userConnectionsKey, SubscriptionLifetime);
        var setOwner = transaction.StringSetAsync(CacheKeyHelper.GetUser(connectionId), userId, OwnerLifetime);

        if (!await transaction.ExecuteAsync())
        {
            throw new InvalidOperationException("Could not register the realtime connection in Redis.");
        }

        await Task.WhenAll(addConnection, expireConnections, setOwner);
    }

    public async Task<bool> IsOwnedByAsync(int userId, string connectionId, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var owner = await _database.StringGetAsync(CacheKeyHelper.GetUser(connectionId));
        return owner == (RedisValue)userId;
    }

    public async Task<bool> TrySubscribeAsync(int userId, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var hubKey = GetHubKey(hub, hubData);
        var userHubKey = CacheKeyHelper.GetConnections(userId, hubKey);
        var hubConnectionsKey = CacheKeyHelper.GetHubConnections(hubKey);
        var connectionHubsKey = CacheKeyHelper.GetHubs(connectionId);
        var transaction = _database.CreateTransaction();
        transaction.AddCondition(Condition.StringEqual(CacheKeyHelper.GetUser(connectionId), userId));
        var addConnection = transaction.SetAddAsync(userHubKey, connectionId);
        var expireConnections = transaction.KeyExpireAsync(userHubKey, SubscriptionLifetime);
        var addHubConnection = transaction.SetAddAsync(hubConnectionsKey, connectionId);
        var expireHubConnections = transaction.KeyExpireAsync(hubConnectionsKey, SubscriptionLifetime);
        var addHub = transaction.SetAddAsync(connectionHubsKey, hubKey);
        var expireHubs = transaction.KeyExpireAsync(connectionHubsKey, SubscriptionLifetime);

        if (!await transaction.ExecuteAsync())
        {
            return false;
        }

        await Task.WhenAll(addConnection, expireConnections, addHubConnection, expireHubConnections, addHub, expireHubs);
        return true;
    }

    public async Task<bool> TryUnsubscribeAsync(int userId, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var hubKey = GetHubKey(hub, hubData);
        var userHubKey = CacheKeyHelper.GetConnections(userId, hubKey);
        var hubConnectionsKey = CacheKeyHelper.GetHubConnections(hubKey);
        var connectionHubsKey = CacheKeyHelper.GetHubs(connectionId);
        var transaction = _database.CreateTransaction();
        transaction.AddCondition(Condition.StringEqual(CacheKeyHelper.GetUser(connectionId), userId));
        var removeUserHubConnection = transaction.SetRemoveAsync(userHubKey, connectionId);
        var removeHubConnection = transaction.SetRemoveAsync(hubConnectionsKey, connectionId);
        var removeHub = transaction.SetRemoveAsync(connectionHubsKey, hubKey);

        if (!await transaction.ExecuteAsync())
        {
            return false;
        }

        await Task.WhenAll(removeUserHubConnection, removeHubConnection, removeHub);
        return true;
    }

    public async Task<string[]> ListSubscribedConnectionsAsync(IReadOnlyCollection<int> userIds, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (userIds.Count == 0)
        {
            return [];
        }

        var hubKey = GetHubKey(hub, hubData);
        var keys = userIds.Select(userId => (RedisKey)CacheKeyHelper.GetConnections(userId, hubKey)).ToArray();
        var connectionIds = await _database.SetCombineAsync(SetOperation.Union, keys);
        return connectionIds.ToStringArray()!;
    }

    public async Task<string[]> ListSubscribedConnectionsAsync(WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var hubKey = GetHubKey(hub, hubData);
        var connectionIds = await _database.SetMembersAsync(CacheKeyHelper.GetHubConnections(hubKey));
        return connectionIds.ToStringArray()!;
    }

    public async Task RemoveConnectionAsync(string connectionId, CancellationToken cancellationToken)
    {
        var ownerKey = CacheKeyHelper.GetUser(connectionId);
        var connectionHubsKey = CacheKeyHelper.GetHubs(connectionId);

        while (true)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var owner = await _database.StringGetAsync(ownerKey);
            var hubs = await _database.SetMembersAsync(connectionHubsKey);

            var transaction = _database.CreateTransaction();
            transaction.AddCondition(Condition.StringEqual(ownerKey, owner));
            // A concurrent join can only add a hub. Retry with the new set before removing the owner.
            transaction.AddCondition(Condition.SetLengthEqual(connectionHubsKey, hubs.Length));

            var writes = new List<Task>();
            if (!owner.IsNull)
            {
                var userId = (int)owner;
                writes.Add(transaction.SetRemoveAsync(CacheKeyHelper.GetConnections(userId), connectionId));
                foreach (var hub in hubs)
                {
                    writes.Add(transaction.SetRemoveAsync(CacheKeyHelper.GetConnections(userId, hub.ToString()), connectionId));
                }
            }

            foreach (var hub in hubs)
            {
                writes.Add(transaction.SetRemoveAsync(CacheKeyHelper.GetHubConnections(hub.ToString()), connectionId));
            }

            writes.Add(transaction.KeyDeleteAsync(new RedisKey[] { ownerKey, connectionHubsKey }));
            if (await transaction.ExecuteAsync())
            {
                await Task.WhenAll(writes);
                return;
            }
        }
    }

    private static string GetHubKey(WebSocketEnum.ActionType hub, string hubData) => $"{hub}-{hubData}";
}

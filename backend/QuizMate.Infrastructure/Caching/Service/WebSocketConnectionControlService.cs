using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.QuizSessions.Jobs;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Domain.Realtime.WebSockets;
using QuizMate.Infrastructure.Caching.Service.Helpers;
using StackExchange.Redis;

namespace QuizMate.Infrastructure.Caching.Service;

/// <summary>
/// Keeps the open connections in Redis, so every API instance sees them:
/// <list type="bullet">
/// <item><c>ws:connection:{id}:user</c> the owner of a connection</item>
/// <item><c>ws:connection:{id}:hubs</c> the hub keys a connection subscribed to</item>
/// <item><c>ws:user:{userId}:connections</c> the connections of a user</item>
/// <item><c>ws:user:{userId}:hub-key:{hubKey}:connections</c> the connections of a user subscribed to a hub key</item>
/// </list>
/// Each write runs in one transaction. Sets expire <see cref="ConnectionExpiration"/> after their last write, so
/// connections an instance lost without a disconnect do not stay forever.
/// </summary>
internal sealed class WebSocketConnectionControlService : IWebSocketConnectionStoreService
{
    private const string CanNotExecuteRedisCommands = "Cannot execute the Redis commands.";

    private readonly IDatabase _db;

    /// <summary>
    /// The longest a session can live: waiting, then active, before <see cref="CleanAbandonedQuizSessionsJob"/>
    /// completes it. A subscription made at join must outlive it, or pushes stop in the middle of a long session.
    /// </summary>
    private static DateTime ConnectionExpiration =>
        DateTime.UtcNow + CleanAbandonedQuizSessionsJob.WaitingTimeout + CleanAbandonedQuizSessionsJob.ActiveTimeout;

    public WebSocketConnectionControlService(IConnectionMultiplexer connection)
    {
        _db = connection.GetDatabase();
    }

    public async Task StoreConnectionAsync(int userId, string connectionId)
    {
        var userKey = CacheKeyHelper.GetConnections(userId);
        var connectionUserKey = CacheKeyHelper.GetUser(connectionId);

        var tran = _db.CreateTransaction();
#pragma warning disable CS4014
        tran.SetAddAsync(userKey, new RedisValue[] { connectionId });
        tran.KeyExpireAsync(userKey, ConnectionExpiration);
        tran.StringGetSetAsync(connectionUserKey, userId);
        tran.KeyExpireAsync(connectionUserKey, CacheExpTime.In1Week);
#pragma warning restore CS4014
        var committed = await tran.ExecuteAsync();
        if (!committed)
        {
            throw new InvalidOperationException(CanNotExecuteRedisCommands);
        }
    }

    public async Task SubscribeOrUnsubscribeHubAsync(string connectionId, WebSocketSubscriptionMessage<string> data)
    {
        var connectionUserKey = CacheKeyHelper.GetUser(connectionId);

        var user = await _db.StringGetAsync(connectionUserKey);
        if (user.IsNull) return;

        var userId = (int)user;
        var connectionHubsKey = CacheKeyHelper.GetHubs(connectionId);
        var connectionHubs = (await _db.SetMembersAsync(connectionHubsKey)).ToStringArray();

        // Add subscriptions
        var subscriptionData = GetHubSubscriptionData(data);
        var tran = _db.CreateTransaction();
#pragma warning disable CS4014
        switch (data.MessageContentType)
        {
            case WebSocketEnum.MessageContentType.SubscribeHub:
                AddHubSubscription(tran, userId, data.HubType, subscriptionData, connectionId);
                break;
            case WebSocketEnum.MessageContentType.UnsubscribeHub:
                RemoveHubSubscription(tran, userId, data.HubType, subscriptionData, connectionHubs!, connectionId);
                break;
            default:
                throw new ArgumentOutOfRangeException(nameof(data), data.MessageContentType, "Expected SubscribeHub or UnsubscribeHub.");
        }
#pragma warning restore CS4014

        var committed = await tran.ExecuteAsync();
        if (!committed)
        {
            throw new InvalidOperationException(CanNotExecuteRedisCommands);
        }
    }

    public async Task RemoveConnectionAsync(string connectionId)
    {
        var connectionUserKey = CacheKeyHelper.GetUser(connectionId);
        var connectionHubsKey = CacheKeyHelper.GetHubs(connectionId);

        var user = await _db.StringGetAsync(connectionUserKey);
        var connectionHubs = (await _db.SetMembersAsync(connectionHubsKey)).ToStringArray();

        var tran = _db.CreateTransaction();
#pragma warning disable CS4014
        if (!user.IsNull)
        {
            var userId = (int)user;
            tran.SetRemoveAsync(CacheKeyHelper.GetConnections(userId), connectionId);
            foreach (var hubKey in connectionHubs)
            {
                tran.SetRemoveAsync(CacheKeyHelper.GetConnections(userId, hubKey!), connectionId);
            }
        }

        tran.KeyDeleteAsync(new RedisKey[] { connectionUserKey, connectionHubsKey });
#pragma warning restore CS4014

        var committed = await tran.ExecuteAsync();
        if (!committed)
        {
            throw new InvalidOperationException(CanNotExecuteRedisCommands);
        }
    }

    #region Subsription handlers

    private static IEnumerable<string>? GetHubSubscriptionData(WebSocketSubscriptionMessage<string> data)
    {
        switch (data.HubType)
        {
            case WebSocketEnum.ActionType.QuizSession:
            default:
                return data.Message == null ? null : new List<string> { data.Message };
        }
    }

    private static void AddHubSubscription(IDatabaseAsync tran, int userId, WebSocketEnum.ActionType hubType, IEnumerable<string>? subscriptionData, string connectionId)
    {
        // A subscription without data subscribes the whole hub type
        var hubKeys = subscriptionData == null
            ? new List<string> { WebsocketHelper.GetHubKey(hubType, null) }
            : subscriptionData.Select(_ => WebsocketHelper.GetHubKey(hubType, _)).ToList();
        foreach (var hubKey in hubKeys)
        {
            var key = CacheKeyHelper.GetConnections(userId, hubKey);
            tran.SetAddAsync(key, connectionId);
            tran.KeyExpireAsync(key, ConnectionExpiration);
        }

        var connectionHubsKey = CacheKeyHelper.GetHubs(connectionId);
        tran.SetAddAsync(connectionHubsKey, hubKeys.ToRedisValues());
        tran.KeyExpireAsync(connectionHubsKey, ConnectionExpiration);
    }

    private static void RemoveHubSubscription(IDatabaseAsync tran
        , int userId
        , WebSocketEnum.ActionType hubType
        , IEnumerable<string>? subscriptionData
        , string[] connectionHubs
        , string connectionId)
    {
        // If subscription data is null, scan remove subscribing hubs by hubType
        List<string> hubKeys;
        if (subscriptionData is null)
        {
            var hubTypeName = hubType.ToString();
            hubKeys = connectionHubs.Where(_ => _.StartsWith(hubTypeName, StringComparison.Ordinal)).ToList();
        }
        else
        {
            hubKeys = subscriptionData.Select(_ => WebsocketHelper.GetHubKey(hubType, _)).ToList();
        }

        foreach (var hubKey in hubKeys)
        {
            var key = CacheKeyHelper.GetConnections(userId, hubKey);
            tran.SetRemoveAsync(key, connectionId);
        }

        var connectionHubsKey = CacheKeyHelper.GetHubs(connectionId);
        tran.SetRemoveAsync(connectionHubsKey, hubKeys.ToRedisValues());
    }

    #endregion Subsription handlers
}

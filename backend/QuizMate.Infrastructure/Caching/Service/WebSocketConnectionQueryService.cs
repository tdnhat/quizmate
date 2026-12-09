using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Domain.Realtime.WebSockets;
using QuizMate.Infrastructure.Caching.Service.Helpers;
using StackExchange.Redis;

namespace QuizMate.Infrastructure.Caching.Service;

internal sealed class WebSocketConnectionQueryService : IWebSocketConnectionQueryService
{
    private readonly IDatabase _db;

    public WebSocketConnectionQueryService(IConnectionMultiplexer connection)
    {
        _db = connection.GetDatabase();
    }

    public async Task<IList<string>> GetAsync(int userId)
    {
        var userConnectionsKey = CacheKeyHelper.GetConnections(userId);
        return (await _db.SetMembersAsync(userConnectionsKey)).ToStringArray()!;
    }

    public async Task<IList<string>> GetAsync(int userId, WebSocketEnum.ActionType hub, string? hubData = null)
    {
        var hubKey = WebsocketHelper.GetHubKey(hub, hubData);
        var userHubKey = CacheKeyHelper.GetConnections(userId, hubKey);
        return (await _db.SetMembersAsync(userHubKey)).ToStringArray()!;
    }

    public async Task<IList<string>> GetListAsync(ICollection<int> userIds)
    {
        if (userIds == null || !userIds.Any())
            return new List<string>();

        var connectionIds = new List<string>();
        foreach (var userId in userIds.Distinct())
        {
            connectionIds.AddRange(await GetAsync(userId));
        }

        return connectionIds;
    }

    public async Task<IList<string>> GetListAsync(ICollection<int> userIds, WebSocketEnum.ActionType hub, string? hubData = null)
    {
        if (userIds == null || !userIds.Any())
            return new List<string>();

        var hubKey = WebsocketHelper.GetHubKey(hub, hubData);
        var keys = userIds.Distinct().Select(userId => CacheKeyHelper.GetConnections(userId, hubKey));

        var connectionIds = new List<string>();
        foreach (var key in keys)
        {
            connectionIds.AddRange((await _db.SetMembersAsync(key)).ToStringArray()!);
        }

        return connectionIds;
    }
}

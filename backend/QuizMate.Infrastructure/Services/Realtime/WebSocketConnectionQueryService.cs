using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Infrastructure.Services.Realtime
{
    internal sealed class WebSocketConnectionQueryService : IWebSocketConnectionQueryService
    {
        private readonly WebSocketConnectionCache _cache;

        public WebSocketConnectionQueryService(WebSocketConnectionCache cache)
        {
            _cache = cache;
        }

        public Task<IList<string>> GetAsync(int userId) =>
            Task.FromResult(_cache.GetConnections(new[] { userId }));

        public Task<IList<string>> GetAsync(int userId, WebSocketEnum.ActionType hub, string? hubData = null) =>
            Task.FromResult(_cache.GetConnections(new[] { userId }, WebsocketHelper.GetHubKey(hub, hubData)));

        public Task<IList<string>> GetListAsync(ICollection<int> userIds) =>
            Task.FromResult(_cache.GetConnections(userIds));

        public Task<IList<string>> GetListAsync(ICollection<int> userIds, WebSocketEnum.ActionType hub, string? hubData = null) =>
            Task.FromResult(_cache.GetConnections(userIds, WebsocketHelper.GetHubKey(hub, hubData)));
    }
}

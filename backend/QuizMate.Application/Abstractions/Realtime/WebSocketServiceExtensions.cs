using System.Globalization;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Helpers;

namespace QuizMate.Application.Abstractions.Realtime
{
    internal static class WebSocketServiceExtensions
    {
        public static string ToHubData(int resourceId) => resourceId.ToString(CultureInfo.InvariantCulture);

        public static Task SendHubMessageAsync<T>(this IWebSocketService webSocketService
            , IEnumerable<string> connectionIds
            , WebSocketEnum.ActionType hub
            , WebSocketEnum.MessageContentType messageType
            , T payload
            , string? senderId
            , CancellationToken cancellationToken = default) =>
            webSocketService.SendAsync(connectionIds
                , new WebSocketMessage<WebSocketMessageData<T>>
                {
                    Action = hub.ToValue(),
                    Data = new WebSocketMessageData<T>
                    {
                        SenderId = senderId,
                        MessageContentType = messageType,
                        Message = payload,
                    },
                }
                , cancellationToken);
    }
}

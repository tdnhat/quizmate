using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Infrastructure.Services.Realtime
{
    internal static class WebsocketHelper
    {
        /// <summary>The key of a hub subscription, for example QuizSession-42.</summary>
        public static string GetHubKey(WebSocketEnum.ActionType hubType, string? subscriptionData) =>
            $"{hubType}-{subscriptionData ?? "null"}";
    }
}

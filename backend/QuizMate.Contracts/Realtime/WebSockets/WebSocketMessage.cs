using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Contracts.Realtime.WebSockets
{
    /// <summary>
    /// The one shape every realtime message has. The client reads <see cref="Action"/> for the hub and
    /// <see cref="WebSocketMessageData{T}.MessageContentType"/> for what happened.
    /// </summary>
    public class WebSocketMessage<T>
    {
        /// <summary>The hub, as <see cref="WebSocketEnum.ActionType"/>'s string value (for example QuizSessionHub).</summary>
        public string Action { get; set; } = string.Empty;

        public T Data { get; set; } = default!;
    }

    public class WebSocketMessageData<T>
    {
        /// <summary>The connection of the request that caused the message, so that client can recognise its own change.</summary>
        public string? SenderId { get; set; }

        public WebSocketEnum.MessageContentType MessageContentType { get; set; }

        /// <summary>The message content; its type depends on the hub and <see cref="MessageContentType"/>.</summary>
        public T Message { get; set; } = default!;
    }
}

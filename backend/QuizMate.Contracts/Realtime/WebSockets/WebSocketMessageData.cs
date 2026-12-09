using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Contracts.Realtime.WebSockets
{
    public class WebSocketMessageData<T>
    {
        /// <summary>The originating connection ID, used by clients to recognise their own updates.</summary>
        public string? SenderId { get; set; }

        public WebSocketEnum.MessageContentType MessageContentType { get; set; }

        public T Message { get; set; } = default!;
    }
}

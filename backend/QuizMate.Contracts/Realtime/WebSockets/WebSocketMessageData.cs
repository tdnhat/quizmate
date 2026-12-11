using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Realtime.WebSockets
{
    public class WebSocketMessageData<T>
    {
        public string? SenderId { get; set; }

        public WebSocketEnum.MessageContentType MessageContentType { get; set; }

        public T Message { get; set; } = default!;
    }
}

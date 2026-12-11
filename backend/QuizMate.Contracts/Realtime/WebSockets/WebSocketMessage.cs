using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Realtime.WebSockets
{
    public class WebSocketMessage<T>
    {
        public string Action { get; set; } = string.Empty;

        public T Data { get; set; } = default!;
    }
}

using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Realtime.WebSockets
{
    public class WebSocketMessage<T>
    {
        /// <summary>The hub name on the wire, such as <c>QuizSessionHub</c>.</summary>
        public string Action { get; set; } = string.Empty;

        public T Data { get; set; } = default!;
    }
}

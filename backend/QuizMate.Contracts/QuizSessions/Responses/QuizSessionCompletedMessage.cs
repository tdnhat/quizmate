namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionCompletedMessage
    {
        public int SessionId { get; set; }
        public string State { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public QuizSessionResultResponse Results { get; set; } = new();
    }
}

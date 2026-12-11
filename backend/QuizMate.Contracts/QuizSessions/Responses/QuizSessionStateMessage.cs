namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionStateMessage
    {
        public int SessionId { get; set; }
        public string State { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
    }
}

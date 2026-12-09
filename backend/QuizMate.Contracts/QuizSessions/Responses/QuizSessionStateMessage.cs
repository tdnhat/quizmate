namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>State is <c>Active</c> when the session starts or <c>BetweenQuestions</c> after a question.</summary>
    public class QuizSessionStateMessage
    {
        public int SessionId { get; set; }
        public string State { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
    }
}

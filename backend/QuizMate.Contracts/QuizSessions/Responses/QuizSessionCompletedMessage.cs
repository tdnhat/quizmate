namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>State is <c>ShowingResults</c> after the last question or <c>Ended</c> when the host ends the session.</summary>
    public class QuizSessionCompletedMessage
    {
        public int SessionId { get; set; }
        public string State { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public QuizSessionResultResponse Results { get; set; } = new();
    }
}

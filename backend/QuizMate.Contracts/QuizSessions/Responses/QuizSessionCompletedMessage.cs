namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>
    /// Message of QuizSessionCompleted (no more questions, <see cref="State"/> ShowingResults) and QuizSessionEnded
    /// (the host ended it, <see cref="State"/> Ended), with the final standings.
    /// </summary>
    public class QuizSessionCompletedMessage
    {
        public int SessionId { get; set; }
        public string State { get; set; } = string.Empty;
        public string QuizTitle { get; set; } = string.Empty;
        public QuizSessionResultResponse Results { get; set; } = new();
    }
}

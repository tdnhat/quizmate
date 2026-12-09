namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Message of QuizSessionScoreUpdated, sent to the whole session.</summary>
    public class QuizSessionScoreUpdatedMessage
    {
        public int UserId { get; set; }
        public int Score { get; set; }
        public int LastPoints { get; set; }
        public int? TimeTaken { get; set; }
    }
}

namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Message of QuizSessionParticipantLeft.</summary>
    public class QuizSessionParticipantLeftMessage
    {
        public int UserId { get; set; }
        public string? Username { get; set; }
        public DateTime? LeftAt { get; set; }
    }
}

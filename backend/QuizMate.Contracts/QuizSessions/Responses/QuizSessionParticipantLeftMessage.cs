namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionParticipantLeftMessage
    {
        public int UserId { get; set; }
        public string? Username { get; set; }
        public DateTime? LeftAt { get; set; }
    }
}

namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionParticipantLeftMessage
    {
        public int ParticipantId { get; set; }
        public int UserId { get; set; }
        public string? Username { get; set; }
        public bool IsGuest { get; set; }
        public DateTime? LeftAt { get; set; }
    }
}

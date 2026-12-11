namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionParticipantJoinedMessage
    {
        public int ParticipantId { get; set; }
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public decimal Score { get; set; }
        public bool IsActive { get; set; }
        public bool IsGuest { get; set; }
        public DateTime JoinedAt { get; set; }
    }
}

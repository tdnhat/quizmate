namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionParticipantJoinedMessage
    {
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public int Score { get; set; }
        public bool IsActive { get; set; }
        public DateTime JoinedAt { get; set; }
    }
}

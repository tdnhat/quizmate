namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Message of QuizSessionParticipantJoined, and the participant in the join response.</summary>
    public class QuizSessionParticipantJoinedMessage
    {
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public int Score { get; set; }
        public bool IsActive { get; set; }
        public DateTime JoinedAt { get; set; }
    }
}

namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class SessionParticipantResponse
    {
        public int UserId { get; set; }
        public string? Username { get; set; }
        public int Score { get; set; }
        public DateTime JoinedAt { get; set; }
    }
}

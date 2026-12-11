namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class SessionParticipantResponse
    {
        public int ParticipantId { get; set; }
        public int UserId { get; set; }
        public string? Username { get; set; }
        public decimal Score { get; set; }
        public bool IsGuest { get; set; }
        public DateTime JoinedAt { get; set; }
    }
}

namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionParticipantResultResponse
    {
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public int Score { get; set; }
        public bool IsActive { get; set; }
        public int Rank { get; set; }
    }
}

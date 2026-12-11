namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionScoreUpdatedMessage
    {
        public int ParticipantId { get; set; }
        public int UserId { get; set; }
        public decimal Score { get; set; }
        public decimal LastPoints { get; set; }
        public int? TimeTaken { get; set; }
    }
}

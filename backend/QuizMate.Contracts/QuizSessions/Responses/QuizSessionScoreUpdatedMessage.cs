namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class QuizSessionScoreUpdatedMessage
    {
        public int ParticipantId { get; set; }
        public int UserId { get; set; }
        public int Score { get; set; }
        public int LastPoints { get; set; }
        public int? TimeTaken { get; set; }
    }
}

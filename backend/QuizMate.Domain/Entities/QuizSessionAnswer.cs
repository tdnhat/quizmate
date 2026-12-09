namespace QuizMate.Domain.Entities
{
    public class QuizSessionAnswer
    {
        public int Id { get; set; }
        public int QuizSessionId { get; set; }
        public int ParticipantId { get; set; }
        public QuizSessionParticipant Participant { get; set; } = null!;
        public int QuestionId { get; set; }
        public Question Question { get; set; } = null!;
        public int AnswerId { get; set; }
        public Answer Answer { get; set; } = null!;
        public bool IsCorrect { get; set; }
        public int PointsEarned { get; set; }
        public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
        public TimeSpan TimeTaken { get; set; }
    }
}
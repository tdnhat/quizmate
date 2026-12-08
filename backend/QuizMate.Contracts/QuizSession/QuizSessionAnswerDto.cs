namespace QuizMate.Contracts.QuizSession
{
    public class QuizSessionAnswerDto
    {
        public int Id { get; set; }
        public int ParticipantId { get; set; }
        public string ParticipantName { get; set; }
        public int QuestionId { get; set; }
        public string QuestionText { get; set; }
        public int AnswerId { get; set; }
        public string AnswerText { get; set; }
        public bool IsCorrect { get; set; }
        public int PointsEarned { get; set; }
        public DateTime SubmittedAt { get; set; }
        public TimeSpan TimeTaken { get; set; }
    }
}
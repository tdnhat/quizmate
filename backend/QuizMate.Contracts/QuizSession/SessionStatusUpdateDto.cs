namespace QuizMate.Contracts.QuizSession
{
    public class SessionStatusUpdateDto
    {
        public int SessionId { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public int CurrentQuestionIndex { get; set; }
    }
}
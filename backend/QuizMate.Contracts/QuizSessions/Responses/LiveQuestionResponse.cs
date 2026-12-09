namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>Answer options omit correctness.</summary>
    public class LiveQuestionResponse
    {
        public int QuestionIndex { get; set; }
        public int QuestionId { get; set; }
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public List<LiveAnswerResponse> Answers { get; set; } = [];
    }
}

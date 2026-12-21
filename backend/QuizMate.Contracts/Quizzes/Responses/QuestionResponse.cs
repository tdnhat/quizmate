namespace QuizMate.Contracts.Quizzes.Responses
{
    public class QuestionResponse
    {
        public int Id { get; set; }
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public int? TopicId { get; set; }
        public string CognitiveLevel { get; set; } = string.Empty;
        public string ContentFormat { get; set; } = string.Empty;
        public int Points { get; set; }
        public int? TimeLimitSeconds { get; set; }
        public string? ImageUrl { get; set; }
        public string? AudioUrl { get; set; }
        public string? Explanation { get; set; }
        public string? GradingConfig { get; set; }
        public string? OutlineTitle { get; set; }
        public string? SectionName { get; set; }
        public List<AnswerResponse> Answers { get; set; } = [];
    }
}

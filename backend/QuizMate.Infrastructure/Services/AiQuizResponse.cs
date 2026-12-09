namespace QuizMate.Infrastructure.Services
{
    public class AiQuizResponse
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Difficulty { get; set; } = string.Empty;
        public string CategoryId { get; set; } = string.Empty;
        public int TimeMinutes { get; set; }
        public List<AiQuestion> Questions { get; set; } = [];
        public int PassingScore { get; set; }
        public List<string> Tags { get; set; } = [];
    }

    public class AiQuestion
    {
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public int Points { get; set; }
        public List<AiAnswer> Answers { get; set; } = [];
        public string? Explanation { get; set; }
        public string? ImageUrl { get; set; }
    }

    public class AiAnswer
    {
        public string Text { get; set; } = string.Empty;
        public bool IsCorrect { get; set; }
        public string? Explanation { get; set; }
    }
}

namespace QuizMate.Contracts.Quizzes.Responses
{
    public class AnswerResponse
    {
        public int Id { get; set; }
        public string Text { get; set; } = string.Empty;
        public string? MatchText { get; set; }
        public int? OrderIndex { get; set; }
        public bool IsCorrect { get; set; }
        public string Explanation { get; set; } = string.Empty;
    }
}

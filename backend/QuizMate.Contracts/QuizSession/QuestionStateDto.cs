namespace QuizMate.Contracts.QuizSession
{
    public class QuestionStateDto
    {
        public int QuestionIndex { get; set; }
        public int QuestionId { get; set; }
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public List<QuestionAnswerDto> Answers { get; set; } = [];
        public int TimeRemaining { get; set; }
    }

    public class QuestionAnswerDto
    {
        public int Id { get; set; }
        public string Text { get; set; } = string.Empty;
    }
}
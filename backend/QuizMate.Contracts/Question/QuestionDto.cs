using QuizMate.Contracts.Answer;

namespace QuizMate.Contracts.Question
{
    public class QuestionDto
    {
        public int Id { get; set; }
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public int Points { get; set; }
        public string? ImageUrl { get; set; }
        public string? Explanation { get; set; }
        public List<AnswerDto> Answers { get; set; } = new List<AnswerDto>();
    }
}
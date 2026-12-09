
namespace QuizMate.Contracts.Quizzes.Requests
{
    public class CreateQuestionRequest
    {
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public int Points { get; set; } = 1;
        public string? ImageUrl { get; set; } = string.Empty;
        public string? Explanation { get; set; } = string.Empty;
        public List<CreateAnswerRequest> Answers { get; set; } = new List<CreateAnswerRequest>();
    }
}
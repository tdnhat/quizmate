using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public class UpdateQuestionRequest
    {
        [Range(1, int.MaxValue)]
        public int? Id { get; set; }

        [Required]
        public string Text { get; set; } = string.Empty;

        [Required]
        public string QuestionType { get; set; } = string.Empty;

        [Range(1, int.MaxValue)]
        public int Points { get; set; } = 1;

        [Range(Question.MinTimeLimitSeconds, Question.MaxTimeLimitSeconds)]
        public int? TimeLimitSeconds { get; set; }
        public string? ImageUrl { get; set; } = string.Empty;
        public string? Explanation { get; set; } = string.Empty;

        [MinLength(Question.MinAnswers)]
        public List<UpdateAnswerRequest> Answers { get; set; } = [];
    }
}

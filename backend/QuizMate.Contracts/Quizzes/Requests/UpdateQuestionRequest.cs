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
        public string QuestionType { get; set; } = "SingleChoice";

        [Range(1, int.MaxValue)]
        public int? TopicId { get; set; }
        public string CognitiveLevel { get; set; } = "Understand";
        public string ContentFormat { get; set; } = "MarkdownLatex";

        [Range(1, int.MaxValue)]
        public int Points { get; set; } = 1;

        [Range(Question.MinTimeLimitSeconds, Question.MaxTimeLimitSeconds)]
        public int? TimeLimitSeconds { get; set; }
        public string? ImageUrl { get; set; } = string.Empty;

        [MaxLength(Question.AudioUrlMaxLength)]
        public string? AudioUrl { get; set; }
        public string? Explanation { get; set; } = string.Empty;
        public string? GradingConfig { get; set; }

        [MinLength(1)]
        public List<UpdateAnswerRequest> Answers { get; set; } = [];
    }
}

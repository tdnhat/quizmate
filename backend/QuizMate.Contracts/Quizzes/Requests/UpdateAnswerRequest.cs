using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public class UpdateAnswerRequest : IAnswerContentRequest
    {
        [Range(1, int.MaxValue)]
        public int? Id { get; set; }

        [Required]
        public string Text { get; set; } = string.Empty;

        [MaxLength(Answer.MatchTextMaxLength)]
        public string? MatchText { get; set; }
        public int? OrderIndex { get; set; }

        [Required]
        public bool IsCorrect { get; set; }
        public string? ImageUrl { get; set; } = string.Empty;
        public string? Explanation { get; set; } = string.Empty;
    }
}

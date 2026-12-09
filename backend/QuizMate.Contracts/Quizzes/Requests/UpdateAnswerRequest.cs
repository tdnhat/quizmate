using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public class UpdateAnswerRequest
    {
        [Range(1, int.MaxValue)]
        public int? Id { get; set; }
        [Required]
        public string Text { get; set; } = string.Empty;
        [Required]
        public bool IsCorrect { get; set; } = false;
        public string? ImageUrl { get; set; } = string.Empty;
        public string? Explanation { get; set; } = string.Empty;
    }
}
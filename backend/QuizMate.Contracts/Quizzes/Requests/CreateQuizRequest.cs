using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public class CreateQuizRequest
    {
        [Required]
        [MaxLength(Quiz.TitleMaxLength)]
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; } = string.Empty;
        [Range(1, int.MaxValue)]
        public int CategoryId { get; set; }
        public string? ThumbnailUrl { get; set; } = string.Empty;
        public int? TimeMinutes { get; set; } = 0;
        [Required]
        public string Difficulty { get; set; } = "Beginner";
        [Range(Quiz.MinPassingScore, Quiz.MaxPassingScore)]
        public int PassingScore { get; set; } = 0;
        public bool IsPublic { get; set; } = true;
        public int AppUserId { get; set; }
        public List<string> Tags { get; set; } = new List<string>();
        public List<CreateQuestionRequest> Questions { get; set; } = new List<CreateQuestionRequest>();
    }
}
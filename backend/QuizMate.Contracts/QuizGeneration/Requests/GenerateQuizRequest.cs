using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizGeneration.Requests
{
    public class GenerateQuizRequest
    {
        [Required]
        [MinLength(3)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Difficulty { get; set; } = "Intermediate"; // Beginner, Intermediate, Advanced

        [Range(1, int.MaxValue)]
        public int CategoryId { get; set; }

        [Range(1, 20)]
        public int NumQuestions { get; set; } = 5;

        public bool IncludeExplanations { get; set; } = true;
    }
} 
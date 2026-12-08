using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizSession
{
    public class CreateQuizSessionRequestDto
    {
        [Required]
        public string QuizId { get; set; }
    }
}
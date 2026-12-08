using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizSession
{
    public class CreateQuizSessionRequestDto
    {
        [Range(1, int.MaxValue)]
        public int QuizId { get; set; }
    }
}
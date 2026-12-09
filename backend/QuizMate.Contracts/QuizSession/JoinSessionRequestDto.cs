using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizSession
{
    public class JoinSessionRequestDto
    {
        [Required]
        [StringLength(6, MinimumLength = 6)]
        public string JoinCode { get; set; } = null!;
    }
}
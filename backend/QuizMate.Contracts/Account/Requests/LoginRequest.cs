using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Account.Requests
{
    public class LoginRequest
    {
        public string? Identifier { get; set; }

        public string? Email { get; set; }

        [Required]
        [MinLength(8)]
        public string Password { get; set; } = null!;
    }
}

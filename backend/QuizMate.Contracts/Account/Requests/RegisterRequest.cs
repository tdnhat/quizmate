using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Account.Requests
{
    public class RegisterRequest
    {
        [Required]
        [MinLength(3)]
        public string Username { get; set; } = null!;

        [Required]
        [EmailAddress]
        public string Email { get; set; } = null!;

        [Required]
        [MinLength(8)]
        public string Password { get; set; } = null!;

        [Required]
        [MinLength(8)]
        [Compare("Password")]
        public string ConfirmPassword { get; set; } = null!;
    }
}

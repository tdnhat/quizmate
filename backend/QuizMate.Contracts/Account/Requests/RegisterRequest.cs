using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;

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

        public List<PersonaType>? Personas { get; set; }

        public PersonaType? DefaultPersona { get; set; }

        [StringLength(AppUser.PreferredLocaleMaxLength)]
        public string? PreferredLocale { get; set; }

        public UpdateStudentProfileRequest? StudentProfile { get; set; }

        public UpdateTeacherProfileRequest? TeacherProfile { get; set; }
    }
}

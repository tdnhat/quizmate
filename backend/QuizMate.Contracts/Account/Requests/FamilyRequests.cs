using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Account.Requests
{
    public sealed class AcceptFamilyInviteRequest
    {
        [Required]
        [StringLength(ParentStudentLink.InviteCodeMaxLength, MinimumLength = 4)]
        public string InviteCode { get; set; } = string.Empty;
    }

    public sealed class CreateManagedChildRequest
    {
        [Required]
        [MinLength(3)]
        public string Username { get; set; } = string.Empty;

        [Required]
        [MinLength(1)]
        [MaxLength(100)]
        public string DisplayName { get; set; } = string.Empty;

        [Required]
        [MinLength(8)]
        public string Password { get; set; } = string.Empty;

        public EducationStage? EducationStage { get; set; }

        [Range(1, int.MaxValue)]
        public int? CurriculumId { get; set; }

        [Range(1, int.MaxValue)]
        public int? GradeId { get; set; }

        [StringLength(StudentProfile.LearningGoalMaxLength)]
        public string? LearningGoal { get; set; }

        [StringLength(AppUser.PreferredLocaleMaxLength)]
        public string? PreferredLocale { get; set; }
    }

    public sealed class ResetManagedChildPasswordRequest
    {
        [Required]
        [MinLength(8)]
        public string NewPassword { get; set; } = string.Empty;
    }

    public sealed class UpgradeManagedChildRequest
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
    }
}

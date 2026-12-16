using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Account.Requests
{
    public sealed class ActivatePersonaRequest
    {
        [Required]
        public PersonaType Persona { get; set; }
    }

    public sealed class SetDefaultPersonaRequest
    {
        [Required]
        public PersonaType Persona { get; set; }
    }

    public sealed class UpdateStudentProfileRequest
    {
        public EducationStage? EducationStage { get; set; }

        [Range(1, int.MaxValue)]
        public int? CurriculumId { get; set; }

        [Range(1, int.MaxValue)]
        public int? GradeId { get; set; }

        [MaxLength(100)]
        public int[]? FavoriteSubjectIds { get; set; }
        public bool? OnboardingDismissed { get; set; }

        [StringLength(StudentProfile.LearningGoalMaxLength)]
        public string? LearningGoal { get; set; }
    }

    public sealed class UpdateTeacherProfileRequest
    {
        [StringLength(TeacherProfile.BioMaxLength)]
        public string? Bio { get; set; }

        [StringLength(TeacherProfile.SpecializationMaxLength)]
        public string? Specialization { get; set; }

        [StringLength(TeacherProfile.OrganizationNameMaxLength)]
        public string? OrganizationName { get; set; }
    }
}

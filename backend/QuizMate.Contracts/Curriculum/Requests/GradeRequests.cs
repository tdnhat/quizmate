using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Curriculum.Requests
{
    public sealed class CreateGradeRequest
    {
        [Range(1, int.MaxValue)]
        public int CurriculumId { get; set; }

        [Required]
        public EducationStage EducationStage { get; set; }

        [Required]
        [StringLength(Grade.CodeMaxLength, MinimumLength = 1)]
        public string Code { get; set; } = string.Empty;

        [Required]
        [StringLength(Grade.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }

    public sealed class UpdateGradeRequest
    {
        [Range(1, int.MaxValue)]
        public int CurriculumId { get; set; }

        [Required]
        public EducationStage EducationStage { get; set; }

        [Required]
        [StringLength(Grade.CodeMaxLength, MinimumLength = 1)]
        public string Code { get; set; } = string.Empty;

        [Required]
        [StringLength(Grade.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }
}

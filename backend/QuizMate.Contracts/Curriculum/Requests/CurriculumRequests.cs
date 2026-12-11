using System.ComponentModel.DataAnnotations;
using CurriculumEntity = QuizMate.Domain.Curriculum.Entities.Curriculum;

namespace QuizMate.Contracts.Curriculum.Requests
{
    public sealed class CreateCurriculumRequest
    {
        [Required]
        [StringLength(CurriculumEntity.CodeMaxLength, MinimumLength = 1)]
        public string Code { get; set; } = string.Empty;

        [Required]
        [StringLength(CurriculumEntity.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(CurriculumEntity.CountryCodeMaxLength)]
        public string? CountryCode { get; set; }

        [StringLength(CurriculumEntity.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }

    public sealed class UpdateCurriculumRequest
    {
        [Required]
        [StringLength(CurriculumEntity.CodeMaxLength, MinimumLength = 1)]
        public string Code { get; set; } = string.Empty;

        [Required]
        [StringLength(CurriculumEntity.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(CurriculumEntity.CountryCodeMaxLength)]
        public string? CountryCode { get; set; }

        [StringLength(CurriculumEntity.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }
}

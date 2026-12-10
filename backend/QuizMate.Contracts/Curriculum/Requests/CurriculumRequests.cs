using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Contracts.Curriculum.Requests
{
    public sealed class CreateCurriculumRequest
    {
        [Required]
        [StringLength(Curriculum.CodeMaxLength, MinimumLength = 1)]
        public string Code { get; set; } = string.Empty;

        [Required]
        [StringLength(Curriculum.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(Curriculum.CountryCodeMaxLength)]
        public string? CountryCode { get; set; }

        [StringLength(Curriculum.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }

    public sealed class UpdateCurriculumRequest
    {
        [Required]
        [StringLength(Curriculum.CodeMaxLength, MinimumLength = 1)]
        public string Code { get; set; } = string.Empty;

        [Required]
        [StringLength(Curriculum.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(Curriculum.CountryCodeMaxLength)]
        public string? CountryCode { get; set; }

        [StringLength(Curriculum.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }
}

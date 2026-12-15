using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Curriculum.Requests
{
    public sealed class CreateSubjectRequest
    {
        [Range(1, int.MaxValue)]
        public int GradeId { get; set; }

        [Required]
        [StringLength(Subject.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(Subject.DescriptionMaxLength)]
        public string? Description { get; set; }

        [StringLength(Subject.IconMaxLength)]
        public string? Icon { get; set; }

        [StringLength(Subject.ColorPresetMaxLength)]
        public string? ColorPreset { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }

    public sealed class UpdateSubjectRequest
    {
        [Range(1, int.MaxValue)]
        public int GradeId { get; set; }

        [Required]
        [StringLength(Subject.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(Subject.DescriptionMaxLength)]
        public string? Description { get; set; }

        [StringLength(Subject.IconMaxLength)]
        public string? Icon { get; set; }

        [StringLength(Subject.ColorPresetMaxLength)]
        public string? ColorPreset { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }

    public sealed class ListSubjectsRequest : PagingRequest
    {
        public bool Discover { get; set; }

        public string? Search { get; set; }

        public int? CurriculumId { get; set; }

        public int? GradeId { get; set; }

        public EducationStage? EducationStage { get; set; }

        public bool? IsFeatured { get; set; }

        public bool? IsActive { get; set; }
    }

    public sealed class ReorderSubjectsRequest
    {
        [Required]
        public List<SubjectOrderItem> Items { get; set; } = [];

        public sealed class SubjectOrderItem
        {
            [Range(1, int.MaxValue)]
            public int SubjectId { get; set; }

            [Range(0, int.MaxValue)]
            public int DisplayOrder { get; set; }
        }
    }
}

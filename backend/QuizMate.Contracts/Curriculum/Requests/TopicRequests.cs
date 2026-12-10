using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Contracts.Curriculum.Requests
{
    public sealed class CreateTopicRequest
    {
        [Range(1, int.MaxValue)]
        public int SubjectId { get; set; }

        [Range(1, int.MaxValue)]
        public int? ParentTopicId { get; set; }

        [Required]
        [StringLength(Topic.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(Topic.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }

    public sealed class UpdateTopicRequest
    {
        [Range(1, int.MaxValue)]
        public int SubjectId { get; set; }

        [Range(1, int.MaxValue)]
        public int? ParentTopicId { get; set; }

        [Required]
        [StringLength(Topic.NameMaxLength, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;

        [StringLength(Topic.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }
}

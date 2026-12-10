using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Categories.Entities;

namespace QuizMate.Contracts.Categories.Requests
{
    public sealed class UpdateCategoryRequest
    {
        [Required]
        [MaxLength(Category.NameMaxLength)]
        public string Name { get; set; } = null!;

        public string? ColorPreset { get; set; }

        public string? Image { get; set; }

        [MaxLength(Category.DescriptionMaxLength)]
        public string? Description { get; set; }

        [Range(1, int.MaxValue)]
        public int? ParentCategoryId { get; set; }

        [MaxLength(Category.IconMaxLength)]
        public string? Icon { get; set; }

        [Range(0, int.MaxValue)]
        public int DisplayOrder { get; set; }
    }
}

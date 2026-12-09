using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Categories.Entities;

namespace QuizMate.Contracts.Categories.Requests
{
    public sealed class UpdateCategoryRequest
    {
        [Required]
        [MaxLength(Category.NameMaxLength)]
        public string Name { get; set; } = null!;
        public string ColorPreset { get; set; } = null!;
        public string Image { get; set; } = null!;

        [MaxLength(Category.DescriptionMaxLength)]
        public string Description { get; set; } = null!;
    }
}

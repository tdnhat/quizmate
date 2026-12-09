using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Categories.Entities;

namespace QuizMate.Contracts.Categories.Requests
{
    public sealed class CreateCategoryRequest
    {
        [Required]
        [MaxLength(Category.NameMaxLength)]
        public string Name { get; set; } = null!;

        [MaxLength(Category.DescriptionMaxLength)]
        public string? Description { get; set; }
        public string? Image { get; set; }
        public string? ColorPreset { get; set; }
    }
}

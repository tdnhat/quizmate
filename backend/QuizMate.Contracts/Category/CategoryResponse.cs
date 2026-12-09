using System.Linq.Expressions;
using CategoryEntity = QuizMate.Domain.Entities.Category;

namespace QuizMate.Contracts.Category
{
    public class CategoryResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string ColorPreset { get; set; } = string.Empty;
        public string Image { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int QuizCount { get; set; }
        public bool IsFeatured { get; set; }
        public DateTime CreatedAt { get; set; }

        private static readonly Expression<Func<CategoryEntity, CategoryResponse>> Selection = category => new CategoryResponse
        {
            Id = category.Id,
            Name = category.Name,
            Slug = category.Slug,
            ColorPreset = category.ColorPreset,
            Image = category.Image ?? string.Empty,
            Description = category.Description ?? string.Empty,
            QuizCount = category.Quizzes.Count(quiz => quiz.IsPublic),
            IsFeatured = category.IsFeatured,
            CreatedAt = category.CreatedAt,
        };

        public static Expression<Func<CategoryEntity, CategoryResponse>> GetSelection() => Selection;
    }
}

using System.Linq.Expressions;
using QuizMate.Domain.Categories.Entities;

namespace QuizMate.Contracts.Categories.Responses
{
    /// <summary>A category as returned by every category read and write.</summary>
    public sealed class CategoryResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string ColorPreset { get; set; } = string.Empty;
        public string Image { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        /// <summary>The number of public quizzes in the category.</summary>
        public int QuizCount { get; set; }
        public bool IsFeatured { get; set; }
        public DateTime CreatedAt { get; set; }

        private static readonly Expression<Func<Category, CategoryResponse>> Selection = category => new CategoryResponse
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

        public static Expression<Func<Category, CategoryResponse>> GetSelection() => Selection;
    }
}

using System.Linq.Expressions;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Entities;

namespace QuizMate.Application.Categories
{
    /// <summary>EF-translatable projections to category responses.</summary>
    public static class CategoryProjections
    {
        public static readonly Expression<Func<Category, CategoryDto>> ToDto = c => new CategoryDto
        {
            Id = c.Id,
            Name = c.Name,
            Slug = c.Slug,
            ColorPreset = c.ColorPreset,
            Image = c.Image ?? string.Empty,
            Description = c.Description ?? string.Empty,
            QuizCount = c.Quizzes.Count(q => q.IsPublic),
            IsFeatured = c.IsFeatured,
            CreatedAt = c.CreatedAt,
        };
    }
}

using System.Linq.Expressions;
using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Categories.Responses
{
    public sealed class CategoryResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string ColorPreset { get; set; } = string.Empty;
        public string Image { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string? Icon { get; set; }
        public int? ParentCategoryId { get; set; }
        public string? ParentCategoryName { get; set; }
        public int DisplayOrder { get; set; }

        /// <summary>Counts only public published quizzes.</summary>
        public int QuizCount { get; set; }

        /// <summary>Total quizzes in the category across all statuses and visibilities.</summary>
        public int TotalQuizCount { get; set; }
        public bool IsFeatured { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }

        private static readonly Expression<Func<Category, CategoryResponse>> Selection = category => new CategoryResponse
        {
            Id = category.Id,
            Name = category.Name,
            Slug = category.Slug,
            ColorPreset = category.ColorPreset,
            Image = category.Image ?? string.Empty,
            Description = category.Description ?? string.Empty,
            Icon = category.Icon,
            ParentCategoryId = category.ParentCategoryId,
            ParentCategoryName = category.ParentCategory != null ? category.ParentCategory.Name : null,
            DisplayOrder = category.DisplayOrder,
            QuizCount = category.Quizzes.Count(quiz => quiz.IsPublic && quiz.Status == QuizStatus.Published),
            TotalQuizCount = category.Quizzes.Count,
            IsFeatured = category.IsFeatured,
            IsActive = category.IsActive,
            CreatedAt = category.CreatedAt,
        };

        public static Expression<Func<Category, CategoryResponse>> GetSelection() => Selection;
    }
}

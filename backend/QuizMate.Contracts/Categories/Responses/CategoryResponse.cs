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

        /// <summary>Total quizzes in the category. Admin management also counts pending draft references.</summary>
        public int TotalQuizCount { get; set; }
        public bool IsFeatured { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<Category, CategoryResponse>> GetSelection(bool includeDraftReferences = false) =>
            category => new CategoryResponse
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
                TotalQuizCount = category.Quizzes.Count + (includeDraftReferences
                    ? category.DraftQuizzes.Count(quiz => quiz.CategoryId != category.Id)
                    : 0),
                IsFeatured = category.IsFeatured,
                IsActive = category.IsActive,
                CreatedAt = category.CreatedAt,
            };
    }
}

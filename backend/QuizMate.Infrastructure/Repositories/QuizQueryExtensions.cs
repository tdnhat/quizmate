using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;

namespace QuizMate.Infrastructure.Repositories
{
    internal static class QuizQueryExtensions
    {
        /// <summary>Applies the filter, sort order and page of <paramref name="filter"/>.</summary>
        public static IQueryable<Quiz> Apply(this IQueryable<Quiz> quizzes, QuizListFilter filter)
        {
            if (!string.IsNullOrEmpty(filter.Search))
            {
                quizzes = quizzes.Where(q => q.Title.Contains(filter.Search) || q.Description!.Contains(filter.Search));
            }
            if (!string.IsNullOrEmpty(filter.CategorySlug))
            {
                quizzes = quizzes.Where(q => q.Category.Slug == filter.CategorySlug);
            }
            if (!string.IsNullOrEmpty(filter.Difficulty))
            {
                quizzes = quizzes.Where(q => q.Difficulty == filter.Difficulty);
            }
            if (filter.Duration != null)
            {
                quizzes = quizzes.Where(q => q.TimeMinutes <= filter.Duration);
            }
            if (filter.IsPublic != null)
            {
                quizzes = quizzes.Where(q => q.IsPublic == filter.IsPublic);
            }

            // Only these lower-case names select a column; anything else (including "createdAt") sorts by creation time.
            quizzes = filter.SortBy?.ToLowerInvariant() switch
            {
                "title" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Title) : quizzes.OrderBy(q => q.Title),
                "rating" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Rating) : quizzes.OrderBy(q => q.Rating),
                "completions" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Completions) : quizzes.OrderBy(q => q.Completions),
                "difficulty" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Difficulty) : quizzes.OrderBy(q => q.Difficulty),
                _ => filter.IsDescending ? quizzes.OrderByDescending(q => q.CreatedAt) : quizzes.OrderBy(q => q.CreatedAt),
            };

            return quizzes.Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize);
        }
    }
}

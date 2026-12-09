using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;

namespace QuizMate.Infrastructure.Repositories
{
    internal static class QuizQueryExtensions
    {
        private static IQueryable<Quiz> ApplyFilters(IQueryable<Quiz> quizzes, QuizListFilter filter)
        {
            var search = filter.Search;
            if (!string.IsNullOrEmpty(search))
            {
                quizzes = quizzes.Where(q => q.Title.Contains(search) ||
                    (q.Description != null && q.Description.Contains(search)));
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

            return quizzes;
        }

        private static IOrderedQueryable<Quiz> ApplySort(IQueryable<Quiz> quizzes, QuizListFilter filter) =>
            filter.SortBy?.ToLowerInvariant() switch
            {
                "title" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Title) : quizzes.OrderBy(q => q.Title),
                "rating" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Rating) : quizzes.OrderBy(q => q.Rating),
                "completions" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Completions) : quizzes.OrderBy(q => q.Completions),
                "difficulty" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Difficulty) : quizzes.OrderBy(q => q.Difficulty),
                "questioncount" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Questions.Count) : quizzes.OrderBy(q => q.Questions.Count),
                _ => filter.IsDescending ? quizzes.OrderByDescending(q => q.CreatedAt) : quizzes.OrderBy(q => q.CreatedAt),
            };

        public static async Task<(List<T> Items, int TotalCount)> ListPageAsync<T>(
            this IQueryable<Quiz> quizzes, QuizListFilter filter, Expression<Func<Quiz, T>> selection,
            CancellationToken cancellationToken)
        {
            var filtered = ApplyFilters(quizzes, filter);
            var totalCount = await filtered.CountAsync(cancellationToken);
            var offset = (filter.Page - 1L) * filter.PageSize;
            if (offset >= totalCount)
            {
                return ([], totalCount);
            }

            var items = await ApplySort(filtered, filter)
                .ThenBy(quiz => quiz.Id)
                .Skip((int)offset)
                .Take(filter.PageSize)
                .Select(selection)
                .ToListAsync(cancellationToken);
            return (items, totalCount);
        }
    }
}

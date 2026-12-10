using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes
{
    internal static class QuizQueryExtensions
    {
        public static QuizListFilter ToFilter(this ListQuizzesRequest query) => new(
            query.Search, query.CategorySlug, query.Duration, query.IsPublic, query.Difficulty,
            query.SortBy, query.IsDescending, query.Page, query.PageSize);

        public static IQueryable<string?> SelectImageUrls(this IQueryable<Quiz> quizzes) =>
            quizzes.Select(quiz => quiz.Thumbnail)
                .Concat(quizzes.SelectMany(quiz => quiz.Questions.Select(question => question.ImageUrl)));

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
                // A name that is not a difficulty matches no quiz, as the string comparison did
                quizzes = EnumValues.TryParse<QuizDifficulty>(filter.Difficulty, out var difficulty)
                    ? quizzes.Where(q => q.Difficulty == difficulty)
                    : quizzes.Where(q => false);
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
                "rating" => filter.IsDescending
                    ? quizzes.OrderByDescending(q => q.Reviews.Average(review => (double?)review.Rating) ?? 0)
                    : quizzes.OrderBy(q => q.Reviews.Average(review => (double?)review.Rating) ?? 0),
                "completions" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Results.Count) : quizzes.OrderBy(q => q.Results.Count),
                "difficulty" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Difficulty) : quizzes.OrderBy(q => q.Difficulty),
                "questioncount" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Questions.Count) : quizzes.OrderBy(q => q.Questions.Count),
                _ => filter.IsDescending ? quizzes.OrderByDescending(q => q.CreatedAt) : quizzes.OrderBy(q => q.CreatedAt),
            };

        public static Task<PagingResult<T>> ListPageAsync<T>(
            this IQueryable<Quiz> quizzes, QuizListFilter filter, Expression<Func<Quiz, T>> selection,
            CancellationToken cancellationToken)
        {
            var filtered = ApplyFilters(quizzes, filter);
            var paging = new PagingRequest { Page = filter.Page, PageSize = filter.PageSize };
            return ApplySort(filtered, filter)
                .ThenBy(quiz => quiz.Id)
                .Select(selection)
                .ToPagingResultAsync(paging, cancellationToken);
        }
    }
}

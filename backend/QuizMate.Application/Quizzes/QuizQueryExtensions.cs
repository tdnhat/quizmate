using System.Linq.Expressions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes
{
    internal static class QuizQueryExtensions
    {
        public static QuizListFilter ToFilter(this ListQuizzesRequest query) => new(
            query.Search,
            query.CategorySlug,
            query.Duration,
            query.IsPublic,
            query.Difficulty,
            query.SortBy,
            query.IsDescending,
            query.Page,
            query.PageSize,
            query.Status,
            query.Tag);

        public static IQueryable<string?> SelectImageUrls(this IQueryable<Quiz> quizzes) =>
            quizzes.Select(quiz => quiz.Thumbnail)
                .Concat(quizzes.SelectMany(quiz => quiz.Questions.Select(question => question.ImageUrl)));

        public static void ApplyDraft(this QuizResponse response, QuizDraft? draft, int? categoryId, string? categoryName)
        {
            if (draft == null || categoryId is not int id)
            {
                return;
            }

            response.HasUnpublishedChanges = true;
            response.Title = draft.Title;
            response.Description = draft.Description;
            response.CategoryId = id;
            response.CategoryName = categoryName ?? "Unknown Category";
            response.Thumbnail = draft.Thumbnail;
            response.TimeMinutes = draft.TimeMinutes;
            response.Difficulty = draft.Difficulty.ToString();
            response.PassingScore = draft.PassingScore;
            response.IsPublic = draft.IsPublic;
            response.Tags = draft.Tags;
            response.QuestionCount = draft.Questions.Count;
            response.Questions = draft.Questions.Select(question => new QuestionResponse
            {
                // Items added to the draft get database IDs at publication.
                Id = question.Id.GetValueOrDefault(),
                Text = question.Text,
                QuestionType = question.QuestionType.ToString(),
                Points = question.Points,
                TimeLimitSeconds = question.TimeLimitSeconds,
                ImageUrl = question.ImageUrl,
                Explanation = question.Explanation,
                Answers = question.Answers.Select(answer => new AnswerResponse
                {
                    Id = answer.Id.GetValueOrDefault(),
                    Text = answer.Text,
                    IsCorrect = answer.IsCorrect,
                    Explanation = answer.Explanation ?? string.Empty,
                }).ToList(),
            }).ToList();
        }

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
                quizzes = quizzes.Where(q => q.Category.Slug == filter.CategorySlug && q.Category.IsActive);
            }
            if (!string.IsNullOrEmpty(filter.Difficulty))
            {
                // A name that is not a difficulty matches no quiz, as the string comparison did
                quizzes = EnumValues.TryParse<QuizDifficulty>(filter.Difficulty, out var difficulty)
                    ? quizzes.Where(q => q.Difficulty == difficulty)
                    : quizzes.Where(q => false);
            }
            if (!string.IsNullOrEmpty(filter.Status))
            {
                quizzes = EnumValues.TryParse<QuizStatus>(filter.Status, out var status)
                    ? quizzes.Where(q => q.Status == status)
                    : quizzes.Where(q => false);
            }
            if (!string.IsNullOrWhiteSpace(filter.Tag))
            {
                var tag = filter.Tag.Trim();
                quizzes = quizzes.Where(q => q.Tags.Contains(tag));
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
                "updatedat" => filter.IsDescending ? quizzes.OrderByDescending(q => q.UpdatedAt ?? q.CreatedAt) : quizzes.OrderBy(q => q.UpdatedAt ?? q.CreatedAt),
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

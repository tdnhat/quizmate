using System.Linq.Expressions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes
{
    internal static class QuizQueryExtensions
    {
        public static QuizListFilter ToFilter(this ListQuizzesRequest query) => new(
            query.Search,
            query.EducationStage,
            query.CurriculumId,
            query.GradeId,
            query.SubjectId,
            query.SubjectSlug,
            query.TopicId,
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

        /// <summary>
        /// Filters on versioned content: the draft, or the current published copy when <paramref name="published"/> is set.
        /// Lifecycle filters (status, visibility) always read the authoring quiz.
        /// </summary>
        private static IQueryable<Quiz> ApplyFilters(IQueryable<Quiz> quizzes, QuizListFilter filter, bool published)
        {
            var search = filter.Search;
            if (!string.IsNullOrEmpty(search))
            {
                quizzes = quizzes.WhereContent(published, q => q.Title.Contains(search) ||
                    (q.Description != null && q.Description.Contains(search)));
            }
            if (filter.EducationStage.HasValue)
            {
                var stage = filter.EducationStage.Value;
                quizzes = quizzes.WhereContent(published, q => q.EducationStage == stage);
            }
            if (filter.CurriculumId.HasValue)
            {
                var curriculumId = filter.CurriculumId.Value;
                quizzes = quizzes.WhereContent(published, q => q.CurriculumId == curriculumId);
            }
            if (filter.GradeId.HasValue)
            {
                var gradeId = filter.GradeId.Value;
                quizzes = quizzes.WhereContent(published, q => q.GradeId == gradeId);
            }
            if (filter.SubjectId.HasValue)
            {
                var subjectId = filter.SubjectId.Value;
                quizzes = quizzes.WhereContent(published, q => q.SubjectId == subjectId && q.Subject.IsActive);
            }
            if (!string.IsNullOrEmpty(filter.SubjectSlug))
            {
                var subjectSlug = filter.SubjectSlug;
                quizzes = quizzes.WhereContent(published, q => q.Subject.Slug == subjectSlug && q.Subject.IsActive);
            }
            if (filter.TopicId.HasValue)
            {
                var topicId = filter.TopicId.Value;
                quizzes = quizzes.WhereContent(published, q => q.PrimaryTopicId == topicId
                    || q.Questions.Any(question => question.TopicId == topicId));
            }
            if (!string.IsNullOrEmpty(filter.Difficulty))
            {
                // A name that is not a difficulty matches no quiz, as the string comparison did
                quizzes = EnumValues.TryParse<QuizDifficulty>(filter.Difficulty, out var difficulty)
                    ? quizzes.WhereContent(published, q => q.Difficulty == difficulty)
                    : quizzes.Where(q => false);
            }
            if (!string.IsNullOrEmpty(filter.Status))
            {
                quizzes = EnumValues.TryParse<QuizStatus>(filter.Status, out var status) && status != QuizStatus.PublishedCopy
                    ? quizzes.Where(q => q.Status == status)
                    : quizzes.Where(q => false);
            }
            if (!string.IsNullOrWhiteSpace(filter.Tag))
            {
                var tag = filter.Tag.Trim();
                quizzes = quizzes.WhereContent(published, q => q.Tags.Contains(tag));
            }
            if (filter.Duration != null)
            {
                var duration = filter.Duration;
                quizzes = quizzes.WhereContent(published, q => q.TimeMinutes <= duration);
            }
            if (filter.IsPublic != null)
            {
                quizzes = quizzes.Where(q => q.IsPublic == filter.IsPublic);
            }

            return quizzes;
        }

        private static IOrderedQueryable<Quiz> ApplySort(IQueryable<Quiz> quizzes, QuizListFilter filter, bool published) =>
            filter.SortBy?.ToLowerInvariant() switch
            {
                "title" => quizzes.OrderByContent(published, q => q.Title, filter.IsDescending),
                "rating" => filter.IsDescending
                    ? quizzes.OrderByDescending(q => q.Reviews.Average(review => (double?)review.Rating) ?? 0)
                    : quizzes.OrderBy(q => q.Reviews.Average(review => (double?)review.Rating) ?? 0),
                "completions" => filter.IsDescending ? quizzes.OrderByDescending(q => q.Results.Count) : quizzes.OrderBy(q => q.Results.Count),
                "difficulty" => quizzes.OrderByContent(published, q => q.Difficulty, filter.IsDescending),
                "questioncount" => quizzes.OrderByContent(published, q => q.Questions.Count, filter.IsDescending),
                "updatedat" => filter.IsDescending ? quizzes.OrderByDescending(q => q.UpdatedAt ?? q.CreatedAt) : quizzes.OrderBy(q => q.UpdatedAt ?? q.CreatedAt),
                _ => filter.IsDescending ? quizzes.OrderByDescending(q => q.CreatedAt) : quizzes.OrderBy(q => q.CreatedAt),
            };

        /// <summary>Pages authoring quizzes. Set <paramref name="published"/> only on quizzes that have a published copy.</summary>
        public static Task<PagingResult<T>> ListPageAsync<T>(
            this IQueryable<Quiz> quizzes, QuizListFilter filter, Expression<Func<Quiz, T>> selection,
            CancellationToken cancellationToken, bool published = false)
        {
            var filtered = ApplyFilters(quizzes, filter, published);
            var paging = new PagingRequest { Page = filter.Page, PageSize = filter.PageSize };
            return ApplySort(filtered, filter, published)
                .ThenBy(quiz => quiz.Id)
                .Select(selection)
                .ToPagingResultAsync(paging, cancellationToken);
        }

        private static IQueryable<Quiz> WhereContent(this IQueryable<Quiz> quizzes
            , bool published
            , Expression<Func<Quiz, bool>> predicate) =>
            quizzes.Where(OnContent(published, predicate));

        private static IOrderedQueryable<Quiz> OrderByContent<TKey>(this IQueryable<Quiz> quizzes
            , bool published
            , Expression<Func<Quiz, TKey>> key
            , bool descending)
        {
            var contentKey = OnContent(published, key);
            return descending ? quizzes.OrderByDescending(contentKey) : quizzes.OrderBy(contentKey);
        }

        // Rebinds a lambda over content to the authoring quiz; EF inlines the invocation in SQL.
        private static Expression<Func<Quiz, TResult>> OnContent<TResult>(bool published, Expression<Func<Quiz, TResult>> lambda)
        {
            if (!published)
            {
                return lambda;
            }

            var quiz = Expression.Parameter(typeof(Quiz), "quiz");
            var copy = Expression.Property(quiz, nameof(Quiz.PublishedCopy));
            return Expression.Lambda<Func<Quiz, TResult>>(Expression.Invoke(lambda, copy), quiz);
        }
    }
}

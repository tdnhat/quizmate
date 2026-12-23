using System.Linq.Expressions;
using QuizMate.Application.Common;
using QuizMate.Application.Curriculum;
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
            query.Tag,
            query.PracticeOnly);

        public static IQueryable<string?> SelectImageUrls(this IQueryable<Quiz> quizzes) =>
            quizzes.Select(quiz => quiz.Thumbnail)
                .Concat(quizzes.SelectMany(quiz => quiz.Questions.Select(question => question.ImageUrl)));

        private static IQueryable<Quiz> ApplyFilters(IQueryable<Quiz> quizzes, QuizListFilter filter, bool published)
        {
            if (filter.PracticeOnly)
            {
                quizzes = quizzes.WhereContent(published, quiz => quiz.ExamSettings == null);
            }
            var search = filter.Search;
            if (!string.IsNullOrEmpty(search))
            {
                var (name, alternative) = SubjectSearch.Resolve(search);
                quizzes = quizzes.WhereContent(published, quiz => quiz.Title.Contains(search)
                    || (quiz.Description != null && quiz.Description.Contains(search))
                    || (quiz.Subject != null && (quiz.Subject.Name.Contains(search)
                        || quiz.Subject.Name == name || quiz.Subject.Name.StartsWith(name + " - ")
                        || (alternative != null && (quiz.Subject.Name == alternative
                            || quiz.Subject.Name.StartsWith(alternative + " - "))))));
            }
            if (filter.EducationStage.HasValue)
            {
                var stage = filter.EducationStage.Value;
                quizzes = quizzes.WhereContent(published, quiz => quiz.EducationStage == stage);
            }
            if (filter.CurriculumId.HasValue)
            {
                var curriculumId = filter.CurriculumId.Value;
                quizzes = quizzes.WhereContent(published, quiz => quiz.CurriculumId == curriculumId);
            }
            if (filter.GradeId.HasValue)
            {
                var gradeId = filter.GradeId.Value;
                quizzes = quizzes.WhereContent(published, quiz => quiz.GradeId == gradeId);
            }
            if (filter.SubjectId.HasValue)
            {
                var subjectId = filter.SubjectId.Value;
                quizzes = quizzes.WhereContent(published, quiz => quiz.SubjectId == subjectId && quiz.Subject.IsActive);
            }
            if (!string.IsNullOrEmpty(filter.SubjectSlug))
            {
                var subjectSlug = filter.SubjectSlug;
                quizzes = quizzes.WhereContent(published, quiz => quiz.Subject.Slug == subjectSlug && quiz.Subject.IsActive);
            }
            if (filter.TopicId.HasValue)
            {
                var topicId = filter.TopicId.Value;
                quizzes = quizzes.WhereContent(published, quiz => quiz.PrimaryTopicId == topicId
                    || quiz.Questions.Any(question => question.TopicId == topicId));
            }
            if (!string.IsNullOrEmpty(filter.Difficulty))
            {
                // A name that is not a difficulty matches no quiz, as the string comparison did
                quizzes = EnumValues.TryParse<QuizDifficulty>(filter.Difficulty, out var difficulty)
                    ? quizzes.WhereContent(published, quiz => quiz.Difficulty == difficulty)
                    : quizzes.Where(quiz => false);
            }
            if (!string.IsNullOrEmpty(filter.Status))
            {
                quizzes = EnumValues.TryParse<QuizStatus>(filter.Status, out var status) && status != QuizStatus.PublishedCopy
                    ? quizzes.Where(quiz => quiz.Status == status)
                    : quizzes.Where(quiz => false);
            }
            if (!string.IsNullOrWhiteSpace(filter.Tag))
            {
                var tag = filter.Tag.Trim();
                quizzes = quizzes.WhereContent(published, quiz => quiz.Tags.Contains(tag));
            }
            if (filter.Duration != null)
            {
                var duration = filter.Duration;
                quizzes = quizzes.WhereContent(published, quiz => quiz.TimeMinutes <= duration);
            }
            if (filter.IsPublic != null)
            {
                quizzes = quizzes.Where(quiz => quiz.IsPublic == filter.IsPublic);
            }

            return quizzes;
        }

        private static IOrderedQueryable<Quiz> ApplySort(IQueryable<Quiz> quizzes, QuizListFilter filter, bool published) =>
            filter.SortBy?.ToLowerInvariant() switch
            {
                "title" => quizzes.OrderByContent(published, quiz => quiz.Title, filter.IsDescending),
                "rating" => filter.IsDescending
                    ? quizzes.OrderByDescending(quiz => quiz.Reviews.Average(review => (double?)review.Rating) ?? 0)
                    : quizzes.OrderBy(quiz => quiz.Reviews.Average(review => (double?)review.Rating) ?? 0),
                "completions" => filter.IsDescending
                    ? quizzes.OrderByDescending(quiz => quiz.Results.Count(result => result.RetryOfResultId == null))
                    : quizzes.OrderBy(quiz => quiz.Results.Count(result => result.RetryOfResultId == null)),
                "difficulty" => quizzes.OrderByContent(published, quiz => quiz.Difficulty, filter.IsDescending),
                "questioncount" => quizzes.OrderByContent(published, quiz => quiz.Questions.Count, filter.IsDescending),
                "updatedat" => filter.IsDescending ? quizzes.OrderByDescending(quiz => quiz.UpdatedAt ?? quiz.CreatedAt) : quizzes.OrderBy(quiz => quiz.UpdatedAt ?? quiz.CreatedAt),
                _ => filter.IsDescending ? quizzes.OrderByDescending(quiz => quiz.CreatedAt) : quizzes.OrderBy(quiz => quiz.CreatedAt),
            };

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

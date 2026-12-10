using System.Linq.Expressions;
using QuizMate.Contracts.Account.Responses;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quizzes.Responses
{
    public sealed class TakeQuizResponse : QuizSummaryResponse
    {
        public List<TakeQuizQuestionResponse> Questions { get; init; } = [];

        private static readonly Expression<Func<QuizEntity, QuizEntity, TakeQuizResponse>> ContentSelection =
            (quiz, content) => new TakeQuizResponse
            {
                Id = quiz.Id,
                Title = content.Title,
                Slug = quiz.Slug,
                Description = content.Description,
                CreatedAt = quiz.CreatedAt,
                UpdatedAt = quiz.UpdatedAt,
                PublishedAt = quiz.PublishedOn,
                Thumbnail = content.Thumbnail,
                TimeMinutes = content.TimeMinutes,
                PublishedId = quiz.PublishedId,
                QuestionCount = content.Questions.Count,
                Difficulty = content.Difficulty.ToString(),
                PassingScore = content.PassingScore,
                IsPublic = quiz.IsPublic,
                Status = quiz.Status.ToString(),
                Rating = quiz.Reviews.Average(review => (double?)review.Rating) ?? 0,
                Completions = quiz.Results.Count,
                CategoryId = content.CategoryId,
                CategoryName = content.Category != null ? content.Category.Name : "Unknown Category",
                AppUser = new UserResponse
                {
                    Id = quiz.AppUser.Id,
                    Email = quiz.AppUser.Email,
                    UserName = quiz.AppUser.UserName,
                    DisplayName = quiz.AppUser.DisplayName,
                    AvatarUrl = quiz.AppUser.AvatarUrl,
                    PhoneNumber = quiz.AppUser.PhoneNumber,
                    Role = "",
                    CreatedAt = quiz.AppUser.CreatedAt,
                    Token = "",
                },
                Tags = content.Tags,
                Questions = content.Questions
                    .OrderBy(question => question.Index)
                    .Select(question => new TakeQuizQuestionResponse(
                        question.Id,
                        question.Text,
                        question.QuestionType.ToString(),
                        question.Points,
                        question.TimeLimitSeconds,
                        question.ImageUrl,
                        question.Answers.OrderBy(answer => answer.Index)
                            .Select(answer => new TakeQuizAnswerResponse(answer.Id, answer.Text))
                            .ToList()))
                    .ToList(),
            };

        private static readonly Expression<Func<QuizEntity, TakeQuizResponse>> PublishedSelection =
            QuizContentSelection.ForPublished(ContentSelection);

        private static readonly Expression<Func<QuizEntity, TakeQuizResponse>> DraftSelection =
            QuizContentSelection.ForDraft(ContentSelection);

        /// <summary>The current published copy that players take. Use it only on published quizzes.</summary>
        public new static Expression<Func<QuizEntity, TakeQuizResponse>> GetSelection() => PublishedSelection;

        /// <summary>The draft when <paramref name="published"/> is false, for an owner previewing an unpublished quiz.</summary>
        public new static Expression<Func<QuizEntity, TakeQuizResponse>> GetSelection(bool published) =>
            published ? PublishedSelection : DraftSelection;
    }

    public sealed record TakeQuizQuestionResponse(
        int Id,
        string Text,
        string QuestionType,
        int Points,
        int? TimeLimitSeconds,
        string? ImageUrl,
        List<TakeQuizAnswerResponse> Answers);

    public sealed record TakeQuizAnswerResponse(int Id, string Text);
}

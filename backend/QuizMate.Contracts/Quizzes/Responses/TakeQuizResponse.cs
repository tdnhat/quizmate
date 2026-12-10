using System.Linq.Expressions;
using QuizMate.Contracts.Account.Responses;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quizzes.Responses
{
    public sealed class TakeQuizResponse : QuizSummaryResponse
    {
        public List<TakeQuizQuestionResponse> Questions { get; init; } = [];

        private static readonly Expression<Func<QuizEntity, TakeQuizResponse>> Selection = quiz => new TakeQuizResponse
        {
            Id = quiz.Id,
            Title = quiz.Title,
            Slug = quiz.Slug,
            Description = quiz.Description,
            CreatedAt = quiz.CreatedAt,
            UpdatedAt = quiz.UpdatedAt,
            PublishedAt = quiz.PublishedAt,
            Thumbnail = quiz.Thumbnail,
            TimeMinutes = quiz.TimeMinutes,
            QuestionCount = quiz.Questions.Count,
            Difficulty = quiz.Difficulty.ToString(),
            PassingScore = quiz.PassingScore,
            IsPublic = quiz.IsPublic,
            Status = quiz.Status.ToString(),
            Rating = quiz.Reviews.Average(review => (double?)review.Rating) ?? 0,
            Completions = quiz.Results.Count,
            CategoryId = quiz.CategoryId,
            CategoryName = quiz.Category != null ? quiz.Category.Name : "Unknown Category",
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
            Tags = quiz.Tags,
            Questions = quiz.Questions.OrderBy(question => question.Index).Select(question => new TakeQuizQuestionResponse(
                question.Id,
                question.Text,
                question.QuestionType.ToString(),
                question.Points,
                question.TimeLimitSeconds,
                question.ImageUrl,
                question.Answers.OrderBy(answer => answer.Index).Select(answer => new TakeQuizAnswerResponse(answer.Id, answer.Text)).ToList()
            )).ToList(),
        };

        public new static Expression<Func<QuizEntity, TakeQuizResponse>> GetSelection() => Selection;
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

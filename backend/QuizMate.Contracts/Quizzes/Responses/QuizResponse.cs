using System.Linq.Expressions;
using System.Text.Json.Serialization;
using QuizMate.Contracts.Account.Responses;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quizzes.Responses
{
    public class QuizResponse
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;

        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public DateTime? PublishedAt { get; set; }
        public string? Thumbnail { get; set; }
        public int? TimeMinutes { get; set; }
        public int QuestionCount { get; set; }
        public string Difficulty { get; set; } = string.Empty;
        public int PassingScore { get; set; }
        public bool IsPublic { get; set; }
        public string Status { get; set; } = string.Empty;
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
        public bool HasUnpublishedChanges { get; set; }
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public uint? DraftVersion { get; set; }

        public double Rating { get; set; }
        public int Completions { get; set; }

        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public UserResponse AppUser { get; set; } = null!;

        public List<string> Tags { get; set; } = [];

        public List<QuestionResponse> Questions { get; set; } = [];

        private static readonly Expression<Func<QuizEntity, QuizResponse>> Selection = quiz => new QuizResponse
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
            Questions = quiz.Questions.OrderBy(question => question.Index).Select(question => new QuestionResponse
            {
                Id = question.Id,
                Text = question.Text,
                QuestionType = question.QuestionType.ToString(),
                Points = question.Points,
                TimeLimitSeconds = question.TimeLimitSeconds,
                ImageUrl = question.ImageUrl,
                Explanation = question.Explanation,
                Answers = question.Answers.OrderBy(answer => answer.Index).Select(answer => new AnswerResponse
                {
                    Id = answer.Id,
                    Text = answer.Text,
                    IsCorrect = answer.IsCorrect,
                    Explanation = answer.Explanation ?? string.Empty,
                }).ToList(),
            }).ToList(),
        };

        public static Expression<Func<QuizEntity, QuizResponse>> GetSelection() => Selection;
    }
}

using System.Linq.Expressions;
using QuizMate.Contracts.Account.Responses;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quizzes.Responses
{
    public class QuizSummaryResponse
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;

        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public DateTime? PublishedAt { get; set; }
        public int? PublishedId { get; init; }
        public string? Thumbnail { get; set; }
        public int? TimeMinutes { get; set; }
        public int QuestionCount { get; set; }
        public string Difficulty { get; set; } = string.Empty;
        public int PassingScore { get; set; }
        public bool IsPublic { get; set; }
        public string Status { get; set; } = string.Empty;
        public double Rating { get; set; }
        public int Completions { get; set; }

        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public UserResponse AppUser { get; set; } = null!;

        public List<string> Tags { get; set; } = [];

        internal static readonly Expression<Func<QuizEntity, QuizEntity, QuizSummaryResponse>> ContentSelection =
            (quiz, content) => new QuizSummaryResponse
            {
                Id = quiz.Id,
                Title = content.Title,
                Slug = quiz.Slug,
                Description = content.Description,
                CreatedAt = quiz.CreatedAt,
                UpdatedAt = quiz.UpdatedAt,
                PublishedAt = quiz.PublishedOn,
                PublishedId = quiz.PublishedId,
                Thumbnail = content.Thumbnail,
                TimeMinutes = content.TimeMinutes,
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
            };

        private static readonly Expression<Func<QuizEntity, QuizSummaryResponse>> DraftSelection =
            QuizContentSelection.ForDraft(ContentSelection);

        private static readonly Expression<Func<QuizEntity, QuizSummaryResponse>> PublishedSelection =
            QuizContentSelection.ForPublished(ContentSelection);

        /// <summary>The draft content, for the owner's library and admin management.</summary>
        public static Expression<Func<QuizEntity, QuizSummaryResponse>> GetSelection() => DraftSelection;

        /// <summary>The current published copy when <paramref name="published"/> is set; use it only on published quizzes.</summary>
        public static Expression<Func<QuizEntity, QuizSummaryResponse>> GetSelection(bool published) =>
            published ? PublishedSelection : DraftSelection;
    }
}

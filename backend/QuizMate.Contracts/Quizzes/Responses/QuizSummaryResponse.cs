using System.Linq.Expressions;
using QuizMate.Contracts.Account.Responses;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quizzes.Responses
{
    public class QuizSummaryResponse
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public DateTime? PublishedAt { get; set; }
        public int? PublishedId { get; init; }
        [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingDefault)]
        public bool HasUnpublishedChanges { get; init; }
        public string? Thumbnail { get; set; }
        public int? TimeMinutes { get; set; }
        public int QuestionCount { get; set; }
        public string Difficulty { get; set; } = string.Empty;
        public int PassingScore { get; set; }
        public bool IsPublic { get; set; }
        public string Status { get; set; } = string.Empty;
        public double Rating { get; set; }
        public int Completions { get; set; }

        public string EducationStage { get; set; } = string.Empty;
        public int? CurriculumId { get; set; }
        public int? GradeId { get; set; }
        public string? GradeName { get; set; }
        public int SubjectId { get; set; }
        public string SubjectName { get; set; } = string.Empty;
        public string SubjectSlug { get; set; } = string.Empty;
        public int? PrimaryTopicId { get; set; }
        public string? PrimaryTopicName { get; set; }
        public UserResponse Owner { get; set; } = null!;

        public List<string> Tags { get; set; } = [];

        internal static readonly Expression<Func<QuizEntity, QuizEntity, QuizSummaryResponse>> ContentSelection =
            (quiz, content) => new QuizSummaryResponse
            {
                Id = quiz.Id,
                Title = content.Title,
                Description = content.Description,
                CreatedAt = quiz.CreatedAt,
                UpdatedAt = quiz.UpdatedAt,
                PublishedAt = quiz.PublishedOn,
                PublishedId = quiz.PublishedId,
                HasUnpublishedChanges = content.HasUnpublishedChanges,
                Thumbnail = content.Thumbnail,
                TimeMinutes = content.TimeMinutes,
                QuestionCount = content.Questions.Count,
                Difficulty = content.Difficulty.ToString(),
                PassingScore = content.PassingScore,
                IsPublic = quiz.IsPublic,
                Status = quiz.Status.ToString(),
                Rating = quiz.Reviews.Average(review => (double?)review.Rating) ?? 0,
                Completions = quiz.Results.Count(result => result.RetryOfResultId == null),
                EducationStage = content.EducationStage.ToString(),
                CurriculumId = content.CurriculumId,
                GradeId = content.GradeId,
                GradeName = content.Subject != null ? content.Subject.Grade.Name : null,
                SubjectId = content.SubjectId,
                SubjectName = content.Subject != null ? content.Subject.Name : string.Empty,
                SubjectSlug = content.Subject != null ? content.Subject.Slug : string.Empty,
                PrimaryTopicId = content.PrimaryTopicId,
                PrimaryTopicName = content.PrimaryTopic != null ? content.PrimaryTopic.Name : null,
                Owner = new UserResponse
                {
                    Id = quiz.Owner.Id,
                    Email = quiz.Owner.Email,
                    UserName = quiz.Owner.UserName,
                    DisplayName = quiz.Owner.DisplayName,
                    AvatarUrl = quiz.Owner.AvatarUrl,
                    PhoneNumber = quiz.Owner.PhoneNumber,
                    Role = "",
                    CreatedAt = quiz.Owner.CreatedAt,
                    Token = "",
                },
                Tags = content.Tags,
            };

        private static readonly Expression<Func<QuizEntity, QuizSummaryResponse>> DraftSelection =
            QuizContentSelection.ForDraft(ContentSelection);

        private static readonly Expression<Func<QuizEntity, QuizSummaryResponse>> PublishedSelection =
            QuizContentSelection.ForPublished(ContentSelection);

        public static Expression<Func<QuizEntity, QuizSummaryResponse>> GetSelection() => DraftSelection;

        public static Expression<Func<QuizEntity, QuizSummaryResponse>> GetSelection(bool published) =>
            published ? PublishedSelection : DraftSelection;
    }
}

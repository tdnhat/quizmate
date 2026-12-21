using System.Linq.Expressions;
using System.Text.Json.Serialization;
using QuizMate.Contracts.Account.Responses;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quizzes.Responses
{
    public class QuizResponse
    {
        public QuizMate.Domain.Quizzes.Entities.ExamSettings? ExamSettings { get; set; }
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public DateTime? PublishedAt { get; set; }
        public int? PublishedId { get; set; }
        public string? Thumbnail { get; set; }
        public int? TimeMinutes { get; set; }
        public int QuestionCount { get; set; }
        public string Difficulty { get; set; } = string.Empty;
        public int PassingScore { get; set; }
        public bool IsPublic { get; set; }
        public string Status { get; set; } = string.Empty;
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
        public uint DraftVersion { get; set; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
        public bool HasUnpublishedChanges { get; set; }

        public double Rating { get; set; }
        public int Completions { get; set; }

        public string EducationStage { get; set; } = string.Empty;
        public int? CurriculumId { get; set; }
        public int? GradeId { get; set; }
        public int SubjectId { get; set; }
        public string SubjectName { get; set; } = string.Empty;
        public string SubjectSlug { get; set; } = string.Empty;
        public int? PrimaryTopicId { get; set; }
        public string? PrimaryTopicName { get; set; }
        public UserResponse Owner { get; set; } = null!;

        public List<string> Tags { get; set; } = [];

        public List<QuestionResponse> Questions { get; set; } = [];

        internal static readonly Expression<Func<QuizEntity, QuizEntity, uint, QuizResponse>> ContentSelection =
            (quiz, content, draftVersion) => new QuizResponse
            {
                Id = quiz.Id,
                Title = content.Title,
                Description = content.Description,
                CreatedAt = quiz.CreatedAt,
                UpdatedAt = quiz.UpdatedAt,
                PublishedAt = content.PublishedOn,
                PublishedId = content.Id == quiz.Id ? quiz.PublishedId : content.Id,
                Thumbnail = content.Thumbnail,
                TimeMinutes = content.TimeMinutes,
                QuestionCount = content.Questions.Count,
                Difficulty = content.Difficulty.ToString(),
                PassingScore = content.PassingScore,
                ExamSettings = content.ExamSettings,
                IsPublic = quiz.IsPublic,
                Status = quiz.Status.ToString(),
                DraftVersion = draftVersion,
                HasUnpublishedChanges = quiz.HasUnpublishedChanges,
                Rating = quiz.Reviews.Average(review => (double?)review.Rating) ?? 0,
                Completions = quiz.Results.Count(result => result.RetryOfResultId == null),
                EducationStage = content.EducationStage.ToString(),
                CurriculumId = content.CurriculumId,
                GradeId = content.GradeId,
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
                Questions = content.Questions
                    .OrderBy(question => question.Index)
                    .Select(question => new QuestionResponse
                    {
                        Id = question.Id,
                        Text = question.Text,
                        QuestionType = question.QuestionType.ToString(),
                        TopicId = question.TopicId,
                        CognitiveLevel = question.CognitiveLevel.ToString(),
                        ContentFormat = question.ContentFormat.ToString(),
                        Points = question.Points,
                        TimeLimitSeconds = question.TimeLimitSeconds,
                        ImageUrl = question.ImageUrl,
                        AudioUrl = question.AudioUrl,
                        Explanation = question.Explanation,
                        GradingConfig = question.GradingConfig,
                        OutlineTitle = question.OutlineTitle,
                        SectionName = question.SectionName,
                        Answers = question.Answers.OrderBy(answer => answer.Index).Select(answer => new AnswerResponse
                        {
                            Id = answer.Id,
                            Text = answer.Text,
                            MatchText = answer.MatchText,
                            OrderIndex = answer.OrderIndex,
                            IsCorrect = answer.IsCorrect,
                            Explanation = answer.Explanation ?? string.Empty,
                        }).ToList(),
                    }).ToList(),
            };

        private static readonly Expression<Func<QuizEntity, QuizResponse>> DraftSelection =
            CreateDraftSelection();

        private static Expression<Func<QuizEntity, QuizResponse>> CreateDraftSelection()
        {
            var quiz = Expression.Parameter(typeof(QuizEntity), "quiz");
            var version = Expression.Property(quiz, nameof(QuizEntity.Version));
            return Expression.Lambda<Func<QuizEntity, QuizResponse>>(
                Expression.Invoke(ContentSelection, quiz, quiz, version), quiz);
        }

        public static Expression<Func<QuizEntity, QuizResponse>> GetSelection() => DraftSelection;
    }
}

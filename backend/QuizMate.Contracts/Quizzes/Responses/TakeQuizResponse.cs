using System.Linq.Expressions;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Enums;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quizzes.Responses
{
    public sealed class TakeQuizResponse : QuizSummaryResponse
    {
        public QuizMate.Domain.Quizzes.Entities.ExamSettings? ExamSettings { get; set; }
        public string? AccessBlock { get; set; }
        public List<TakeQuizQuestionResponse> Questions { get; init; } = [];

        private static readonly Expression<Func<QuizEntity, QuizEntity, TakeQuizResponse>> TakeContentSelection =
            (quiz, content) => new TakeQuizResponse
            {
                Id = quiz.Id,
                Title = content.Title,
                Description = content.Description,
                CreatedAt = quiz.CreatedAt,
                UpdatedAt = quiz.UpdatedAt,
                PublishedAt = content.PublishedOn,
                Thumbnail = content.Thumbnail,
                TimeMinutes = content.TimeMinutes,
                PublishedId = content.Id == quiz.Id ? quiz.PublishedId : content.Id,
                QuestionCount = content.Questions.Count,
                Difficulty = content.Difficulty.ToString(),
                PassingScore = content.PassingScore,
                ExamSettings = content.ExamSettings,
                IsPublic = quiz.IsPublic,
                Status = quiz.Status.ToString(),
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
                    .Select(question => new TakeQuizQuestionResponse(
                        question.Id,
                        question.Text,
                        question.QuestionType.ToString(),
                        question.ContentFormat.ToString(),
                        question.Points,
                        question.TimeLimitSeconds,
                        question.ImageUrl,
                        question.AudioUrl,
                        // A fill-in-the-blank question's answer rows are its accepted answers, so the taker gets none.
                        question.QuestionType == QuestionType.FillInTheBlank
                            ? new List<TakeQuizAnswerResponse>()
                            : question.Answers.OrderBy(answer => answer.Index)
                                .Select(answer => new TakeQuizAnswerResponse(answer.Id, answer.Text))
                                .ToList(),
                        question.QuestionType == QuestionType.Matching
                            ? question.Answers
                                .Where(answer => answer.MatchText != null)
                                .OrderBy(answer => answer.MatchText)
                                .Select(answer => answer.MatchText!)
                                .ToList()
                            : new List<string>(),
                        question.QuestionType == QuestionType.FillInTheBlank &&
                            QuizMate.Domain.Quizzes.Entities.Question.UsesCodeInput(question.GradingConfig)))
                    .ToList(),
            };

        private static readonly Expression<Func<QuizEntity, TakeQuizResponse>> PublishedSelection =
            QuizContentSelection.ForPublished(TakeContentSelection);

        private static readonly Expression<Func<QuizEntity, TakeQuizResponse>> DraftSelection =
            QuizContentSelection.ForDraft(TakeContentSelection);

        public static Expression<Func<Assignment, TakeQuizResponse>> AssignmentSelection { get; } =
            CreateAssignmentSelection();

        private static Expression<Func<Assignment, TakeQuizResponse>> CreateAssignmentSelection()
        {
            var assignment = Expression.Parameter(typeof(Assignment), "assignment");
            var quiz = Expression.Property(assignment, nameof(Assignment.Quiz));
            var publication = Expression.Property(assignment, nameof(Assignment.Publication));
            return Expression.Lambda<Func<Assignment, TakeQuizResponse>>(
                Expression.Invoke(TakeContentSelection, quiz, publication), assignment);
        }

        public new static Expression<Func<QuizEntity, TakeQuizResponse>> GetSelection() => PublishedSelection;

        public new static Expression<Func<QuizEntity, TakeQuizResponse>> GetSelection(bool published) =>
            published ? PublishedSelection : DraftSelection;
    }

    public sealed record TakeQuizQuestionResponse(
        int Id,
        string Text,
        string QuestionType,
        string ContentFormat,
        int Points,
        int? TimeLimitSeconds,
        string? ImageUrl,
        string? AudioUrl,
        List<TakeQuizAnswerResponse> Answers,
        List<string> MatchOptions,
        bool CodeInput = false);

    public sealed record TakeQuizAnswerResponse(int Id, string Text);
}

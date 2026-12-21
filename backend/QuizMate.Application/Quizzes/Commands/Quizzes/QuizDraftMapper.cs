using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Application.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    /// <summary>Turns a create, update or draft-save request into the domain's quiz details and question drafts.</summary>
    internal static class QuizDraftMapper
    {
        public static QuizDetails ToDetails(IQuizContentRequest request) => new(request.Title
            , request.Description
            , request.EducationStage
            , request.CurriculumId
            , request.GradeId
            , request.SubjectId
            , request.PrimaryTopicId
            , request.ThumbnailUrl
            , request.TimeMinutes
            , EnumValues.Parse<QuizDifficulty>(request.Difficulty, "A quiz difficulty")
            , request.PassingScore
            , request.IsPublic
            , request.Tags
            , request.ExamSettings);

        public static List<QuestionDraft> ToDrafts(IQuizContentRequest request) =>
            request.QuestionContents.Select(ToDraft).ToList();

        private static QuestionDraft ToDraft(IQuestionContentRequest question) => new(
            question.Id,
            question.Text ?? string.Empty,
            EnumValues.Parse<QuestionType>(question.QuestionType, "A question type"),
            question.Points,
            question.ImageUrl,
            question.Explanation,
            question.AnswerContents
                .Select(answer => new AnswerDraft(answer.Id
                    , answer.Text ?? string.Empty
                    , answer.IsCorrect
                    , answer.Explanation
                    , answer.MatchText
                    , answer.OrderIndex))
                .ToList(),
            question.TimeLimitSeconds,
            question.TopicId,
            ParseCognitiveLevel(question.CognitiveLevel),
            ParseContentFormat(question.ContentFormat),
            question.AudioUrl,
            question.GradingConfig,
            question.OutlineTitle,
            question.SectionName);

        private static CognitiveLevel ParseCognitiveLevel(string cognitiveLevel) =>
            string.IsNullOrWhiteSpace(cognitiveLevel)
                ? CognitiveLevel.Understand
                : EnumValues.Parse<CognitiveLevel>(cognitiveLevel, "A cognitive level");

        private static ContentFormat ParseContentFormat(string contentFormat) =>
            string.IsNullOrWhiteSpace(contentFormat)
                ? ContentFormat.MarkdownLatex
                : EnumValues.Parse<ContentFormat>(contentFormat, "A content format");
    }
}

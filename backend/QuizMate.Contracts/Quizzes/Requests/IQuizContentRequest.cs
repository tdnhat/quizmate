namespace QuizMate.Contracts.Quizzes.Requests
{
    /// <summary>The quiz details and questions shared by create, update and draft save, so one mapper reads all three.</summary>
    public interface IQuizContentRequest
    {
        string Title { get; }
        string? Description { get; }
        Domain.Enums.EducationStage EducationStage { get; }
        int? CurriculumId { get; }
        int? GradeId { get; }
        int SubjectId { get; }
        int? PrimaryTopicId { get; }
        string? ThumbnailUrl { get; }
        int? TimeMinutes { get; }
        string Difficulty { get; }
        int PassingScore { get; }
        QuizMate.Domain.Quizzes.Entities.ExamSettings? ExamSettings { get; }
        bool IsPublic { get; }
        List<string> Tags { get; }
        IEnumerable<IQuestionContentRequest> QuestionContents { get; }
    }

    public interface IQuestionContentRequest
    {
        /// <summary>Null for a new question.</summary>
        int? Id { get; }
        string? Text { get; }
        string QuestionType { get; }
        int? TopicId { get; }
        string CognitiveLevel { get; }
        string ContentFormat { get; }
        int Points { get; }
        int? TimeLimitSeconds { get; }
        string? ImageUrl { get; }
        string? AudioUrl { get; }
        string? Explanation { get; }
        string? GradingConfig { get; }
        string? OutlineTitle { get; }
        string? SectionName { get; }
        IEnumerable<IAnswerContentRequest> AnswerContents { get; }
    }

    public interface IAnswerContentRequest
    {
        /// <summary>Null for a new answer.</summary>
        int? Id { get; }
        string? Text { get; }
        string? MatchText { get; }
        int? OrderIndex { get; }
        bool IsCorrect { get; }
        string? Explanation { get; }
    }
}

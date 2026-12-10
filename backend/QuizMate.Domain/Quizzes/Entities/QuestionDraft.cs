using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>A null ID adds a new question.</summary>
    public record QuestionDraft(
        int? Id,
        string Text,
        QuestionType QuestionType,
        int Points,
        string? ImageUrl,
        string? Explanation,
        IReadOnlyList<AnswerDraft> Answers,
        int? TimeLimitSeconds = null,
        int? TopicId = null,
        CognitiveLevel CognitiveLevel = CognitiveLevel.Understand,
        ContentFormat ContentFormat = ContentFormat.MarkdownLatex,
        string? AudioUrl = null,
        string? GradingConfig = null);
}

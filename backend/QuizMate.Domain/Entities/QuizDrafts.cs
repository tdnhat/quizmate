namespace QuizMate.Domain.Entities
{
    /// <summary>The editable fields of a quiz.</summary>
    public record QuizDetails(
        string Title,
        string? Description,
        string CategoryId,
        string? Thumbnail,
        int? TimeMinutes,
        string Difficulty,
        int PassingScore,
        bool IsPublic,
        List<string> Tags);

    /// <summary>A question as submitted by the editor. An empty <see cref="Id"/> means a new question.</summary>
    public record QuestionDraft(
        string? Id,
        string Text,
        string QuestionType,
        int Points,
        string? ImageUrl,
        string? Explanation,
        IReadOnlyList<AnswerDraft> Answers);

    /// <summary>An answer as submitted by the editor. An empty <see cref="Id"/> means a new answer.</summary>
    public record AnswerDraft(string? Id, string Text, bool IsCorrect, string? Explanation);
}

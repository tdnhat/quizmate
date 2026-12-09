namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>The editable fields of a quiz.</summary>
    public record QuizDetails(
        string Title,
        string? Description,
        int CategoryId,
        string? Thumbnail,
        int? TimeMinutes,
        string Difficulty,
        int PassingScore,
        bool IsPublic,
        List<string> Tags);

    /// <summary>A question as submitted by the editor. A null <see cref="Id"/> means a new question.</summary>
    public record QuestionDraft(
        int? Id,
        string Text,
        string QuestionType,
        int Points,
        string? ImageUrl,
        string? Explanation,
        IReadOnlyList<AnswerDraft> Answers);

    /// <summary>An answer as submitted by the editor. A null <see cref="Id"/> means a new answer.</summary>
    public record AnswerDraft(int? Id, string Text, bool IsCorrect, string? Explanation);
}

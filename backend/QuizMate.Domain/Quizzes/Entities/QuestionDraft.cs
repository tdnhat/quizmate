namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>A null ID adds a new question.</summary>
    public record QuestionDraft(
        int? Id,
        string Text,
        string QuestionType,
        int Points,
        string? ImageUrl,
        string? Explanation,
        IReadOnlyList<AnswerDraft> Answers);
}

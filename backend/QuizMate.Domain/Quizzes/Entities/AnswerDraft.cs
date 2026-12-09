namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>A null ID adds a new answer.</summary>
    public record AnswerDraft(int? Id, string Text, bool IsCorrect, string? Explanation);
}

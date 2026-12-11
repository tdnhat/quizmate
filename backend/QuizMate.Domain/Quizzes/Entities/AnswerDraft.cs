namespace QuizMate.Domain.Quizzes.Entities
{
    public record AnswerDraft(
        int? Id,
        string Text,
        bool IsCorrect,
        string? Explanation,
        string? MatchText = null,
        int? OrderIndex = null);
}

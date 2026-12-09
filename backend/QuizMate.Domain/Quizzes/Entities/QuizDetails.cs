namespace QuizMate.Domain.Quizzes.Entities
{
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
}

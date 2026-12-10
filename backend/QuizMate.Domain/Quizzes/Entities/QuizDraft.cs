using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Entities
{
    public sealed record QuizDraft(
        string Title,
        string? Description,
        string? Thumbnail,
        int? TimeMinutes,
        QuizDifficulty Difficulty,
        int PassingScore,
        bool IsPublic,
        List<string> Tags,
        IReadOnlyList<QuestionDraft> Questions)
    {
        public QuizDetails GetDetails(int categoryId) =>
            new(Title, Description, categoryId, Thumbnail, TimeMinutes, Difficulty, PassingScore, IsPublic, Tags);
    }
}

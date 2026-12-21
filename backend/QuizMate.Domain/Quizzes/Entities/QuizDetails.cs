using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Entities
{
    public record QuizDetails(
        string Title,
        string? Description,
        EducationStage EducationStage,
        int? CurriculumId,
        int? GradeId,
        int SubjectId,
        int? PrimaryTopicId,
        string? Thumbnail,
        int? TimeMinutes,
        QuizDifficulty Difficulty,
        int PassingScore,
        bool IsPublic,
        List<string> Tags,
        ExamSettings? ExamSettings = null);
}

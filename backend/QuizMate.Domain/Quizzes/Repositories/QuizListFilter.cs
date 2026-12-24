using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Repositories
{
    public record QuizListFilter(
        string? Search = null,
        EducationStage? EducationStage = null,
        int? CurriculumId = null,
        int? GradeId = null,
        int? SubjectId = null,
        string? SubjectSlug = null,
        int? TopicId = null,
        int? Duration = null,
        bool? IsPublic = null,
        string? Difficulty = null,
        string? SortBy = null,
        bool IsDescending = false,
        int Page = 1,
        int PageSize = 10,
        string? Status = null,
        string? Tag = null,
        bool PracticeOnly = false);
}

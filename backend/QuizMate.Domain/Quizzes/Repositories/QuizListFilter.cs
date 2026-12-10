namespace QuizMate.Domain.Quizzes.Repositories
{
    public record QuizListFilter(
        string? Search = null,
        string? CategorySlug = null,
        int? Duration = null,
        bool? IsPublic = null,
        string? Difficulty = null,
        string? SortBy = null,
        bool IsDescending = false,
        int Page = 1,
        int PageSize = 10,
        string? Status = null,
        string? Tag = null);
}

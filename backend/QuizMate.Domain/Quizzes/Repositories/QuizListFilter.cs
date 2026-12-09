namespace QuizMate.Domain.Quizzes.Repositories
{
    /// <summary>Filtering, sorting and paging for quiz lists.</summary>
    /// <param name="SortBy">createdAt, title, rating, completions, difficulty or questionCount (case-insensitive). Defaults to createdAt.</param>
    public record QuizListFilter(
        string? Search = null,
        string? CategorySlug = null,
        int? Duration = null,
        bool? IsPublic = null,
        string? Difficulty = null,
        string? SortBy = null,
        bool IsDescending = false,
        int Page = 1,
        int PageSize = 10);
}

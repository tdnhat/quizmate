namespace QuizMate.Domain.Repositories
{
    /// <summary>Filtering, sorting and paging for quiz lists.</summary>
    /// <param name="SortBy">title, rating, completions or difficulty (case-insensitive); anything else sorts by creation time.</param>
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

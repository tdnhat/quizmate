using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Quiz
{
    public class QuizQueryObject
    {
        public string? Search { get; set; }
        public string? CategorySlug { get; set; }
        public int? Duration { get; set; }
        public bool? IsPublic { get; set; }
        public string? Difficulty { get; set; }

        [Range(1, int.MaxValue)]
        public int Page { get; set; } = 1;

        [Range(1, 100)]
        public int PageSize { get; set; } = 10;

        public bool IsDescending { get; set; }
        public string? SortBy { get; set; } = "createdAt";
    }
}

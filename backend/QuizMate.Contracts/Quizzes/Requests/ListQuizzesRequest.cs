using QuizMate.Contracts.Common;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public class ListQuizzesRequest : PagingRequest
    {
        public string? Search { get; set; }
        public string? CategorySlug { get; set; }
        public int? Duration { get; set; }
        public bool? IsPublic { get; set; }
        public string? Difficulty { get; set; }
        public string? Status { get; set; }
        public string? Tag { get; set; }
        public bool IsDescending { get; set; }
        public string? SortBy { get; set; } = "createdAt";
    }
}

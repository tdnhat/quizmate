namespace QuizMate.Contracts.QuizReviews.Responses
{
    /// <summary>A review as returned by the list and by every review write.</summary>
    public sealed class QuizReviewResponse
    {
        public int Id { get; set; }
        public int QuizId { get; set; }
        public int AuthorId { get; set; }
        public string AuthorDisplayName { get; set; } = string.Empty;
        public string AuthorAvatarUrl { get; set; } = string.Empty;
        public int Rating { get; set; }
        public string? Comment { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}

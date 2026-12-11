using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class QuizReview
    {
        public static QuizReview Submit(int quizId, int authorId, int rating, string? comment, DateTime submittedAt)
        {
            var review = new QuizReview
            {
                QuizId = quizId,
                AuthorId = authorId,
            };
            review.SetCreatedAt(submittedAt);
            review.SetContent(rating, comment);
            return review;
        }

        public void Update(int rating, string? comment, DateTime updatedAt)
        {
            SetContent(rating, comment);
            SetUpdatedAt(updatedAt);
        }

        public bool IsAuthoredBy(int userId) => AuthorId == userId;

        private void SetContent(int rating, string? comment)
        {
            if (rating is < MinRating or > MaxRating)
            {
                throw new BadRequestException($"A rating must be between {MinRating} and {MaxRating}.");
            }

            var normalizedComment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim();
            if (normalizedComment?.Length > CommentMaxLength)
            {
                throw new BadRequestException($"A review comment must not exceed {CommentMaxLength} characters.");
            }

            Rating = rating;
            Comment = normalizedComment;
        }
    }
}

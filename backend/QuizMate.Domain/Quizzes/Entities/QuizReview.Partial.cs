using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.DomainEvents;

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
            review.AddDomainEvent(new QuizReviewChangedDomainEvent(quizId));
            return review;
        }

        /// <summary>Replaces the rating and comment. Only a changed rating affects the quiz's rating.</summary>
        public void Update(int rating, string? comment, DateTime updatedAt)
        {
            var isRatingChanged = rating != Rating;
            SetContent(rating, comment);
            SetUpdatedAt(updatedAt);
            if (isRatingChanged)
            {
                AddDomainEvent(new QuizReviewChangedDomainEvent(QuizId));
            }
        }

        /// <summary>Records the deletion. Remove the review through its repository in the same unit of work.</summary>
        public void Delete() => AddDomainEvent(new QuizReviewChangedDomainEvent(QuizId));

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

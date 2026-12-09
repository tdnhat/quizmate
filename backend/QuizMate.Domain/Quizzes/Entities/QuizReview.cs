using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.DomainEvents;

namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>A user's rating of a quiz, with an optional comment. A user reviews a quiz at most once.</summary>
    public sealed class QuizReview : Entity
    {
        public const int MinRating = 1;
        public const int MaxRating = 5;
        public const int CommentMaxLength = 1000;

        // EF Core materializes entities through this constructor.
        private QuizReview()
        {
        }

        public int QuizId { get; private set; }
        public int AuthorId { get; private set; }
        public int Rating { get; private set; }
        public string? Comment { get; private set; }
        public DateTime CreatedAt { get; private set; }
        public DateTime? UpdatedAt { get; private set; }

        /// <summary>Loaded only by read projections.</summary>
        public AppUser Author { get; private set; } = null!;

        public static QuizReview Submit(int quizId, int authorId, int rating, string? comment, DateTime submittedAt)
        {
            var review = new QuizReview
            {
                QuizId = quizId,
                AuthorId = authorId,
                CreatedAt = submittedAt,
            };
            review.SetContent(rating, comment);
            review.AddDomainEvent(new QuizReviewChangedDomainEvent(quizId));
            return review;
        }

        /// <summary>Replaces the rating and comment. Only a changed rating affects the quiz's rating.</summary>
        public void Update(int rating, string? comment, DateTime updatedAt)
        {
            var isRatingChanged = rating != Rating;
            SetContent(rating, comment);
            UpdatedAt = updatedAt;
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

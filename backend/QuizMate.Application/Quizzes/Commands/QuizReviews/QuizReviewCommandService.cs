using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizReviews.Requests;
using QuizMate.Contracts.QuizReviews.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Quizzes.Commands.QuizReviews
{
    /// <summary>
    /// Review writes. A user may review a quiz they can read, did not create and have completed, once. The author
    /// updates or deletes the review, and an admin may delete any review. Every operation on a quiz the caller
    /// cannot read returns not found.
    /// </summary>
    internal sealed class QuizReviewCommandService(
        IQuizReviewRepository quizReviewRepository,
        IQuizRepository quizRepository,
        IUnitOfWork unitOfWork,
        ICurrentUser currentUser,
        TimeProvider timeProvider) : IFeatureService
    {
        public async Task<QuizReviewResponse> SubmitAsync(int quizId, SubmitQuizReviewRequest request, CancellationToken cancellationToken)
        {
            var authorId = currentUser.Id;
            var reviewedQuiz = await quizRepository.FindByIdAsync(
                    quizId,
                    quiz => new ReviewedQuiz(quiz.AppUserId, quiz.Results.Any(result => result.AppUserId == authorId)),
                    cancellationToken,
                    QuizAccess.CanRead(currentUser))
                ?? throw NotFoundException.For(nameof(Quiz), quizId);

            if (reviewedQuiz.OwnerId == authorId)
            {
                throw new ForbiddenException("You cannot review your own quiz.");
            }
            if (!reviewedQuiz.IsCompletedByAuthor)
            {
                throw new ForbiddenException("Complete the quiz before reviewing it.");
            }
            // The unique index on (quiz, author) also rejects a concurrent duplicate with 409.
            if (await quizReviewRepository.ExistsByAuthorAsync(quizId, authorId, cancellationToken))
            {
                throw new ConflictException("You have already reviewed this quiz.");
            }

            var review = QuizReview.Submit(quizId, authorId, request.Rating, request.Comment, timeProvider.GetUtcNow().UtcDateTime);
            quizReviewRepository.Add(review);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            return await GetResponseAsync(review.Id, cancellationToken);
        }

        public async Task<QuizReviewResponse> UpdateAsync(int quizId, int reviewId, UpdateQuizReviewRequest request, CancellationToken cancellationToken)
        {
            var review = await LoadForChangeAsync(quizId, reviewId, cancellationToken);
            if (!review.IsAuthoredBy(currentUser.Id))
            {
                throw new ForbiddenException("You can only update your own review.");
            }

            review.Update(request.Rating, request.Comment, timeProvider.GetUtcNow().UtcDateTime);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            return await GetResponseAsync(review.Id, cancellationToken);
        }

        public async Task DeleteAsync(int quizId, int reviewId, CancellationToken cancellationToken)
        {
            var review = await LoadForChangeAsync(quizId, reviewId, cancellationToken);
            if (!review.IsAuthoredBy(currentUser.Id) && !currentUser.IsAdmin)
            {
                throw new ForbiddenException("You can only delete your own review.");
            }

            review.Delete();
            quizReviewRepository.Remove(review);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<QuizReview> LoadForChangeAsync(int quizId, int reviewId, CancellationToken cancellationToken)
        {
            await QuizAccess.EnsureReadableAsync(quizRepository, currentUser, quizId, cancellationToken);
            return await quizReviewRepository.FindByQuizAsync(quizId, reviewId, cancellationToken)
                ?? throw NotFoundException.For(nameof(QuizReview), reviewId);
        }

        private Task<QuizReviewResponse> GetResponseAsync(int reviewId, CancellationToken cancellationToken) =>
            quizReviewRepository.GetQuery(review => review.Id == reviewId)
                .Select(QuizReviewProjections.ToResponse)
                .SingleAsync(cancellationToken);

        /// <summary>What the submit rules need to know about the quiz, read in one query.</summary>
        private sealed record ReviewedQuiz(int OwnerId, bool IsCompletedByAuthor);
    }
}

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
    internal sealed class QuizReviewCommandService : IQuizReviewCommandService
    {
        private readonly IQuizReviewRepository _quizReviewRepository;
        private readonly IQuizRepository _quizRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public QuizReviewCommandService(IQuizReviewRepository quizReviewRepository
            , IQuizRepository quizRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _quizReviewRepository = quizReviewRepository;
            _quizRepository = quizRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public async Task<QuizReviewResponse> SubmitAsync(int quizId, SubmitQuizReviewRequest request, CancellationToken cancellationToken)
        {
            var authorId = _currentUser.Id;
            var reviewedQuiz = await GetReadableQuizQuery()
                    .AsNoTracking()
                    .Where(quiz => quiz.Id == quizId)
                    .Select(quiz => new ReviewedQuiz(quiz.AppUserId, quiz.Results.Any(result => result.AppUserId == authorId)))
                    .FirstOrDefaultAsync(cancellationToken)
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
            if (await _quizReviewRepository.ExistsByAuthorAsync(quizId, authorId, cancellationToken))
            {
                throw new ConflictException("You have already reviewed this quiz.");
            }

            var review = QuizReview.Submit(quizId, authorId, request.Rating, request.Comment, _timeProvider.GetUtcNow().UtcDateTime);
            _quizReviewRepository.Add(review);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return await GetResponseAsync(review.Id, cancellationToken);
        }

        public async Task<QuizReviewResponse> UpdateAsync(int quizId, int reviewId, UpdateQuizReviewRequest request, CancellationToken cancellationToken)
        {
            var review = await LoadForChangeAsync(quizId, reviewId, cancellationToken);
            if (!review.IsAuthoredBy(_currentUser.Id))
            {
                throw new ForbiddenException("You can only update your own review.");
            }

            review.Update(request.Rating, request.Comment, _timeProvider.GetUtcNow().UtcDateTime);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return await GetResponseAsync(review.Id, cancellationToken);
        }

        public async Task DeleteAsync(int quizId, int reviewId, CancellationToken cancellationToken)
        {
            var review = await LoadForChangeAsync(quizId, reviewId, cancellationToken);
            if (!review.IsAuthoredBy(_currentUser.Id) && !_currentUser.IsAdmin)
            {
                throw new ForbiddenException("You can only delete your own review.");
            }

            review.Delete();
            _quizReviewRepository.Remove(review);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task<QuizReview> LoadForChangeAsync(int quizId, int reviewId, CancellationToken cancellationToken)
        {
            if (!await GetReadableQuizQuery().AnyAsync(quiz => quiz.Id == quizId, cancellationToken))
            {
                throw NotFoundException.For(nameof(Quiz), quizId);
            }

            return await _quizReviewRepository.FindByQuizAsync(quizId, reviewId, cancellationToken)
                ?? throw NotFoundException.For(nameof(QuizReview), reviewId);
        }

        private IQueryable<Quiz> GetReadableQuizQuery()
        {
            int? viewerId = _currentUser.IsAuthenticated ? _currentUser.Id : null;
            var isAdmin = _currentUser.IsAdmin;
            return _quizRepository.GetQuery(quiz => quiz.IsPublic || quiz.AppUserId == viewerId || isAdmin);
        }

        private Task<QuizReviewResponse> GetResponseAsync(int reviewId, CancellationToken cancellationToken) =>
            _quizReviewRepository.GetQuery(review => review.Id == reviewId)
                .Select(QuizReviewResponse.GetSelection())
                .SingleAsync(cancellationToken);

        /// <summary>What the submit rules need to know about the quiz, read in one query.</summary>
        private sealed record ReviewedQuiz(int OwnerId, bool IsCompletedByAuthor);
    }
}

using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Quizzes.Policies;
using QuizMate.Application.Quizzes.Realtime;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Publishing
{
    internal sealed class QuizPublisher : IQuizPublisher
    {
        private readonly IQuizRepository _quizRepository;
        private readonly ICategoryRepository _categoryRepository;
        private readonly IQuizPublishTrackingRepository _trackingRepository;
        private readonly IQuizPublishRealtimePusher _realtimePusher;
        private readonly IUnitOfWork _unitOfWork;
        private readonly TimeProvider _timeProvider;
        private readonly ILogger<QuizPublisher> _logger;

        public QuizPublisher(IQuizRepository quizRepository
            , ICategoryRepository categoryRepository
            , IQuizPublishTrackingRepository trackingRepository
            , IQuizPublishRealtimePusher realtimePusher
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider
            , ILogger<QuizPublisher> logger)
        {
            _quizRepository = quizRepository;
            _categoryRepository = categoryRepository;
            _trackingRepository = trackingRepository;
            _realtimePusher = realtimePusher;
            _unitOfWork = unitOfWork;
            _timeProvider = timeProvider;
            _logger = logger;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<QuizPublishResponse> RunAsync(int trackingId, bool throwOnFailure, CancellationToken cancellationToken)
        {
            try
            {
                await PublishAsync(trackingId, cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                var expected = exception is BadRequestException or ConflictException or NotFoundException
                    or DbUpdateConcurrencyException;
                if (!expected)
                {
                    _logger.LogError(exception, "Publishing quiz request {TrackingId} failed", trackingId);
                }

                var message = exception switch
                {
                    DbUpdateConcurrencyException => QuizPublishDefaults.StaleDraftMessage,
                    _ when expected => exception.Message,
                    _ => QuizPublishDefaults.UnexpectedFailureMessage,
                };
                await RecordFailureAsync(trackingId, message, cancellationToken);
                var outcome = await NotifyAsync(trackingId, cancellationToken);
                if (throwOnFailure)
                {
                    throw;
                }
                return outcome;
            }

            return await NotifyAsync(trackingId, cancellationToken);
        }

        // One commit: the copy, the quiz's pointer to it, and the tracking outcome.
        private Task PublishAsync(int trackingId, CancellationToken cancellationToken) =>
            _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var tracking = await _trackingRepository.GetAsync(candidate => candidate.Id == trackingId, token)
                    ?? throw new NotFoundException("Publish request not found.");
                if (!tracking.IsInProgress())
                {
                    // A retried job finds the outcome already recorded.
                    return;
                }

                var quiz = await _quizRepository.GetWithQuestionsAsync(tracking.QuizId, token)
                    ?? throw new NotFoundException("Quiz not found.");
                if (quiz.Version != tracking.ExpectedVersion)
                {
                    throw new ConflictException(QuizPublishDefaults.StaleDraftMessage);
                }

                var hasActiveCategory = await _categoryRepository.GetQuery()
                    .AnyAsync(category => category.Id == quiz.CategoryId && category.IsActive, token);
                if (!hasActiveCategory)
                {
                    throw new QuizPublishValidationException(
                        [new QuizPublishError(null, "categoryId", QuizPublishDefaults.InactiveCategoryMessage)]);
                }

                var copy = quiz.Publish(Now);
                await _unitOfWork.SaveChangesAsync(token);

                tracking.Succeed(copy.Id, Now);
                await _unitOfWork.SaveChangesAsync(token);
            }, cancellationToken: cancellationToken);

        private Task RecordFailureAsync(int trackingId, string message, CancellationToken cancellationToken)
        {
            var errorMessage = QuizPublishTracking.ToErrorMessage(message);
            var completedAt = Now;
            return _trackingRepository.GetQuery(tracking => tracking.Id == trackingId
                    && tracking.Status == QuizPublishStatus.InProgress)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(tracking => tracking.Status, QuizPublishStatus.Failed)
                    .SetProperty(tracking => tracking.ErrorMessage, errorMessage)
                    .SetProperty(tracking => tracking.CompletedAt, completedAt), cancellationToken);
        }

        /// <summary>Runs after commit, so the Studio never hears about a publish that rolled back.</summary>
        private async Task<QuizPublishResponse> NotifyAsync(int trackingId, CancellationToken cancellationToken)
        {
            var recipient = await _trackingRepository.GetQuery(tracking => tracking.Id == trackingId)
                .AsNoTracking()
                .Select(tracking => new { tracking.RequestedById, tracking.ConnectionId })
                .FirstOrDefaultAsync(cancellationToken);
            var response = await ReadAsync(trackingId, cancellationToken);
            if (recipient != null)
            {
                await _realtimePusher.PushOutcomeAsync(recipient.RequestedById, recipient.ConnectionId, response, cancellationToken);
            }
            return response;
        }

        private async Task<QuizPublishResponse> ReadAsync(int trackingId, CancellationToken cancellationToken) =>
            await _trackingRepository.GetQuery(tracking => tracking.Id == trackingId)
                    .AsNoTracking()
                    .Select(QuizPublishResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Publish request not found.");
    }
}

using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Quizzes.Jobs;
using QuizMate.Application.Quizzes.Policies;
using QuizMate.Application.Quizzes.Publishing;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.QuizPublishing
{
    internal interface IQuizPublishCommandService : IFeatureService
    {
        Task<QuizPublishResponse> PublishAsync(int quizId, uint? expectedDraftVersion, CancellationToken cancellationToken);
    }

    internal sealed class QuizPublishCommandService : IQuizPublishCommandService
    {
        private readonly IQuizRepository _quizRepo;
        private readonly IQuizPublishTrackingRepository _quizPublishTrackingRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizPublishExecutor _quizPublishExecutor;
        private readonly IQuizPublishValidator _quizPublishValidator;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public QuizPublishCommandService(IQuizRepository quizRepo
            , IQuizPublishTrackingRepository quizPublishTrackingRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizPublishExecutor quizPublishExecutor
            , IQuizPublishValidator quizPublishValidator
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _quizRepo = quizRepo;
            _quizPublishTrackingRepo = quizPublishTrackingRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _quizPublishExecutor = quizPublishExecutor;
            _quizPublishValidator = quizPublishValidator;
            _backgroundJobManager = backgroundJobManager;
        }

        public async Task<QuizPublishResponse> PublishAsync(int quizId
            , uint? expectedDraftVersion
            , CancellationToken cancellationToken)
        {
            var draft = await _quizRepo.FindDraftWithQuestionsAsync(quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(draft);
            if (expectedDraftVersion.HasValue && draft.Version != expectedDraftVersion.Value)
            {
                throw new ConflictException(QuizPublishDefaults.StaleDraftMessage);
            }

            await _quizPublishValidator.EnsurePublishableAsync(draft, cancellationToken);

            var jobs = _backgroundJobManager;
            var (trackingId, accepted) = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                // The filtered unique index guards against a second in-progress publish for this quiz.
                var tracking = QuizPublishTracking.Start(quizId, _currentUser.Id, draft.Version, _currentUser.WsConnectionId);
                _quizPublishTrackingRepo.Add(tracking);
                await _unitOfWork.SaveChangesAsync(token);

                // Another publish may have finished between preflight and acquiring the tracking slot.
                var isCurrentDraft = await _quizRepo.GetQuery()
                    .AnyAsync(quiz => quiz.Id == quizId && quiz.Version == draft.Version, token);
                if (!isCurrentDraft)
                {
                    throw new ConflictException(QuizPublishDefaults.StaleDraftMessage);
                }

                if (jobs == null || draft.Questions.Count <= QuizPublishDefaults.InlineQuestionLimit)
                {
                    return (tracking.Id, (QuizPublishResponse?)null);
                }

                tracking.AttachJob(jobs.Enqueue<PublishQuizJob>(job => job.ExecuteAsync(tracking.Id, CancellationToken.None)));
                await _unitOfWork.SaveChangesAsync(token);

                // Read the accepted state before commit, while the job is still parked.
                var response = await _quizPublishTrackingRepo.GetQuery(candidate => candidate.Id == tracking.Id)
                    .AsNoTracking()
                    .Select(QuizPublishResponse.GetSelection())
                    .FirstAsync(token);
                return (tracking.Id, response);
            }, cancellationToken: cancellationToken);

            // Once tracking is committed, finish an inline publish even if the HTTP client disconnects.
            // The preflight above validated this version in the same request, so the inline run skips that check.
            return accepted ?? await _quizPublishExecutor.RunAsync(trackingId
                , throwOnFailure: true
                , CancellationToken.None
                , revalidate: false);
        }
    }
}

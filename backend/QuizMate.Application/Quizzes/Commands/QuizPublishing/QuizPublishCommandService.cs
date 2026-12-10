using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Quizzes.Jobs;
using QuizMate.Application.Quizzes.Policies;
using QuizMate.Application.Quizzes.Publishing;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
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
        private readonly IQuizRepository _quizRepository;
        private readonly ISubjectRepository _subjectRepository;
        private readonly IQuizPublishTrackingRepository _trackingRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IQuizPublisher _publisher;
        private readonly IBackgroundJobManager? _jobs;

        public QuizPublishCommandService(IQuizRepository quizRepository
            , ISubjectRepository subjectRepository
            , IQuizPublishTrackingRepository trackingRepository
            , IQuizPermissionChecker quizPermissions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , IQuizPublisher publisher
            , IBackgroundJobManager? jobs = null)
        {
            _quizRepository = quizRepository;
            _subjectRepository = subjectRepository;
            _trackingRepository = trackingRepository;
            _quizPermissions = quizPermissions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _publisher = publisher;
            _jobs = jobs;
        }

        public async Task<QuizPublishResponse> PublishAsync(int quizId
            , uint? expectedDraftVersion
            , CancellationToken cancellationToken)
        {
            var draft = await _quizRepository.FindDraftWithQuestionsAsync(quizId, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(draft);
            if (expectedDraftVersion.HasValue && draft.Version != expectedDraftVersion.Value)
            {
                throw new ConflictException(QuizPublishDefaults.StaleDraftMessage);
            }

            var errors = draft.GetPublishErrors().ToList();
            var hasActiveSubject = await _subjectRepository.GetQuery()
                .AnyAsync(subject => subject.Id == draft.SubjectId && subject.IsActive, cancellationToken);
            if (!hasActiveSubject)
            {
                errors.Insert(0, new QuizPublishError(null, "subjectId", QuizPublishDefaults.InactiveSubjectMessage));
            }
            if (errors.Count > 0)
            {
                throw new QuizPublishValidationException(errors);
            }

            var jobs = _jobs;
            var (trackingId, accepted) = await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                // The filtered unique index guards against a second in-progress publish for this quiz.
                var tracking = QuizPublishTracking.Start(quizId, _currentUser.Id, draft.Version, _currentUser.WsConnectionId);
                _trackingRepository.Add(tracking);
                await _unitOfWork.SaveChangesAsync(token);

                // Another publish may have finished between preflight and acquiring the tracking slot.
                var isCurrentDraft = await _quizRepository.GetQuery()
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
                var response = await _trackingRepository.GetQuery(candidate => candidate.Id == tracking.Id)
                    .AsNoTracking()
                    .Select(QuizPublishResponse.GetSelection())
                    .FirstAsync(token);
                return (tracking.Id, response);
            }, cancellationToken: cancellationToken);

            // Once tracking is committed, finish an inline publish even if the HTTP client disconnects.
            return accepted ?? await _publisher.RunAsync(trackingId, throwOnFailure: true, CancellationToken.None);
        }
    }
}

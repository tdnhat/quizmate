using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Assignments.Realtime;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Assignments;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Quizzes.Grading;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Results.Commands.Results
{
    internal sealed class ResultCommandService : IResultCommandService
    {
        private readonly IResultRepository _resultRepo;
        private readonly IResultSubmissionKeyRepository _submissionKeyRepo;
        private readonly IQuizRepository _quizRepo;
        private readonly IAssignmentRealtimePusher _assignmentRealtimePusher;
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IUnrevealedExamProvider _unrevealedExamProvider;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ResultCommandService(IResultRepository resultRepo
            , IResultSubmissionKeyRepository submissionKeyRepo
            , IQuizRepository quizRepo
            , IAssignmentRepository assignmentRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IUnrevealedExamProvider unrevealedExamProvider
            , IAssignmentRealtimePusher assignmentRealtimePusher
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _resultRepo = resultRepo;
            _submissionKeyRepo = submissionKeyRepo;
            _quizRepo = quizRepo;
            _assignmentRepo = assignmentRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _unrevealedExamProvider = unrevealedExamProvider;
            _assignmentRealtimePusher = assignmentRealtimePusher;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public async Task<int> SubmitAsync(SubmitResultRequest request, CancellationToken cancellationToken)
        {
            if (request.ClientSubmissionId == Guid.Empty)
            {
                throw new BadRequestException("Client submission ID must not be empty.");
            }

            if ((request.RetryOfResultId.HasValue
                    && (request.AssignmentId.HasValue || request.ExpectedAttemptCount.HasValue
                        || request.Source is not (ResultSource.Solo or ResultSource.Retry)))
                || (!request.RetryOfResultId.HasValue && request.Source == ResultSource.Retry))
            {
                throw new BadRequestException("Invalid retry request.");
            }

            if (!request.AssignmentId.HasValue && request.Source == ResultSource.Assignment)
            {
                throw new BadRequestException("An assignment result requires an assignment ID.");
            }

            var userId = _currentUser.Id;
            var fingerprint = request.ClientSubmissionId.HasValue
                ? ResultSubmissionFingerprint.Compute(request)
                : null;

            if (request.ClientSubmissionId is Guid existingClientId)
            {
                var existing = await _submissionKeyRepo.FindByUserAndClientIdAsync(userId, existingClientId, cancellationToken);
                if (existing != null)
                {
                    return await ResolveExistingSubmissionAsync(existing, fingerprint!, request.AssignmentId, userId);
                }
            }

            int resultId;
            try
            {
                // The attempt count, idempotency key, and insert share one transaction so concurrent
                // submissions cannot exceed MaxAttempts or commit duplicate results for the same key.
                resultId = await _unitOfWork.ExecuteTransactionAsync(token => SubmitCoreAsync(request, fingerprint, token)
                    , cancellationToken: cancellationToken);
            }
            catch (ConflictException) when (request.ClientSubmissionId is Guid clientSubId)
            {
                var existing = await _submissionKeyRepo.FindByUserAndClientIdAsync(userId, clientSubId, cancellationToken);
                if (existing == null)
                {
                    throw;
                }

                return await ResolveExistingSubmissionAsync(existing, fingerprint!, request.AssignmentId, userId);
            }

            if (request.AssignmentId is int assignmentId)
            {
                await _assignmentRealtimePusher.NotifyAssignmentAsync(assignmentId, submitterId: userId);
            }
            return resultId;
        }

        public async Task<ResultSubmissionStatusResponse> AbortSubmissionAsync(Guid clientSubmissionId, CancellationToken cancellationToken)
        {
            if (clientSubmissionId == Guid.Empty)
            {
                throw new BadRequestException("Client submission ID must not be empty.");
            }

            var userId = _currentUser.Id;
            var existing = await _submissionKeyRepo.FindByUserAndClientIdAsync(userId, clientSubmissionId, cancellationToken);
            if (existing != null)
            {
                return new ResultSubmissionStatusResponse(existing.Status.ToString(), existing.ResultId);
            }

            try
            {
                var now = _timeProvider.GetUtcNow().UtcDateTime;
                await _unitOfWork.ExecuteTransactionAsync(async token =>
                {
                    var key = ResultSubmissionKey.CreateAborted(userId, clientSubmissionId, now);
                    _submissionKeyRepo.Add(key);
                    await _unitOfWork.SaveChangesAsync(token);
                }, cancellationToken: cancellationToken);

                return new ResultSubmissionStatusResponse(SubmissionKeyStatus.Aborted.ToString(), null);
            }
            catch (ConflictException)
            {
                var raced = await _submissionKeyRepo.FindByUserAndClientIdAsync(userId, clientSubmissionId, cancellationToken);
                if (raced == null)
                {
                    throw;
                }

                return new ResultSubmissionStatusResponse(raced.Status.ToString(), raced.ResultId);
            }
        }

        private async Task<int> ResolveExistingSubmissionAsync(
            ResultSubmissionKey existing,
            string fingerprint,
            int? assignmentId,
            int userId)
        {
            if (existing.Status == SubmissionKeyStatus.Aborted)
            {
                throw new ConflictException("This submission key has been cancelled.");
            }

            if (!string.Equals(existing.SubmissionFingerprint, fingerprint, StringComparison.Ordinal))
            {
                throw new ConflictException("This submission key was already used with a different submission payload.");
            }

            if (existing.ResultId is null)
            {
                throw new ConflictException("This submission was already processed, and its result is no longer available.");
            }

            if (assignmentId is int aid)
            {
                await _assignmentRealtimePusher.NotifyAssignmentAsync(aid, submitterId: userId);
            }

            return existing.ResultId.Value;
        }

        private async Task<int> SubmitCoreAsync(SubmitResultRequest request, string? fingerprint, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var source = request.Source;
            int? pinnedPublishedId = null;
            Result? retryOfResult = null;

            if (request.AssignmentId.HasValue)
            {
                var assignment = await _assignmentRepo.GetWithTargetsAsync(request.AssignmentId.Value, cancellationToken)
                    ?? throw new NotFoundException("Assignment not found.");

                if (assignment.QuizId != request.QuizId)
                {
                    throw new BadRequestException("The submitted quiz does not match this assignment.");
                }

                // Access before state, so an outsider cannot learn whether the assignment is open.
                var isMember = await _classroomMemberRepo.IsActiveMemberAsync(assignment.ClassroomId, userId, cancellationToken);
                if (!isMember || !assignment.IsTargetedToStudent(userId))
                {
                    throw new ForbiddenException("You are not assigned to this assignment.");
                }

                assignment.EnsureSubmittable(now);

                if (assignment.MaxAttempts.HasValue || request.ExpectedAttemptCount.HasValue)
                {
                    var attempts = await _resultRepo.LockAndCountByAssignmentAndUserAsync(assignment.Id, userId, cancellationToken);
                    if (request.ExpectedAttemptCount.HasValue && attempts != request.ExpectedAttemptCount.Value)
                    {
                        throw new ConflictException("Your attempt count has changed. Check your latest submission before trying again.");
                    }

                    if (assignment.MaxAttempts.HasValue && attempts >= assignment.MaxAttempts.Value)
                    {
                        throw new ConflictException("You have reached the maximum number of attempts for this assignment.");
                    }
                }

                pinnedPublishedId = assignment.PublishedId;
                source = ResultSource.Assignment;
            }

            var publishedId = pinnedPublishedId;
            if (!publishedId.HasValue)
            {
                var quiz = await _quizPermissionChecker.GetReadableQuery()
                        .Where(candidate => candidate.Id == request.QuizId)
                        .Select(candidate => new { candidate.Id, candidate.PublishedId })
                        .FirstOrDefaultAsync(cancellationToken)
                    ?? throw new NotFoundException("Quiz not found.");

                // A solo attempt would grade the exam's questions before the exam reveals its answers.
                var unrevealedExamQuizIds = await _unrevealedExamProvider.GetQuizIdsAsync(userId, cancellationToken);
                if (unrevealedExamQuizIds.Contains(quiz.Id))
                {
                    throw new ConflictException("This quiz is assigned to you as an exam. Take it from the assignment until the exam's answers are released.");
                }

                if (request.RetryOfResultId is int originalId)
                {
                    retryOfResult = await _resultRepo.GetQuery(result => result.Id == originalId
                            && result.UserId == userId && result.QuizId == quiz.Id && result.Source == ResultSource.Solo)
                        .AsNoTracking()
                        .Include(result => result.ResultAnswers)
                        .FirstOrDefaultAsync(cancellationToken)
                        ?? throw new NotFoundException("Original result not found.");
                    if (request.PublishedId.HasValue && request.PublishedId != retryOfResult.PublishedId)
                    {
                        throw new BadRequestException("The quiz version must match the original result.");
                    }
                    source = ResultSource.Retry;
                }

                // An attempt started before a republish is graded against the copy it was taken from.
                publishedId = retryOfResult?.PublishedId ?? request.PublishedId ?? quiz.PublishedId
                    ?? throw new BadRequestException("Only published quizzes can be submitted.");
            }

            var publication = await _quizRepo.FindPublishedCopyAsync(request.QuizId, publishedId.Value, cancellationToken)
                ?? throw new BadRequestException("The quiz version was not found.");

            if (request.AssignmentId == null && publication.ExamSettings is { } policy)
            {
                if (policy.MaxAttempts is int limit &&
                    await _resultRepo.LockAndCountSoloAsync(publication.Id, userId, cancellationToken) >= limit)
                    throw new ConflictException("The maximum number of attempts has been reached.");
                var submittedAt = _timeProvider.GetUtcNow();
                if (!policy.IsOpen(submittedAt))
                    throw new ConflictException("The exam is not open.");
                if (retryOfResult != null && !policy.RevealAnswers(submittedAt))
                    throw new ConflictException("Answers have not been released.");
            }

            var answers = (request.ResultAnswers ?? [])
                .Select(answer => new SubmittedAnswerInput(
                    answer.QuestionId,
                    answer.AnswerId,
                    answer.SelectedAnswerIds,
                    answer.TextAnswer,
                    answer.MatchingPairs?
                        .Select(pair => new MatchingPairInput(pair.AnswerId, pair.MatchedText))
                        .ToList(),
                    answer.OrderedAnswerIds));

            var result = Result.Submit(request.QuizId
                , publication
                , userId
                , request.TimeTaken
                , answers
                , now
                , source
                , request.AssignmentId
                , retryOfResult);

            _resultRepo.Add(result);
            if (request.ClientSubmissionId is Guid clientSubmissionId)
            {
                var key = ResultSubmissionKey.CreateCommitted(userId, clientSubmissionId, fingerprint!, result, now);
                _submissionKeyRepo.Add(key);
            }
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return result.Id;
        }

        public async Task<UpdateResultFeedbackResponse> UpdateFeedbackAsync(
            int resultId,
            UpdateResultFeedbackRequest request,
            CancellationToken cancellationToken)
        {
            var result = await _resultRepo.GetQuery(r => r.Id == resultId)
                .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException($"Result {resultId} was not found.");

            if (!_currentUser.IsAdmin)
            {
                var teaches = _currentUser.IsInRole(QuizMate.Domain.Constants.RoleNames.Teacher);
                if (!teaches || result.Source != ResultSource.Assignment || !result.AssignmentId.HasValue)
                {
                    throw new ForbiddenException("Only the classroom teacher or an administrator can add feedback to this submission.");
                }

                var callerId = _currentUser.Id;
                var managesAssignment = await _assignmentRepo.GetQuery(a =>
                        a.Id == result.AssignmentId.Value &&
                        a.Classroom.TeacherId == callerId &&
                        a.Classroom.Members.Any(m => m.StudentId == result.UserId && m.Status == ClassroomMemberStatus.Active))
                    .AnyAsync(cancellationToken);

                if (!managesAssignment)
                {
                    throw new ForbiddenException("You do not teach the classroom for this submission.");
                }
            }

            var updatedAt = _timeProvider.GetUtcNow().UtcDateTime;
            result.SetTeacherFeedback(request.Feedback, updatedAt);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return new UpdateResultFeedbackResponse(result.Id, result.TeacherFeedback, result.FeedbackUpdatedAt);
        }
    }
}

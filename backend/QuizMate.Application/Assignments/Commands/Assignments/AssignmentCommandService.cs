using QuizMate.Application.Abstractions.Realtime;
using static QuizMate.Domain.Enums.WebSocketEnum;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Assignments.Realtime;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Classrooms;
using QuizMate.Application.Leaderboards.Jobs;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Assignments.Commands.Assignments
{
    internal sealed class AssignmentCommandService : IAssignmentCommandService
    {
        private readonly IAssignmentRealtimePusher _assignmentRealtimePusher;
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly IAssignmentCreator _assignmentCreator;
        private readonly IQuizRepository _quizRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IAccountRealtimePusher _accountRealtimePusher;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public AssignmentCommandService(IAssignmentRepository assignmentRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , IAssignmentCreator assignmentCreator
            , IQuizRepository quizRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IAccountRealtimePusher accountRealtimePusher
            , IAssignmentRealtimePusher assignmentRealtimePusher
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _assignmentRepo = assignmentRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _assignmentCreator = assignmentCreator;
            _quizRepo = quizRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _accountRealtimePusher = accountRealtimePusher;
            _assignmentRealtimePusher = assignmentRealtimePusher;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
            _backgroundJobManager = backgroundJobManager;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        private Task<bool> HasAttemptsAsync(int assignmentId, CancellationToken cancellationToken) =>
            _assignmentRepo.HasResultsAsync(assignmentId, cancellationToken);

        public async Task<int> CreateAsync(int classroomId
            , CreateAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            await _assignmentCreator.EnsureCanAssignAsync(classroomId, cancellationToken);

            var quiz = await _quizPermissionChecker.GetReadableQuery()
                    .Where(candidate => candidate.Id == request.QuizId)
                    .Select(candidate => new { candidate.Id, candidate.Status, candidate.PublishedId })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

            if (quiz.Status != QuizStatus.Published || quiz.PublishedId is not int publishedId)
            {
                throw new BadRequestException("Only published quizzes can be assigned to a classroom.");
            }

            var assignment = await _assignmentCreator.AddAsync(classroomId
                , publishedId
                , _currentUser.Id
                , request
                , cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _assignmentRealtimePusher.NotifyAssignmentAsync(assignment.Id);
            return assignment.Id;
        }

        public async Task<int> UpdateAsync(int id
            , UpdateAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var assignment = await _assignmentRepo.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissionChecker.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);
            await _assignmentCreator.ValidateTargetsAsync(assignment.ClassroomId
                , request.TargetType
                , request.TargetGroupId
                , request.TargetStudentIds
                , cancellationToken);

            var wasRevealed = assignment.AreAnswersRevealed(Now);
            var previous = await _assignmentRealtimePusher.RecipientsAsync(id, cancellationToken);
            assignment.Update(request.Title
                , request.Instructions
                , request.TargetType
                , request.TargetGroupId
                , request.TargetStudentIds
                , request.Mode
                , request.StartAt
                , request.DueAt
                , request.MaxAttempts
                , request.ShuffleQuestions
                , request.ShuffleAnswers
                , request.ShowCorrectAnswersAfterDue
                , Now
                , await HasAttemptsAsync(assignment.Id, cancellationToken));

            await SaveAndRefreshReleasedScoresAsync(assignment, wasRevealed, cancellationToken);
            await _assignmentRealtimePusher.NotifyAssignmentAsync(assignment.Id, previous);
            return assignment.Id;
        }

        public async Task<int> CloseAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var assignment = await _assignmentRepo.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissionChecker.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);
            var wasRevealed = assignment.AreAnswersRevealed(Now);
            assignment.Close();
            await SaveAndRefreshReleasedScoresAsync(assignment, wasRevealed, cancellationToken);
            await _assignmentRealtimePusher.NotifyAssignmentAsync(assignment.Id);
            return assignment.Id;
        }

        private async Task SaveAndRefreshReleasedScoresAsync(Assignment assignment, bool wasRevealed, CancellationToken cancellationToken)
        {
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            if (!wasRevealed && assignment.AreAnswersRevealed(Now))
            {
                _backgroundJobManager?.Enqueue<UpdateQuizLeaderboardJob>(
                    job => job.RefreshReleasedAsync(assignment.QuizId, CancellationToken.None));
            }
        }

        public async Task<int> ReopenAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var assignment = await _assignmentRepo.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissionChecker.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);
            assignment.Reopen(Now, await HasAttemptsAsync(assignment.Id, cancellationToken));
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _assignmentRealtimePusher.NotifyAssignmentAsync(assignment.Id);
            return assignment.Id;
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var assignment = await _assignmentRepo.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissionChecker.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);
            var previous = await _assignmentRealtimePusher.RecipientsAsync(id, cancellationToken);
            _assignmentRepo.Remove(assignment);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(previous, MessageContentType.AccessChanged);
        }

        private void EnsureTeacherOrAdmin()
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }

            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can manage assignments.");
            }
        }
    }
}

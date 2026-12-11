using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Classrooms;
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
        private readonly IAssignmentRepository _assignmentRepository;
        private readonly IClassroomPermissionChecker _classroomPermissions;
        private readonly IClassroomGroupRepository _groupRepository;
        private readonly IClassroomMemberRepository _memberRepository;
        private readonly IQuizRepository _quizRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public AssignmentCommandService(IAssignmentRepository assignmentRepository
            , IClassroomPermissionChecker classroomPermissions
            , IClassroomGroupRepository groupRepository
            , IClassroomMemberRepository memberRepository
            , IQuizRepository quizRepository
            , IQuizPermissionChecker quizPermissions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _assignmentRepository = assignmentRepository;
            _classroomPermissions = classroomPermissions;
            _groupRepository = groupRepository;
            _memberRepository = memberRepository;
            _quizRepository = quizRepository;
            _quizPermissions = quizPermissions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        private Task<bool> HasAttemptsAsync(int assignmentId, CancellationToken cancellationToken) =>
            _assignmentRepository.GetQuery(assignment => assignment.Id == assignmentId && assignment.Results.Any())
                .AnyAsync(cancellationToken);

        public async Task<int> CreateAsync(int classroomId
            , CreateAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissions.EnsureCanManageAsync(classroomId, cancellationToken);
            if (classroom.IsArchived)
            {
                throw new BadRequestException("Cannot create assignments in an archived classroom.");
            }

            var quiz = await _quizPermissions.GetReadableQuery()
                    .Where(candidate => candidate.Id == request.QuizId)
                    .Select(candidate => new { candidate.Id, candidate.Status, candidate.PublishedId })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

            if (quiz.Status != QuizStatus.Published || quiz.PublishedId is not int publishedId)
            {
                throw new BadRequestException("Only published quizzes can be assigned to a classroom.");
            }

            await ValidateTargetsAsync(classroomId
                , request.TargetType
                , request.TargetGroupId
                , request.TargetStudentIds
                , cancellationToken);

            var assignment = Assignment.Create(classroomId
                , quiz.Id
                , publishedId
                , _currentUser.Id
                , request.Title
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
                , request.ShowCorrectAnswersAfterDue);

            _assignmentRepository.Add(assignment);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return assignment.Id;
        }

        public async Task<int> UpdateAsync(int id
            , UpdateAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var assignment = await _assignmentRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissions.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);
            await ValidateTargetsAsync(assignment.ClassroomId
                , request.TargetType
                , request.TargetGroupId
                , request.TargetStudentIds
                , cancellationToken);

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

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return assignment.Id;
        }

        public async Task<int> CloseAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var assignment = await _assignmentRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissions.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);
            assignment.Close();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return assignment.Id;
        }

        public async Task<int> ReopenAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var assignment = await _assignmentRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissions.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);
            assignment.Reopen(Now, await HasAttemptsAsync(assignment.Id, cancellationToken));
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return assignment.Id;
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var assignment = await _assignmentRepository.FindByIdAsync(id, cancellationToken)
                ?? throw new NotFoundException("Assignment not found.");

            await _classroomPermissions.EnsureCanManageAsync(assignment.ClassroomId, cancellationToken);
            _assignmentRepository.Remove(assignment);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task ValidateTargetsAsync(int classroomId
            , AssignmentTargetType targetType
            , int? targetGroupId
            , IReadOnlyCollection<int> targetStudentIds
            , CancellationToken cancellationToken)
        {
            if (targetType == AssignmentTargetType.Group)
            {
                if (!targetGroupId.HasValue)
                {
                    throw new BadRequestException("A target group ID is required.");
                }

                var existsInClass = await _groupRepository.AnyAsync(
                    group => group.Id == targetGroupId.Value && group.ClassroomId == classroomId,
                    cancellationToken);
                if (!existsInClass)
                {
                    throw new NotFoundException("Target classroom group not found.");
                }
            }
            else if (targetType == AssignmentTargetType.SelectedStudents)
            {
                var distinctIds = targetStudentIds.Where(studentId => studentId > 0).Distinct().ToList();
                if (distinctIds.Count == 0)
                {
                    throw new BadRequestException("At least one student must be selected.");
                }

                var activeCount = await _memberRepository.GetQuery(member => member.ClassroomId == classroomId
                        && member.Status == ClassroomMemberStatus.Active
                        && distinctIds.Contains(member.StudentId))
                    .CountAsync(cancellationToken);

                if (activeCount != distinctIds.Count)
                {
                    throw new BadRequestException("Every targeted student must be an active member of the classroom.");
                }
            }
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

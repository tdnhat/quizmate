using QuizMate.Application.Classrooms;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Domain.Assignments.Entities;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Assignments
{
    internal sealed class AssignmentCreator : IAssignmentCreator
    {
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly IClassroomGroupRepository _classroomGroupRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;

        public AssignmentCreator(IAssignmentRepository assignmentRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , IClassroomGroupRepository classroomGroupRepo
            , IClassroomMemberRepository classroomMemberRepo)
        {
            _assignmentRepo = assignmentRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _classroomGroupRepo = classroomGroupRepo;
            _classroomMemberRepo = classroomMemberRepo;
        }

        public async Task EnsureCanAssignAsync(int classroomId, CancellationToken cancellationToken)
        {
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);
            if (classroom.IsArchived)
            {
                throw new BadRequestException("Cannot create assignments in an archived classroom.");
            }
        }

        public async Task<Assignment> AddAsync(int classroomId
            , int publishedId
            , int ownerId
            , CreateAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            await ValidateTargetsAsync(classroomId
                , request.TargetType
                , request.TargetGroupId
                , request.TargetStudentIds
                , cancellationToken);

            var assignment = Assignment.Create(classroomId
                , request.QuizId
                , publishedId
                , ownerId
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
            _assignmentRepo.Add(assignment);
            return assignment;
        }

        public async Task ValidateTargetsAsync(int classroomId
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

                var existsInClass = await _classroomGroupRepo.ExistsInClassroomAsync(targetGroupId.Value, classroomId, cancellationToken);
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

                var activeCount = await _classroomMemberRepo.CountActiveByClassroomAsync(classroomId
                    , distinctIds
                    , cancellationToken);

                if (activeCount != distinctIds.Count)
                {
                    throw new BadRequestException("Every targeted student must be an active member of the classroom.");
                }
            }
        }
    }
}

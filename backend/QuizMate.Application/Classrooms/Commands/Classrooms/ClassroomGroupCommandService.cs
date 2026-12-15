using QuizMate.Application.Abstractions.Realtime;
using static QuizMate.Domain.Enums.WebSocketEnum;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Classrooms.Commands.Classrooms
{
    internal sealed class ClassroomGroupCommandService : IClassroomGroupCommandService
    {
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IClassroomGroupRepository _classroomGroupRepo;
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly IAccountRealtimePusher _accountRealtimePusher;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public ClassroomGroupCommandService(IClassroomMemberRepository classroomMemberRepo
            , IClassroomGroupRepository classroomGroupRepo
            , IAssignmentRepository assignmentRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , IAccountRealtimePusher accountRealtimePusher
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _classroomMemberRepo = classroomMemberRepo;
            _classroomGroupRepo = classroomGroupRepo;
            _assignmentRepo = assignmentRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _accountRealtimePusher = accountRealtimePusher;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<int> CreateGroupAsync(int classroomId, CreateClassroomGroupRequest request, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);
            await EnsureActiveStudentsAsync(classroomId, request.StudentIds, cancellationToken);

            var group = ClassroomGroup.Create(classroomId, request.Name, request.Description);
            if (request.StudentIds.Count > 0)
            {
                group.SetMembers(request.StudentIds);
            }

            _classroomGroupRepo.Add(group);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return group.Id;
        }

        public async Task<int> UpdateGroupAsync(int classroomId
            , int groupId
            , UpdateClassroomGroupRequest request
            , CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);

            var group = await _classroomGroupRepo.FindInClassroomAsync(groupId, classroomId, cancellationToken)
                ?? throw new NotFoundException("Classroom group not found.");

            group.Update(request.Name, request.Description);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return group.Id;
        }

        public async Task SetGroupMembersAsync(int classroomId
            , int groupId
            , SetClassroomGroupMembersRequest request
            , CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);
            await EnsureActiveStudentsAsync(classroomId, request.StudentIds, cancellationToken);

            var group = await _classroomGroupRepo.GetWithMembersAsync(groupId, cancellationToken);
            if (group == null || group.ClassroomId != classroomId)
            {
                throw new NotFoundException("Classroom group not found.");
            }

            var affected = group.GroupMembers.Select(m => m.StudentId).Union(request.StudentIds).ToArray();
            group.SetMembers(request.StudentIds);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(affected.Append(_currentUser.Id), MessageContentType.AccessChanged);
        }

        public async Task DeleteGroupAsync(int classroomId, int groupId, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);

            var group = await _classroomGroupRepo.FindInClassroomAsync(groupId, classroomId, cancellationToken)
                ?? throw new NotFoundException("Classroom group not found.");

            // The target_group_id foreign key would set the assignment's group to null and leave it targeting nobody.
            if (await _assignmentRepo.GetQuery(assignment => assignment.TargetGroupId == groupId).AnyAsync(cancellationToken))
            {
                throw new ConflictException("This group is the target of an assignment. Change the assignment's target before deleting the group.");
            }

            _classroomGroupRepo.Remove(group);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private async Task EnsureActiveStudentsAsync(int classroomId
            , IReadOnlyCollection<int> studentIds
            , CancellationToken cancellationToken)
        {
            var distinctIds = studentIds.Distinct().ToList();
            if (distinctIds.Count == 0)
            {
                return;
            }

            var activeCount = await _classroomMemberRepo.CountActiveByClassroomAsync(classroomId
                , distinctIds
                , cancellationToken);

            if (activeCount != distinctIds.Count)
            {
                throw new BadRequestException("Every student in a group must be an active member of the classroom.");
            }
        }
    }
}

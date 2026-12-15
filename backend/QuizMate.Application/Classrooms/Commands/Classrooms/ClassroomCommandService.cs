using QuizMate.Application.Abstractions.Realtime;
using static QuizMate.Domain.Enums.WebSocketEnum;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Classrooms.Commands.Classrooms
{
    internal sealed class ClassroomCommandService : IClassroomCommandService
    {
        private const string JoinCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

        private readonly IClassroomRepository _classroomRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IClassroomGroupRepository _classroomGroupRepo;
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly ISubjectRepository _subjectRepo;
        private readonly IAccountRealtimePusher _accountRealtimePusher;
        private readonly IRateLimitService _rateLimitService;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ClassroomCommandService(IClassroomRepository classroomRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IClassroomGroupRepository classroomGroupRepo
            , IAssignmentRepository assignmentRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , ICurriculumRepository curriculumRepo
            , IGradeRepository gradeRepo
            , ISubjectRepository subjectRepo
            , IAccountRealtimePusher accountRealtimePusher
            , IRateLimitService rateLimitService
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _classroomRepo = classroomRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _classroomGroupRepo = classroomGroupRepo;
            _assignmentRepo = assignmentRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _curriculumRepo = curriculumRepo;
            _gradeRepo = gradeRepo;
            _subjectRepo = subjectRepo;
            _accountRealtimePusher = accountRealtimePusher;
            _rateLimitService = rateLimitService;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<int> CreateAsync(CreateClassroomRequest request, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            await ValidateTaxonomyAsync(request.CurriculumId, request.GradeId, request.SubjectId, cancellationToken);

            var joinCode = await GenerateUniqueJoinCodeAsync(cancellationToken);
            var classroom = Classroom.Create(_currentUser.Id
                , request.Name
                , request.Description
                , request.EducationStage
                , request.CurriculumId
                , request.GradeId
                , request.SubjectId
                , joinCode
                , request.RequireApproval);

            _classroomRepo.Add(classroom);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.Id;
        }

        public async Task<int> UpdateAsync(int id, UpdateClassroomRequest request, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            await ValidateTaxonomyAsync(request.CurriculumId, request.GradeId, request.SubjectId, cancellationToken);

            classroom.Update(request.Name
                , request.Description
                , request.EducationStage
                , request.CurriculumId
                , request.GradeId
                , request.SubjectId
                , request.RequireApproval);

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.Id;
        }

        public async Task<string> RegenerateJoinCodeAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            var joinCode = await GenerateUniqueJoinCodeAsync(cancellationToken);
            classroom.RegenerateJoinCode(joinCode);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.JoinCode;
        }

        public async Task<int> ArchiveAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            classroom.Archive();
            var affected = await _classroomMemberRepo.GetActiveStudentIdsAsync(id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(affected.Append(classroom.TeacherId), MessageContentType.AccessChanged);
            return classroom.Id;
        }

        public async Task<int> ReactivateAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            classroom.Reactivate();
            var affected = await _classroomMemberRepo.GetActiveStudentIdsAsync(id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(affected.Append(classroom.TeacherId), MessageContentType.AccessChanged);
            return classroom.Id;
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            var affected = await _classroomMemberRepo.GetActiveStudentIdsAsync(id, cancellationToken);
            _classroomRepo.Remove(classroom);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(affected.Append(classroom.TeacherId), MessageContentType.AccessChanged);
        }

        public async Task<JoinClassroomResponse> JoinByCodeAsync(JoinClassroomRequest request, CancellationToken cancellationToken)
        {
            var studentId = _currentUser.Id;
            // Join codes are short, so attempts are limited per user to stop guessing.
            await _rateLimitService.HitAsync(RateLimitPolicy.CodeRedemption, studentId.ToString(), cancellationToken);
            var classroom = await _classroomRepo.FindByJoinCodeAsync(request.JoinCode, cancellationToken)
                ?? throw new NotFoundException("Classroom not found for this join code.");

            if (classroom.IsArchived)
            {
                throw new BadRequestException("Cannot join an archived classroom.");
            }

            if (classroom.IsOwnedBy(studentId))
            {
                throw new BadRequestException("Teachers cannot join their own classroom as a student.");
            }

            var existing = await _classroomMemberRepo.FindAsync(classroom.Id, studentId, cancellationToken);
            if (existing == null)
            {
                existing = ClassroomMember.Join(classroom.Id, studentId, classroom.RequireApproval, Now);
                _classroomMemberRepo.Add(existing);
            }
            else
            {
                existing.Rejoin(Now);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync([studentId], MessageContentType.AccessChanged);
            return new JoinClassroomResponse
            {
                ClassroomId = classroom.Id,
                ClassroomName = classroom.Name,
                Status = existing.Status.ToString(),
            };
        }

        public async Task ApproveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);

            var member = await _classroomMemberRepo.FindAsync(classroomId, studentId, cancellationToken)
                ?? throw new NotFoundException("Classroom member not found.");

            member.Approve(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync([studentId], MessageContentType.AccessChanged);
        }

        public async Task RemoveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken)
        {
            var isSelfLeave = _currentUser.Id == studentId;
            if (isSelfLeave)
            {
                _ = await _classroomRepo.FindByIdAsync(classroomId, cancellationToken)
                    ?? throw new NotFoundException("Classroom not found.");
            }
            else
            {
                // Matches the read routes: a caller outside the classroom gets 404, a member who does not own it 403.
                var classroom = await _classroomPermissionChecker.EnsureCanAccessAsync(classroomId, cancellationToken);
                _classroomPermissionChecker.EnsureCanManage(classroom);
            }

            var member = await _classroomMemberRepo.FindAsync(classroomId, studentId, cancellationToken)
                ?? throw new NotFoundException("Classroom member not found.");

            member.Remove(Now);
            foreach (var group in await _classroomGroupRepo.ListWithStudentAsync(classroomId, studentId, cancellationToken))
            {
                group.RemoveMember(studentId);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync([studentId], MessageContentType.AccessChanged);
        }

        public async Task<int> CreateGroupAsync(int classroomId, CreateClassroomGroupRequest request, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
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
            EnsureTeacherOrAdmin();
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
            EnsureTeacherOrAdmin();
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
            EnsureTeacherOrAdmin();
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

        private async Task ValidateTaxonomyAsync(int? curriculumId
            , int? gradeId
            , int? subjectId
            , CancellationToken cancellationToken)
        {
            if (curriculumId.HasValue && !await _curriculumRepo.ExistsAsync(curriculumId.Value, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }

            if (gradeId.HasValue && !await _gradeRepo.ExistsAsync(gradeId.Value, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }

            if (subjectId.HasValue && !await _subjectRepo.ExistsAsync(subjectId.Value, cancellationToken))
            {
                throw new NotFoundException("Subject not found.");
            }
        }

        private async Task<string> GenerateUniqueJoinCodeAsync(CancellationToken cancellationToken)
        {
            for (var attempt = 0; attempt < 10; attempt++)
            {
                var candidate = GenerateCode(8);
                if (!await _classroomRepo.JoinCodeExistsAsync(candidate, cancellationToken))
                {
                    return candidate;
                }
            }

            return GenerateCode(10);
        }

        private static string GenerateCode(int length)
        {
            Span<char> chars = stackalloc char[length];
            for (var index = 0; index < length; index++)
            {
                chars[index] = JoinCodeAlphabet[RandomNumberGenerator.GetInt32(JoinCodeAlphabet.Length)];
            }

            return new string(chars);
        }

        private void EnsureTeacherOrAdmin()
        {
            if (!_currentUser.IsAuthenticated)
            {
                throw new UnauthorizedException("Authentication is required.");
            }

            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can manage classrooms.");
            }
        }
    }
}

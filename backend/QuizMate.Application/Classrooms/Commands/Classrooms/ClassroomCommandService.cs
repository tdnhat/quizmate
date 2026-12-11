using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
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

        private readonly IClassroomRepository _classroomRepository;
        private readonly IClassroomMemberRepository _memberRepository;
        private readonly IClassroomGroupRepository _groupRepository;
        private readonly IAssignmentRepository _assignmentRepository;
        private readonly IClassroomPermissionChecker _permissions;
        private readonly ICurriculumRepository _curriculumRepository;
        private readonly IGradeRepository _gradeRepository;
        private readonly ISubjectRepository _subjectRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ClassroomCommandService(IClassroomRepository classroomRepository
            , IClassroomMemberRepository memberRepository
            , IClassroomGroupRepository groupRepository
            , IAssignmentRepository assignmentRepository
            , IClassroomPermissionChecker permissions
            , ICurriculumRepository curriculumRepository
            , IGradeRepository gradeRepository
            , ISubjectRepository subjectRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _classroomRepository = classroomRepository;
            _memberRepository = memberRepository;
            _groupRepository = groupRepository;
            _assignmentRepository = assignmentRepository;
            _permissions = permissions;
            _curriculumRepository = curriculumRepository;
            _gradeRepository = gradeRepository;
            _subjectRepository = subjectRepository;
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

            _classroomRepository.Add(classroom);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.Id;
        }

        public async Task<int> UpdateAsync(int id, UpdateClassroomRequest request, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _permissions.EnsureCanManageAsync(id, cancellationToken);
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
            var classroom = await _permissions.EnsureCanManageAsync(id, cancellationToken);
            var joinCode = await GenerateUniqueJoinCodeAsync(cancellationToken);
            classroom.RegenerateJoinCode(joinCode);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.JoinCode;
        }

        public async Task<int> ArchiveAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _permissions.EnsureCanManageAsync(id, cancellationToken);
            classroom.Archive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.Id;
        }

        public async Task<int> ReactivateAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _permissions.EnsureCanManageAsync(id, cancellationToken);
            classroom.Reactivate();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.Id;
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            var classroom = await _permissions.EnsureCanManageAsync(id, cancellationToken);
            _classroomRepository.Remove(classroom);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task<JoinClassroomResponse> JoinByCodeAsync(JoinClassroomRequest request, CancellationToken cancellationToken)
        {
            var studentId = _currentUser.Id;
            var classroom = await _classroomRepository.FindByJoinCodeAsync(request.JoinCode, cancellationToken)
                ?? throw new NotFoundException("Classroom not found for this join code.");

            if (classroom.IsArchived)
            {
                throw new BadRequestException("Cannot join an archived classroom.");
            }

            if (classroom.IsOwnedBy(studentId))
            {
                throw new BadRequestException("Teachers cannot join their own classroom as a student.");
            }

            var existing = await _memberRepository.FindAsync(classroom.Id, studentId, cancellationToken);
            if (existing == null)
            {
                existing = ClassroomMember.Join(classroom.Id, studentId, classroom.RequireApproval, Now);
                _memberRepository.Add(existing);
            }
            else
            {
                existing.Rejoin(classroom.RequireApproval, Now);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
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
            await _permissions.EnsureCanManageAsync(classroomId, cancellationToken);

            var member = await _memberRepository.FindAsync(classroomId, studentId, cancellationToken)
                ?? throw new NotFoundException("Classroom member not found.");

            member.Approve(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task RemoveMemberAsync(int classroomId, int studentId, CancellationToken cancellationToken)
        {
            var classroom = await _classroomRepository.FindByIdAsync(classroomId, cancellationToken)
                ?? throw new NotFoundException("Classroom not found.");

            var isSelfLeave = _currentUser.Id == studentId;
            if (!isSelfLeave)
            {
                _permissions.EnsureCanManage(classroom);
            }

            var member = await _memberRepository.FindAsync(classroomId, studentId, cancellationToken)
                ?? throw new NotFoundException("Classroom member not found.");

            member.Remove(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task<int> CreateGroupAsync(int classroomId, CreateClassroomGroupRequest request, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            await _permissions.EnsureCanManageAsync(classroomId, cancellationToken);
            await EnsureActiveStudentsAsync(classroomId, request.StudentIds, cancellationToken);

            var group = ClassroomGroup.Create(classroomId, request.Name, request.Description);
            if (request.StudentIds.Count > 0)
            {
                group.SetMembers(request.StudentIds);
            }

            _groupRepository.Add(group);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return group.Id;
        }

        public async Task<int> UpdateGroupAsync(int classroomId
            , int groupId
            , UpdateClassroomGroupRequest request
            , CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            await _permissions.EnsureCanManageAsync(classroomId, cancellationToken);

            var group = await _groupRepository.GetAsync(candidate => candidate.Id == groupId && candidate.ClassroomId == classroomId, cancellationToken)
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
            await _permissions.EnsureCanManageAsync(classroomId, cancellationToken);
            await EnsureActiveStudentsAsync(classroomId, request.StudentIds, cancellationToken);

            var group = await _groupRepository.GetWithMembersAsync(groupId, cancellationToken);
            if (group == null || group.ClassroomId != classroomId)
            {
                throw new NotFoundException("Classroom group not found.");
            }

            group.SetMembers(request.StudentIds);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task DeleteGroupAsync(int classroomId, int groupId, CancellationToken cancellationToken)
        {
            EnsureTeacherOrAdmin();
            await _permissions.EnsureCanManageAsync(classroomId, cancellationToken);

            var group = await _groupRepository.GetAsync(candidate => candidate.Id == groupId && candidate.ClassroomId == classroomId, cancellationToken)
                ?? throw new NotFoundException("Classroom group not found.");

            // The target_group_id foreign key would set the assignment's group to null and leave it targeting nobody.
            if (await _assignmentRepository.GetQuery(assignment => assignment.TargetGroupId == groupId).AnyAsync(cancellationToken))
            {
                throw new ConflictException("This group is the target of an assignment. Change the assignment's target before deleting the group.");
            }

            _groupRepository.Remove(group);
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

            var activeCount = await _memberRepository.GetQuery(member => member.ClassroomId == classroomId
                    && member.Status == ClassroomMemberStatus.Active
                    && distinctIds.Contains(member.StudentId))
                .CountAsync(cancellationToken);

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
            if (curriculumId.HasValue
                && !await _curriculumRepository.AnyAsync(curriculum => curriculum.Id == curriculumId.Value, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }

            if (gradeId.HasValue
                && !await _gradeRepository.AnyAsync(grade => grade.Id == gradeId.Value, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }

            if (subjectId.HasValue
                && !await _subjectRepository.AnyAsync(subject => subject.Id == subjectId.Value, cancellationToken))
            {
                throw new NotFoundException("Subject not found.");
            }
        }

        private async Task<string> GenerateUniqueJoinCodeAsync(CancellationToken cancellationToken)
        {
            for (var attempt = 0; attempt < 10; attempt++)
            {
                var candidate = GenerateCode(8);
                if (!await _classroomRepository.JoinCodeExistsAsync(candidate, cancellationToken))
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

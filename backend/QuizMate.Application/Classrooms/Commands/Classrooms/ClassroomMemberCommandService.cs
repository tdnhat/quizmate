using QuizMate.Application.Abstractions.Realtime;
using static QuizMate.Domain.Enums.WebSocketEnum;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Classrooms.Commands.Classrooms
{
    internal sealed class ClassroomMemberCommandService : IClassroomMemberCommandService
    {
        private readonly IClassroomRepository _classroomRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IClassroomGroupRepository _classroomGroupRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly IAccountRealtimePusher _accountRealtimePusher;
        private readonly IRateLimitService _rateLimitService;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ClassroomMemberCommandService(IClassroomRepository classroomRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IClassroomGroupRepository classroomGroupRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , IAccountRealtimePusher accountRealtimePusher
            , IRateLimitService rateLimitService
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _classroomRepo = classroomRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _classroomGroupRepo = classroomGroupRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _accountRealtimePusher = accountRealtimePusher;
            _rateLimitService = rateLimitService;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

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
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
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
    }
}

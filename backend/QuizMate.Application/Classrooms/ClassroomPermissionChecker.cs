using QuizMate.Application.Abstractions;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Classrooms
{
    internal sealed class ClassroomPermissionChecker : IClassroomPermissionChecker
    {
        private readonly IClassroomRepository _classroomRepository;
        private readonly IClassroomMemberRepository _memberRepository;
        private readonly ICurrentUser _currentUser;

        public ClassroomPermissionChecker(IClassroomRepository classroomRepository
            , IClassroomMemberRepository memberRepository
            , ICurrentUser currentUser)
        {
            _classroomRepository = classroomRepository;
            _memberRepository = memberRepository;
            _currentUser = currentUser;
        }

        public void EnsureCanManage(Classroom classroom)
        {
            if (_currentUser.IsAdmin || classroom.IsOwnedBy(_currentUser.Id))
            {
                return;
            }

            throw new ForbiddenException("Only the classroom teacher or an administrator can perform this action.");
        }

        public async Task<Classroom> EnsureCanManageAsync(int classroomId, CancellationToken cancellationToken)
        {
            var classroom = await _classroomRepository.FindByIdAsync(classroomId, cancellationToken)
                ?? throw new NotFoundException("Classroom not found.");
            EnsureCanManage(classroom);
            return classroom;
        }

        public async Task<Classroom> EnsureCanAccessAsync(int classroomId, CancellationToken cancellationToken)
        {
            var classroom = await _classroomRepository.FindByIdAsync(classroomId, cancellationToken)
                ?? throw new NotFoundException("Classroom not found.");

            if (_currentUser.IsAdmin || classroom.IsOwnedBy(_currentUser.Id))
            {
                return classroom;
            }

            if (await _memberRepository.IsActiveMemberAsync(classroomId, _currentUser.Id, cancellationToken))
            {
                return classroom;
            }

            throw new NotFoundException("Classroom not found.");
        }
    }
}

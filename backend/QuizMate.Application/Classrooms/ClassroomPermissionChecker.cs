using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Constants;
using QuizMate.Application.Abstractions;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Classrooms
{
    internal sealed class ClassroomPermissionChecker : IClassroomPermissionChecker
    {
        private readonly IClassroomRepository _classroomRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly ICurrentUser _currentUser;

        public ClassroomPermissionChecker(IClassroomRepository classroomRepo
            , IClassroomMemberRepository classroomMemberRepo
            , ICurrentUser currentUser)
        {
            _classroomRepo = classroomRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _currentUser = currentUser;
        }

        public void EnsureTeacherOrAdmin()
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

        public async Task<bool> EnsureReadAccessAsync(int classroomId, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var active = _classroomMemberRepo.GetActiveClassroomIdsQuery(userId);
            var access = await _classroomRepo.GetQuery(classroom => classroom.Id == classroomId)
                .Where(classroom => _currentUser.IsAdmin || classroom.TeacherId == userId || active.Contains(classroom.Id))
                .Select(classroom => new { classroom.TeacherId })
                .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Classroom not found.");

            return _currentUser.IsAdmin || access.TeacherId == userId;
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
            var classroom = await _classroomRepo.FindByIdAsync(classroomId, cancellationToken)
                ?? throw new NotFoundException("Classroom not found.");
            EnsureCanManage(classroom);
            return classroom;
        }

        public async Task<Classroom> EnsureCanAccessAsync(int classroomId, CancellationToken cancellationToken)
        {
            var classroom = await _classroomRepo.FindByIdAsync(classroomId, cancellationToken)
                ?? throw new NotFoundException("Classroom not found.");

            if (_currentUser.IsAdmin || classroom.IsOwnedBy(_currentUser.Id))
            {
                return classroom;
            }

            if (await _classroomMemberRepo.IsActiveMemberAsync(classroomId, _currentUser.Id, cancellationToken))
            {
                return classroom;
            }

            throw new NotFoundException("Classroom not found.");
        }
    }
}
